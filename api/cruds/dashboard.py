from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import func, select
from datetime import UTC

from api.models.meeting import Meeting
from api.models.member import Member
from api.models.availability import Availability
from api.models.location import Location
from api.models.vote import Vote
from api.models.confirmation import Confirmation

from api.schemas.meeting import MeetingResponse
from api.schemas.member import MemberResponse

from api.schemas.dashboard import (
    FeatureProgress,
    DashboardFeatures,
    ConfirmationSummary,
    DashboardResponse,
)

from api.cruds import member as member_crud
from api.cruds.halfway import get_valid_halfway_result

#기능별 참여자 조회
async def get_submitted_member_ids(
    db: AsyncSession,
    meeting_id: int,
    model,
) -> set[int]:

    result = await db.execute(
        select(model.member_id)
        .join(
            Member,
            model.member_id == Member.id,
        )
        .where(Member.meeting_id == meeting_id)
        .distinct()
    )

    return set(result.scalars().all())


#기능별 진행 상태 계산
def build_feature_progress(
    enabled: bool,
    submitted_ids: set[int],
    total_count: int,
    current_member_id: int,
    confirmed: bool = False,
) -> FeatureProgress:

    if not enabled:
        return FeatureProgress(
            enabled=False,
            status="disabled",
            submitted_count=0,
            total_count=total_count,
            progress_percent=0,
            my_submitted=False,
        )

    submitted_count = len(submitted_ids)

    progress_percent = (
        int(submitted_count / total_count * 100)
        if total_count > 0
        else 0
    )

    if confirmed:
        status = "confirmed"

    elif submitted_count == 0:
        status = "pending"

    elif submitted_count == total_count:
        status = "submitted"

    else:
        status = "in_progress"

    return FeatureProgress(
        enabled=True,
        status=status,
        submitted_count=submitted_count,
        total_count=total_count,
        progress_percent=progress_percent,
        my_submitted=(
            current_member_id in submitted_ids
        ),
    )


#최종 확정 정보 조회
async def get_confirmation(
    db: AsyncSession,
    meeting_id: int,
) -> Confirmation | None:

    result = await db.execute(
        select(Confirmation).where(
            Confirmation.meeting_id == meeting_id
        )
    )

    return result.scalar_one_or_none()

#전체 대시보드 데이터 생성
async def get_dashboard(
    db: AsyncSession,
    meeting: Meeting,
    current_member: Member,
) -> DashboardResponse:

    members = await member_crud.get_members(
        db,
        meeting.id,
    )

    total_count = len(members)

    whenwe_ids = await get_submitted_member_ids(
        db,
        meeting.id,
        Availability,
    )

    halfway_ids = await get_submitted_member_ids(
        db,
        meeting.id,
        Location,
    )

    picktogether_ids = await get_submitted_member_ids(
        db,
        meeting.id,
        Vote,
    )

    confirmation = await get_confirmation(
        db,
        meeting.id,
    )

    is_confirmed = (
        meeting.status == "confirmed"
        and confirmation is not None
    )

    whenwe = build_feature_progress(
        enabled=meeting.use_whenwe,
        submitted_ids=whenwe_ids,
        total_count=total_count,
        current_member_id=current_member.id,
        confirmed=bool(
            is_confirmed
            and confirmation.start_at is not None
            and confirmation.end_at is not None
        ),
    )

    halfway = build_feature_progress(
        enabled=meeting.use_halfway,
        submitted_ids=halfway_ids,
        total_count=total_count,
        current_member_id=current_member.id,
        confirmed=bool(
            is_confirmed
            and confirmation.place_name is not None
        ),
    )

    picktogether = build_feature_progress(
        enabled=meeting.use_picktogether,
        submitted_ids=picktogether_ids,
        total_count=total_count,
        current_member_id=current_member.id,
        confirmed=bool(
            is_confirmed
            and confirmation.food_option_id is not None
            and confirmation.activity_option_id is not None
        ),
    )

    features = DashboardFeatures(
        whenwe=whenwe,
        halfway=halfway,
        picktogether=picktogether,
    )

    enabled_features = [
        feature
        for feature in [whenwe, halfway, picktogether]
        if feature.enabled
    ]

    all_features_submitted = (
        bool(enabled_features)
        and all(
            feature.submitted_count == total_count
            for feature in enabled_features
        )
    )
    recommended_start_at = None

    if whenwe.status in ("submitted", "confirmed"):
        slot = await db.scalar(
            select(Availability.slot_start)
            .join(Member, Availability.member_id == Member.id)
            .where(Member.meeting_id == meeting.id)
            .group_by(Availability.slot_start)
            .order_by(
                func.count(Availability.member_id).desc(),
                Availability.slot_start.asc(),
            )
            .limit(1)
        )

        if slot is not None:
            recommended_start_at = slot.replace(tzinfo=UTC)

    
    #Halfway 추천 1위 장소 조회
    recommended_place = None

    if (
        meeting.use_halfway
        and not is_confirmed
        and halfway.status == "submitted"
    ):
        halfway_result = await get_valid_halfway_result(
            db,
            meeting.id,
        )

        if halfway_result and halfway_result.recommendations:
            recommended_place = min(
                halfway_result.recommendations,
                key=lambda candidate: candidate.rank,
            )

    return DashboardResponse(
        meeting=MeetingResponse.model_validate(meeting),
        recommended_start_at=recommended_start_at,
        recommended_place=recommended_place,
        current_member=MemberResponse.model_validate(
            current_member
        ),

        members=[
            MemberResponse.model_validate(member)
            for member in members
        ],

        member_count=total_count,

        features=features,

        all_features_submitted=all_features_submitted,
        is_confirmed=is_confirmed,
        is_host=current_member.is_host,

        confirmation=(
            ConfirmationSummary.model_validate(
                confirmation
            )
            if is_confirmed
            else None
        ),
    )