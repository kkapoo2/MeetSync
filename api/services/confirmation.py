from datetime import timedelta

from fastapi import HTTPException
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from api.cruds import confirmation as confirmation_crud
from api.cruds import member as member_crud
from api.cruds.halfway import get_valid_halfway_result
from api.cruds.dashboard import (
    get_confirmation,
    get_submitted_member_ids,
)

from api.models.meeting import Meeting
from api.models.member import Member
from api.models.availability import Availability
from api.models.location import Location
from api.models.vote import Vote, VoteOption

from api.schemas.confirmation import ConfirmationCreate
from api.schemas.availability import WHENWE_TIMEZONE
from api.schemas.halfway import HalfwayRecommendation

#모든 활성화 기능의 제출 완료 여부 검증
async def validate_submissions(
    db: AsyncSession,
    meeting: Meeting,
):

    members = await member_crud.get_members(
        db,
        meeting.id,
    )

    member_ids = {member.id for member in members}

    features = [
        (meeting.use_whenwe, Availability, "WhenWe"),
        (meeting.use_halfway, Location, "Halfway"),
        (meeting.use_picktogether, Vote, "PickTogether"),
    ]

    for enabled, model, name in features:

        if not enabled:
            continue

        submitted_ids = await get_submitted_member_ids(
            db,
            meeting.id,
            model,
        )

        if not member_ids or submitted_ids != member_ids:
            raise HTTPException(
                status_code=409,
                detail=f"{name}의 모든 참여자 제출이 완료되지 않았습니다.",
            )


#WhenWe 확정 시간 검증
async def validate_whenwe(
    db: AsyncSession,
    meeting: Meeting,
    data: ConfirmationCreate,
):

    if data.start_at is None or data.end_at is None:
        raise HTTPException(
            status_code=400,
            detail="약속 시간을 선택해 주세요.",
        )

    start_at = confirmation_crud.to_utc_naive(
        data.start_at
    )

    end_at = confirmation_crud.to_utc_naive(
        data.end_at
    )

    if end_at - start_at != timedelta(hours=2):
        raise HTTPException(
            status_code=400,
            detail="약속 시간은 2시간 단위여야 합니다.",
        )

    local_start = data.start_at.astimezone(
        WHENWE_TIMEZONE
    )

    if (
        local_start.hour not in (12, 14, 16, 18)
        or local_start.minute != 0
        or local_start.second != 0
        or local_start.microsecond != 0
    ):
        raise HTTPException(
            status_code=400,
            detail="유효한 시간대를 선택해 주세요.",
        )

    selected_date = local_start.date()

    if (
        meeting.start_date is not None
        and selected_date < meeting.start_date
    ) or (
        meeting.end_date is not None
        and selected_date > meeting.end_date
    ):
        raise HTTPException(
            status_code=400,
            detail="모임의 일정 범위를 벗어난 시간입니다.",
        )

    count = await db.scalar(
        select(func.count(Availability.id))
        .join(
            Member,
            Availability.member_id == Member.id,
        )
        .where(
            Member.meeting_id == meeting.id,
            Availability.slot_start == start_at,
        )
    )

    if not count:
        raise HTTPException(
            status_code=400,
            detail="참여자가 선택한 시간 중에서 확정해 주세요.",
        )


#Halfway 확정 장소 검증

# Halfway 확정 장소 검증
async def validate_halfway(
    db: AsyncSession,
    meeting: Meeting,
    data: ConfirmationCreate,
) -> HalfwayRecommendation:

    if (
        not data.place_name
        or data.latitude is None
        or data.longitude is None
    ):
        raise HTTPException(
            status_code=400,
            detail="약속 장소를 선택해 주세요.",
        )

    # 현재 출발지와 일치하는 추천 결과 조회
    result = await get_valid_halfway_result(
        db,
        meeting.id,
    )

    if result is None or not result.recommendations:
        raise HTTPException(
            status_code=409,
            detail="유효한 추천 결과가 없습니다. 만남 장소를 다시 추천받아 주세요.",
        )

    # 실제 추천 후보에 포함된 장소인지 확인
    for candidate in result.recommendations:

        if (
            candidate.place_name.strip() == data.place_name
            and abs(
                candidate.latitude - data.latitude
            ) < 0.0000001
            and abs(
                candidate.longitude - data.longitude
            ) < 0.0000001
        ):
            return candidate

    raise HTTPException(
        status_code=400,
        detail="추천받은 장소 중에서 약속 장소를 선택해 주세요.",
    )


