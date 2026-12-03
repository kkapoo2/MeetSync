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