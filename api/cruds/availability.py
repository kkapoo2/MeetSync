from datetime import UTC, datetime, time, timedelta

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from api.models.availability import Availability
from api.models.member import Member
from api.schemas.availability import (
    WHENWE_TIMEZONE,
    WINDOW_DAYS,
    AvailabilityCreate,
)


async def replace_availability(
    db: AsyncSession,
    member_id: int,
    data: AvailabilityCreate,
) -> None:
    end_date = data.start_date + timedelta(days=WINDOW_DAYS)
    window_start = datetime.combine(data.start_date, time(), WHENWE_TIMEZONE)
    window_end = datetime.combine(end_date, time(), WHENWE_TIMEZONE)

    # 같은 참여자의 동시 제출을 순서대로 처리한다.
    member = await db.execute(
        select(Member.id).where(Member.id == member_id).with_for_update()
    )
    member.scalar_one()

    # MySQL DATETIME에는 시간대 오프셋 없이 UTC로 저장한다.
    start_utc = window_start.astimezone(UTC).replace(tzinfo=None)
    end_utc = window_end.astimezone(UTC).replace(tzinfo=None)

    await db.execute(
        delete(Availability).where(
            Availability.member_id == member_id,
            Availability.slot_start >= start_utc,
            Availability.slot_start < end_utc,
        )
    )

    db.add_all(
        Availability(
            member_id=member_id,
            slot_start=slot.astimezone(UTC).replace(tzinfo=None),
        )
        for slot in data.slot_starts
    )
    await db.commit()

async def list_availability_rows(
    db: AsyncSession,
    meeting_id: int,
    start_date,
):
    end_date = start_date + timedelta(days=WINDOW_DAYS)
    start = datetime.combine(start_date, time(), WHENWE_TIMEZONE)
    end = datetime.combine(end_date, time(), WHENWE_TIMEZONE)
    start_utc = start.astimezone(UTC).replace(tzinfo=None)
    end_utc = end.astimezone(UTC).replace(tzinfo=None)

    result = await db.execute(
        select(Member.id, Member.nickname, Availability.slot_start)
        .outerjoin(
            Availability,
            (Availability.member_id == Member.id)
            & (Availability.slot_start >= start_utc)
            & (Availability.slot_start < end_utc),
        )
        .where(Member.meeting_id == meeting_id)
        .order_by(Member.is_host.desc(), Member.joined_at, Member.id)
    )
    return result.all()