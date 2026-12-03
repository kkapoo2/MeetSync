import httpx
from fastapi import HTTPException, status

from api.config import settings


KAKAO_CATEGORY_URL = (
    "https://dapi.kakao.com/v2/local/search/category.json"
)

SEARCH_RADII = (3000, 5000, 10000, 20000)

MAX_CANDIDATES = 10
MIN_CANDIDATES = 3


#중심점 주변 지하철역 검색
async def search_candidate_stations(
    latitude: float,
    longitude: float,
) -> list[dict]:

    key = settings.KAKAO_REST_API_KEY.strip()

    if not key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="카카오 REST API 키가 설정되지 않았습니다.",
        )

    headers = {
        "Authorization": f"KakaoAK {key}"
    }

    candidates = {}

    try:
        async with httpx.AsyncClient(
            timeout=8.0
        ) as client:

            for radius in SEARCH_RADII:

                response = await client.get(
                    KAKAO_CATEGORY_URL,
                    headers=headers,
                    params={
                        "category_group_code": "SW8",
                        "x": longitude,
                        "y": latitude,
                        "radius": radius,
                        "size": 15,
                        "sort": "distance",
                    },
                )

                response.raise_for_status()

                documents = response.json()["documents"]

                for place in documents:

                    place_id = place["id"]

                    candidates[place_id] = {
                        "place_id": place_id,
                        "place_name": place["place_name"],
                        "address": (
                            place["road_address_name"]
                            or place["address_name"]
                        ),
                        "latitude": float(place["y"]),
                        "longitude": float(place["x"]),
                        "distance": int(place["distance"]),
                    }

                if len(candidates) >= MIN_CANDIDATES:
                    break

    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=(
                "카카오 후보 장소 검색 실패 "
                f"({exc.response.status_code})"
            ),
        ) from exc

    except (httpx.RequestError, ValueError, KeyError) as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="카카오 후보 장소 검색 응답 오류",
        ) from exc

    sorted_candidates = sorted(
        candidates.values(),
        key=lambda place: (
            place["distance"],
            place["place_id"],
        ),
    )

    return sorted_candidates[:MAX_CANDIDATES]
