import httpx
from fastapi import HTTPException, status

from api.config import settings
from math import radians, sin, cos, sqrt, asin, ceil

KAKAO_CATEGORY_URL = (
    "https://dapi.kakao.com/v2/local/search/category.json"
)

KAKAO_TRANSIT_URL = (
    "https://dapi.kakao.com/v2/routing/publictraffic"
)

WALKING_SPEED = 80
WALKING_THRESHOLD = 700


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


#두 좌표 사이의 직선거리 계산 (m)
def calculate_distance(
    start_latitude: float,
    start_longitude: float,
    end_latitude: float,
    end_longitude: float,
) -> float:

    earth_radius = 6371000

    lat1 = radians(start_latitude)
    lat2 = radians(end_latitude)

    delta_lat = radians(
        end_latitude - start_latitude
    )

    delta_lng = radians(
        end_longitude - start_longitude
    )

    a = (
        sin(delta_lat / 2) ** 2
        + cos(lat1)
        * cos(lat2)
        * sin(delta_lng / 2) ** 2
    )

    c = 2 * asin(sqrt(min(1.0, a)))

    return earth_radius * c


#카카오 대중교통 이동 예상 시간 조회
async def get_transit_time(
    start_latitude: float,
    start_longitude: float,
    end_latitude: float,
    end_longitude: float,
) -> int | None:

    distance = calculate_distance(
        start_latitude,
        start_longitude,
        end_latitude,
        end_longitude,
    )

    #가까운 거리는 도보 시간으로 추정
    if distance <= WALKING_THRESHOLD:
        return ceil(
            distance * 1.3 / WALKING_SPEED
        )

    key = settings.KAKAO_REST_API_KEY.strip()

    if not key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="카카오 REST API 키가 설정되지 않았습니다.",
        )

    try:
        async with httpx.AsyncClient(
            timeout=10.0
        ) as client:

            response = await client.get(
                KAKAO_TRANSIT_URL,
                headers={
                    "Authorization": f"KakaoAK {key}"
                },
                params={
                    "start_x": start_longitude,
                    "start_y": start_latitude,
                    "end_x": end_longitude,
                    "end_y": end_latitude,
                    "input_coord": "WGS84",
                    "output_coord": "WGS84",
                },
            )

            response.raise_for_status()
            data = response.json()

    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=(
                "카카오 대중교통 경로 조회 실패 "
                f"({exc.response.status_code})"
            ),
        ) from None

    except (httpx.RequestError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="카카오 대중교통 API 응답 오류",
        ) from None

    result_status = data.get("status")

    #경로 검색 결과 없음
    if result_status in (
        "NO_RESULTS",
        "STARTNODES_NULL",
        "ENDNODES_NULL",
    ):
        return None

    #출발지와 도착지가 동일
    if result_status == "EQUAL_POINTS":
        return 0

    if result_status != "OK":
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="카카오 대중교통 경로 검색 오류",
        )

    try:
        routes = data["routes"]

        if not routes:
            return None

        travel_times = [
            int(route["properties"]["totalTime"])
            for route in routes
        ]

        if any(time < 0 for time in travel_times):
            raise ValueError("잘못된 이동 시간")

        #가장 빠른 경로 선택 및 초 → 분 변환
        return ceil(min(travel_times) / 60)

    except (KeyError, TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="카카오 경로 응답 데이터 처리 실패",
        ) from None
