from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from api.models.member import Member
from api.utils.security import (
    generate_access_token,
    hash_token,
)

#인증 토큰으로 참여자 조회
async def get_member_by_token(
    db: AsyncSession,
    token: str,
) -> Member | None:
    result = await db.execute(
        select(Member).where(
            Member.token_hash == hash_token(token)
        )
    )

    return result.scalar_one_or_none()

#닉네임 중복 확인
async def get_member_by_nickname(
    db: AsyncSession,
    meeting_id: int,
    nickname: str,
) -> Member | None:
    result = await db.execute(
        select(Member).where(
            Member.meeting_id == meeting_id,
            Member.nickname == nickname,
        )
    )

    return result.scalar_one_or_none()

#모임 참여자 전체 조회
async def get_members(
    db: AsyncSession,
    meeting_id: int,
) -> list[Member]:
    result = await db.execute(
        select(Member)
        .where(Member.meeting_id == meeting_id)
        .order_by(
            Member.is_host.desc(),
            Member.joined_at.asc(),
            Member.id.asc(),
        )
    )

    return list(result.scalars().all())

#새로운 참여자 등록
async def create_member(
    db: AsyncSession,
    meeting_id: int,
    nickname: str,
) -> tuple[Member, str]:

    access_token = generate_access_token()

    member = Member(
        meeting_id=meeting_id,
        nickname=nickname,
        is_host=False,
        token_hash=hash_token(access_token),
    )

    db.add(member)

    await db.commit()
    await db.refresh(member)

    return member, access_token