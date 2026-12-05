import asyncio

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from api.cruds.meeting import get_meeting
from api.cruds.halfway import (
    get_submitted_locations,
    get_member_locations,
    create_input_hash,
    get_valid_halfway_result,
    save_halfway_result,
)

from api.cruds.confirmation import get_meeting_for_update

from api.models.meeting import Meeting

from api.schemas.halfway import (
    HalfwayRecommendationResponse,
)

from api.services.map_api import (
    get_transit_time,
    search_candidate_stations,
)

from api.services.llm_api import attach_ai_reasons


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


#Halfway 기능 사용 가능 여부 검증
async def validate_halfway(
    db: AsyncSession,
    meeting_id: int,
    *,
    for_update: bool = False,
) -> Meeting:

    if for_update:
        meeting = await get_meeting_for_update(db, meeting_id)
    else:
        meeting = await get_meeting(db, meeting_id)

    if meeting is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="존재하지 않는 모임입니다.",
        )

    if not meeting.use_halfway:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Halfway 기능이 비활성화된 모임입니다.",
        )

    if meeting.status != "active":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="현재 추천을 요청할 수 없는 모임입니다.",
        )

    return meeting



#Halfway 추천 서비스
async def recommend_halfway(
    db: AsyncSession,
    meeting_id: int,
) -> HalfwayRecommendationResponse:

    #1. 모임 검증
    await validate_halfway(db, meeting_id)

    #2. 참여자 및 출발지 조회
    location_data = await get_submitted_locations(
        db,
        meeting_id,
    )

    member_count = location_data["member_count"]
    submitted_count = location_data["submitted_count"]
    locations = location_data["locations"]

    #3. 최소 참여자 수 검증
    if member_count < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="추천을 위해 최소 2명의 참여자가 필요합니다.",
        )

    #4. 모든 참여자의 출발지 등록 여부 확인
    if submitted_count != member_count:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="모든 참여자가 출발지를 등록해야 합니다.",
        )

    #5. 추천 요청 당시 출발지 상태 저장
    input_hash = create_input_hash(locations)

    #6. 유효한 기존 추천 결과 확인
    cached_result = await get_valid_halfway_result(
        db,
        meeting_id,
    )

    if cached_result is not None:
        await db.rollback()
        return cached_result

    #외부 API 호출 전에 읽기 트랜잭션 종료
    await db.rollback()

    #7. 출발지 중심점 계산
    latitude, longitude = calculate_center(
        locations
    )

    #8. 후보 지하철역 검색
    candidates = await search_candidate_stations(
        latitude,
        longitude,
    )

    #9. 이동 시간 계산 및 TOP 3 선정
    recommendations = await evaluate_candidates(
        candidates,
        locations,
    )

    if not recommendations:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="추천할 수 있는 만남 장소를 찾지 못했습니다.",
        )

    #10. Gemini 추천 이유 생성
    recommendations = await attach_ai_reasons(
        recommendations
    )

    #11. 추천 응답 생성
    response = HalfwayRecommendationResponse(
        meeting_id=meeting_id,
        member_count=member_count,
        submitted_count=submitted_count,
        recommendations=recommendations,
    )

    try:

        #12. 저장 전 모임 행 잠금
        meeting = await get_meeting_for_update(
            db,
            meeting_id,
        )

        if meeting is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="존재하지 않는 모임입니다.",
            )

        if not meeting.use_halfway or meeting.status != "active":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="현재 추천을 저장할 수 없는 모임입니다.",
            )

        #13. 추천 도중 출발지가 변경되었는지 확인
        current_members = await get_member_locations(
            db,
            meeting_id,
        )

        current_hash = create_input_hash(
            current_members
        )

        if current_hash != input_hash:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="참여자 또는 출발지가 변경되었습니다. 다시 추천받아 주세요.",
            )

        #14. 다른 요청이 먼저 저장했는지 확인
        cached_result = await get_valid_halfway_result(
            db,
            meeting_id,
        )

        if cached_result is not None:
            await db.rollback()
            return cached_result

        #15. 추천 결과 DB 저장
        await save_halfway_result(
            db,
            meeting_id,
            input_hash,
            response,
        )

        await db.commit()

        return response

    except Exception:
        await db.rollback()
        raise


#저장된 Halfway 추천 결과 조회
async def get_saved_recommendations(
    db: AsyncSession,
    meeting_id: int,
) -> HalfwayRecommendationResponse | None:

    meeting = await get_meeting(
        db,
        meeting_id,
    )

    if meeting is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="존재하지 않는 모임입니다.",
        )

    if not meeting.use_halfway:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Halfway 기능이 비활성화된 모임입니다.",
        )

    return await get_valid_halfway_result(
        db,
        meeting_id,
    )