#PickTogether 개별 투표 항목 검증
async def validate_vote_option(
    db: AsyncSession,
    meeting_id: int,
    option_id: int | None,
    category: str,
):

    if option_id is None:
        raise HTTPException(
            status_code=400,
            detail="음식과 활동을 모두 선택해 주세요.",
        )

    result = await db.execute(
        select(VoteOption.id)
        .join(
            Vote,
            Vote.option_id == VoteOption.id,
        )
        .join(
            Member,
            Vote.member_id == Member.id,
        )
        .where(
            Member.meeting_id == meeting_id,
            VoteOption.id == option_id,
            VoteOption.category == category,
            VoteOption.is_active.is_(True),
        )
        .limit(1)
    )

    if result.scalar_one_or_none() is None:
        raise HTTPException(
            status_code=400,
            detail="유효한 투표 항목을 선택해 주세요.",
        )


#PickTogether 최종 선택 검증
async def validate_picktogether(
    db: AsyncSession,
    meeting: Meeting,
    data: ConfirmationCreate,
):

    await validate_vote_option(
        db,
        meeting.id,
        data.food_option_id,
        "food",
    )

    await validate_vote_option(
        db,
        meeting.id,
        data.activity_option_id,
        "activity",
    )


#최종 약속 확정
async def confirm_meeting(
    db: AsyncSession,
    meeting_id: int,
    current_member: Member,
    data: ConfirmationCreate,
):

    if (
        current_member.meeting_id != meeting_id
        or not current_member.is_host
    ):
        raise HTTPException(
            status_code=403,
            detail="방장만 약속을 확정할 수 있습니다.",
        )

    try:

        meeting = await confirmation_crud.get_meeting_for_update(
            db,
            meeting_id,
        )

        if meeting is None:
            raise HTTPException(
                status_code=404,
                detail="모임을 찾을 수 없습니다.",
            )

        if meeting.status != "active":
            raise HTTPException(
                status_code=409,
                detail="현재 확정할 수 없는 모임입니다.",
            )

        existing = await get_confirmation(
            db,
            meeting_id,
        )

        if existing is not None:
            raise HTTPException(
                status_code=409,
                detail="이미 확정된 약속입니다.",
            )

        # 모든 활성화 기능 제출 여부 확인
        await validate_submissions(
            db,
            meeting,
        )

        # 비활성화 기능의 데이터 제거
        updates = {}

        if meeting.use_whenwe:
            await validate_whenwe(
                db,
                meeting,
                data,
            )
        else:
            updates.update(
                start_at=None,
                end_at=None,
            )
        
        if meeting.use_halfway:
            selected_candidate = await validate_halfway(
                db,
                meeting,
                data,
            )

            # 클라이언트 입력 대신 DB 추천 후보 정보 사용
            updates.update(
                place_name=selected_candidate.place_name.strip(),
                place_address=selected_candidate.address.strip(),
                latitude=selected_candidate.latitude,
                longitude=selected_candidate.longitude,
            )

        else:
            updates.update(
                place_name=None,
                place_address=None,
                latitude=None,
                longitude=None,
            )

        if meeting.use_picktogether:
            await validate_picktogether(
                db,
                meeting,
                data,
            )
        else:
            updates.update(
                food_option_id=None,
                activity_option_id=None,
            )

        validated_data = data.model_copy(
            update=updates
        )

        # 확정 정보 저장 및 모임 상태 변경
        confirmation = await confirmation_crud.create_confirmation(
            db,
            meeting,
            validated_data,
        )

        await db.commit()

        return confirmation

    except Exception:
        await db.rollback()
        raise


# 최종 약속 결과 조회
async def get_confirmed_result(
    db: AsyncSession,
    meeting_id: int,
):

    confirmation = await get_confirmation(
        db,
        meeting_id,
    )

    if confirmation is None:
        raise HTTPException(
            status_code=404,
            detail="아직 확정된 약속이 없습니다.",
        )

    return confirmation
