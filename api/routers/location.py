import httpx

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    status,
)

from sqlalchemy.ext.asyncio import AsyncSession

from api.config import settings
from api.db import get_db

from api.dependencies.auth import get_meeting_member
from api.models.member import Member

from api.cruds.meeting import get_meeting
from api.cruds.location import update_location
from api.cruds.halfway import get_member_locations

from api.schemas.location import (
    LocationUpdate,
    LocationResponse,
    MemberLocationResponse,
    MeetingLocationsResponse,
)

from api.services.halfway import validate_halfway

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
                headers={
                    "Authorization": f"KakaoAK {key}"
                },
                params={
                    "query": query,
                    "size": 8,
                },
            )

        response.raise_for_status()
        documents = response.json()["documents"]

        return [
            {
                "id": place["id"],
                "place_name": place["place_name"],
                "address": (
                    place["road_address_name"]
                    or place["address_name"]
                ),
                "latitude": float(place["y"]),
                "longitude": float(place["x"]),
            }
            for place in documents
        ]

    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=502,
            detail=(
                "카카오 장소 검색 호출 실패 "
                f"({exc.response.status_code})"
            ),
        ) from exc

    except httpx.TimeoutException as exc:
        raise HTTPException(
            status_code=504,
            detail="장소 검색 응답이 지연되고 있습니다. 다시 시도해 주세요.",
        ) from exc

    except (
        httpx.RequestError,
        ValueError,
        KeyError,
        TypeError,
    ) as exc:
        raise HTTPException(
            status_code=502,
            detail="카카오 장소 검색 응답을 받아오지 못했어요.",
        ) from exc


#내 출발지 등록 및 수정
@router.put(
    "",
    response_model=LocationResponse,
    status_code=status.HTTP_200_OK,
    summary="내 출발지 등록 및 수정",
)
async def save_departure(
    meeting_id: int,
    data: LocationUpdate,
    member: Member = Depends(get_meeting_member),
    db: AsyncSession = Depends(get_db),
) -> LocationResponse:

    #모임 상태 및 Halfway 기능 검증
    await validate_halfway(
    db,
    meeting_id,
    for_update=True,
)

    #현재 참여자의 출발지 저장
    location = await update_location(
        db,
        member.id,
        data,
    )

    return LocationResponse.model_validate(location)


#전체 참여자의 출발지 조회
@router.get(
    "",
    response_model=MeetingLocationsResponse,
    summary="모임 참여자별 출발지 조회",
)
async def list_departures(
    meeting_id: int,
    member: Member = Depends(get_meeting_member),
    db: AsyncSession = Depends(get_db),
) -> MeetingLocationsResponse:

    #모임 존재 여부 확인
    meeting = await get_meeting(db, meeting_id)

    if meeting is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="존재하지 않는 모임입니다.",
        )

    #Halfway 활성화 여부 확인
    if not meeting.use_halfway:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Halfway 기능이 비활성화된 모임입니다.",
        )

    #전체 참여자의 출발지 조회
    members = await get_member_locations(
        db,
        meeting_id,
    )

    locations = []
    submitted_count = 0

    for item in members:

        submitted = (
            item["latitude"] is not None
            and item["longitude"] is not None
        )

        if submitted:
            submitted_count += 1

        locations.append(
            MemberLocationResponse(
                **item,
                submitted=submitted,
            )
        )

    member_count = len(members)

    return MeetingLocationsResponse(
        meeting_id=meeting_id,
        member_count=member_count,
        submitted_count=submitted_count,
        all_submitted=(
            member_count > 0
            and submitted_count == member_count
        ),
        locations=locations,
    )
