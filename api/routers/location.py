import httpx
from fastapi import APIRouter, Depends, HTTPException, Query

from api.config import settings
from api.dependencies.auth import get_meeting_member
from api.models.member import Member

router = APIRouter(
    prefix="/meetings/{meeting_id}/locations",
    tags=["Halfway"],
)


@router.get("/search")
async def search_departure(
    q: str = Query(min_length=1, max_length=100),
    member: Member = Depends(get_meeting_member),
):
    query = q.strip()
    if not query:
        raise HTTPException(status_code=422, detail="검색어를 입력해 주세요.")

    key = settings.KAKAO_REST_API_KEY.strip()
    if not key:
        raise HTTPException(
            status_code=503,
            detail="서버에 카카오 REST API 키가 설정되지 않았어요.",
        )

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            response = await client.get(
                "https://dapi.kakao.com/v2/local/search/keyword.json",
                headers={"Authorization": f"KakaoAK {key}"},
                params={"query": query, "size": 8},
            )
        response.raise_for_status()
        documents = response.json()["documents"]
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=502,
            detail=f"카카오 장소 검색 호출 실패 ({exc.response.status_code})",
        ) from exc
    except (httpx.RequestError, ValueError, KeyError) as exc:
        raise HTTPException(
            status_code=502,
            detail="카카오 장소 검색 응답을 받아오지 못했어요.",
        ) from exc

    return [
        {
            "id": place["id"],
            "place_name": place["place_name"],
            "address": place["road_address_name"] or place["address_name"],
            "latitude": float(place["y"]),
            "longitude": float(place["x"]),
        }
        for place in documents
    ]