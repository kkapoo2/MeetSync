from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from api.models.meeting import Meeting
from api.models.member import Member
from api.models.vote import Vote, VoteOption

#활성화된 전체 투표 선택지 조회
async def get_vote_options(db: AsyncSession) -> list[VoteOption]:
    result = await db.execute(
        select(VoteOption)
        .where(VoteOption.is_active.is_(True))
        .order_by(VoteOption.id.asc())
    )
    return list(result.scalars().all())


#요청한 ID에 해당하는 활성화된 선택지 조회
async def get_vote_options_by_ids(
        db: AsyncSession, 
        option_ids: list[int],
) -> list[VoteOption]:
    result = await db.execute(
        select(VoteOption).where(
            VoteOption.id.in_(option_ids),
            VoteOption.is_active.is_(True),
        )
    )
    return list(result.scalars().all())

#현재 참여자의 기존 투표 조회
async def get_my_votes(
        db: AsyncSession,
        member_id: int,
) -> list[int]:
    result = await db.execute(
        select(Vote.option_id)
        .where(Vote.member_id == member_id)
        .order_by(Vote.option_id.asc())
    )
    return list(result.scalars().all())

#투표 등록 및 수정
async def update_votes(
        db:AsyncSession,
        member_id: int,
        option_ids: list[int],
) -> list[int]:
    #동일 참여자의 동시 투표 수정 방지
    result = await db.execute(
        select(Member.id)
        .where(Member.id == member_id)
        .with_for_update()
    )

    result.scalar_one()

    #요청한 선택지 유효성 검증
    options = await get_vote_options_by_ids(db, option_ids)

    if not option_ids or len(options) != len(option_ids):
        raise ValueError("유효하지 않은 투표 선택지가 포함되어 있습니다.")
    
    #음식 및 활동 각각 최소 하나 이상 선택
    categories = {
        option.category
        for option in options
    }

    if not {"food", "activity"}.issubset(categories):
        raise ValueError(
            "음식과 활동을 각각 하나 이상 선택해 주세요."
        )
    
    #기존 투표 삭제
    await db.execute(
        delete(Vote).where(
            Vote.member_id == member_id
        )
    )

    #새로운 투표 등록
    new_votes = [
        Vote(
            member_id=member_id,
            option_id=option_id,
        )
        for option_id in option_ids
    ]

    db.add_all(new_votes)
    await db.commit()
    return sorted(option_ids)

#모임 전체 투표 결과 집계
async def get_vote_result(
        db: AsyncSession,
        meeting_id: int,
) -> dict:
    #전체 모임 인원 조회
    member_count = await db.scalar(
        select(func.count(Member.id))
        .where(Member.meeting_id == meeting_id)
    )

    #투표를 완료한 참여자 수 조회
    submitted_count = await db.scalar(
        select(
            func.count(func.distinct(Vote.member_id))
        ).join(
                Member,
                Vote.member_id == Member.id
        )
        .where(Member.meeting_id == meeting_id)
    )
    
    #모임 내 선택지별 투표 수 집계
    result = await db.execute(
        select(
            Vote.option_id,
            func.count(Vote.id).label("vote_count"),
        )
        .join(
            Member,
            Vote.member_id == Member.id
        )
        .where(Member.meeting_id == meeting_id)
        .group_by(Vote.option_id)
    )

    vote_counts = {
        option_id: vote_count
        for option_id, vote_count in result.all()
    }

    #득표수가 0인 선택지도 포함
    options = await get_vote_options(db)

    food = []
    activity = []

    for option in options:
        vote_count = vote_counts.get(option.id, 0)

        vote_percent = (
            round(vote_count / submitted_count * 100, 2)
            if submitted_count
            else 0.0
        )

        item = {
            "option_id": option.id,
            "name": option.name,
            "image_url": option.image_url,
            "vote_count": vote_count,
            "vote_percent": vote_percent,
        }

        if option.category == "food":
            food.append(item)

        elif option.category == "activity":
            activity.append(item)

    #득표수 내림차순, 동점이면 ID 오름차순
    food.sort(
        key=lambda item: (
            -item["vote_count"],
            item["option_id"],
        )
    )

    activity.sort(
        key=lambda item: (
            -item["vote_count"],
            item["option_id"],
        )
    )

    return {
        "meeting_id": meeting_id,
        "member_count": member_count or 0,
        "submitted_count": submitted_count or 0,
        "food": food,
        "activity": activity,
    }
    