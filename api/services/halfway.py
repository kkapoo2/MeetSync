import asyncio

from api.services.map_api import get_transit_time


MAX_CONCURRENT_REQUESTS = 5


#참여자 출발지의 지리적 중심점 계산
def calculate_center(
    locations: list[dict],
) -> tuple[float, float]:

    if not locations:
        raise ValueError(
            "출발지 정보가 없습니다."
        )

    latitude = sum(
        location["latitude"]
        for location in locations
    ) / len(locations)

    longitude = sum(
        location["longitude"]
        for location in locations
    ) / len(locations)

    return latitude, longitude

#공평성 평가 가중치
AVERAGE_WEIGHT = 0.4
MAX_WEIGHT = 0.4
GAP_WEIGHT = 0.2


#이동 시간 통계 및 공평성 점수 계산
def calculate_fairness(
    travel_minutes: list[int],
) -> dict:

    if not travel_minutes:
        raise ValueError(
            "이동 시간 정보가 없습니다."
        )

    if any(minutes < 0 for minutes in travel_minutes):
        raise ValueError(
            "이동 시간은 음수일 수 없습니다."
        )

    average_minutes = (
        sum(travel_minutes) / len(travel_minutes)
    )

    max_minutes = max(travel_minutes)
    min_minutes = min(travel_minutes)

    gap_minutes = max_minutes - min_minutes

    fairness_score = (
        AVERAGE_WEIGHT * average_minutes
        + MAX_WEIGHT * max_minutes
        + GAP_WEIGHT * gap_minutes
    )

    return {
        "average_minutes": round(average_minutes, 2),
        "max_minutes": max_minutes,
        "min_minutes": min_minutes,
        "fairness_score": round(fairness_score, 2),
    }

#공평성 점수 기준 추천 장소 TOP 3 선정
def rank_candidates(
    candidates: list[dict],
) -> list[dict]:

    sorted_candidates = sorted(
        candidates,
        key=lambda candidate: (
            candidate["fairness_score"],
            candidate["max_minutes"],
            candidate["average_minutes"],
            candidate["place_name"],
        ),
    )

    recommendations = []

    for rank, candidate in enumerate(
        sorted_candidates[:3],
        start=1,
    ):
        recommendations.append({
            **candidate,
            "rank": rank,
        })

    return recommendations


#개별 후보 장소 평가
async def evaluate_candidate(
    candidate: dict,
    locations: list[dict],
    semaphore: asyncio.Semaphore,
) -> dict | None:

    #참여자 한 명의 이동 시간 조회
    async def fetch_travel_time(
        location: dict,
    ) -> dict | None:

        async with semaphore:
            minutes = await get_transit_time(
                start_latitude=location["latitude"],
                start_longitude=location["longitude"],
                end_latitude=candidate["latitude"],
                end_longitude=candidate["longitude"],
            )

        if minutes is None:
            return None

        return {
            "member_id": location["member_id"],
            "nickname": location["nickname"],
            "minutes": minutes,
        }

    #모든 참여자의 이동 시간 병렬 조회
    travel_times = await asyncio.gather(
        *[
            fetch_travel_time(location)
            for location in locations
        ]
    )

    #한 명이라도 이동 경로가 없으면 후보 제외
    if any(item is None for item in travel_times):
        return None

    #공평성 점수 계산
    statistics = calculate_fairness([
        item["minutes"]
        for item in travel_times
    ])

    return {
        **candidate,
        **statistics,
        "travel_times": travel_times,
        "ai_reason": None,
    }


#전체 후보 장소 병렬 평가 및 TOP 3 선정
async def evaluate_candidates(
    candidates: list[dict],
    locations: list[dict],
) -> list[dict]:

    if not locations:
        raise ValueError(
            "출발지 정보가 없습니다."
        )

    if not candidates:
        return []

    semaphore = asyncio.Semaphore(
        MAX_CONCURRENT_REQUESTS
    )

    tasks = [
        asyncio.create_task(
            evaluate_candidate(
                candidate,
                locations,
                semaphore,
            )
        )
        for candidate in candidates
    ]

    try:
        results = await asyncio.gather(*tasks)

    except (Exception, asyncio.CancelledError):
        #오류 발생 시 남은 후보 평가 작업 취소
        for task in tasks:
            task.cancel()

        await asyncio.gather(
            *tasks,
            return_exceptions=True,
        )

        raise

    valid_candidates = [
        result
        for result in results
        if result is not None
    ]

    return rank_candidates(valid_candidates)
