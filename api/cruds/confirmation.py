from datetime import UTC, datetime
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from api.models.confirmation import Confirmation
from api.models.meeting import Meeting
from api.schemas.confirmation import ConfirmationCreate


# 시간대가 포함된 시간을 DB 저장용 UTC로 변환
def to_utc_naive(
    value: datetime | None,
) -> datetime | None:

    if value is None:
        return None

    return value.astimezone(UTC).replace(tzinfo=None)


# 확정 처리 중 모임 데이터 잠금
async def get_meeting_for_update(
    db: AsyncSession,
    meeting_id: int,
) -> Meeting | None:

    result = await db.execute(
        select(Meeting)
        .where(Meeting.id == meeting_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )

    return result.scalar_one_or_none()


# 최종 약속 확정 정보 생성
async def create_confirmation(
    db: AsyncSession,
    meeting: Meeting,
    data: ConfirmationCreate,
) -> Confirmation:

    confirmation = Confirmation(
        meeting_id=meeting.id,

        start_at=to_utc_naive(data.start_at),
        end_at=to_utc_naive(data.end_at),

        place_name=data.place_name,
        place_address=data.place_address,

        latitude=(
            Decimal(str(data.latitude))
            if data.latitude is not None
            else None
        ),

        longitude=(
            Decimal(str(data.longitude))
            if data.longitude is not None
            else None
        ),

        food_option_id=data.food_option_id,
        activity_option_id=data.activity_option_id,
    )

    db.add(confirmation)

    # 모임 상태 변경
    meeting.status = "confirmed"

    # SQL 실행 및 확정 정보 갱신
    await db.flush()
    await db.refresh(confirmation)

    return confirmation
