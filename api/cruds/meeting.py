from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from api.models.meeting import Meeting
from api.models.member import Member
from api.schemas.meeting import MeetingCreate
from api.utils.security import (
    generate_invite_code,
    generate_access_token,
    hash_token,
)


async def get_meeting(
    db: AsyncSession,
    meeting_id: int,
) -> Meeting | None:
    return await db.get(Meeting, meeting_id)


async def get_meeting_by_invite_code(
    db: AsyncSession,
    invite_code: str,
) -> Meeting | None:
    result = await db.execute(
        select(Meeting).where(
            Meeting.invite_code == invite_code
        )
    )

    return result.scalar_one_or_none()


async def create_meeting(
    db: AsyncSession,
    data: MeetingCreate,
) -> tuple[Meeting, Member, str]:

    for _ in range(5):
        invite_code = generate_invite_code()

        access_token = generate_access_token()

        meeting = Meeting(
            title=data.title,
            invite_code=invite_code,
            use_whenwe=data.use_whenwe,
            use_halfway=data.use_halfway,
            use_picktogether=data.use_picktogether,
            start_date=data.start_date,
            end_date=data.end_date,
            status="active",
        )

        try:
            db.add(meeting)

            await db.flush()

            host = Member(
                meeting_id=meeting.id,
                nickname=data.nickname,
                is_host=True,
                token_hash=hash_token(access_token),
            )

            db.add(host)

            await db.commit()

        except IntegrityError as exc:
            await db.rollback()

            if (
                "Duplicate entry" in str(exc.orig)
                and "invite_code" in str(exc.orig)
            ):
                continue

            raise

        await db.refresh(meeting)
        await db.refresh(host)

        return meeting, host, access_token

    raise RuntimeError(
        "초대 코드 생성에 실패했습니다."
    )

#모임 삭제
async def delete_meeting(
        db: AsyncSession,
        meeting: Meeting,
) -> None:
    await db.delete(meeting)
    await db.commit()