from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from api.cruds import meeting as meeting_crud
from api.cruds import vote as vote_crud
from api.cruds.confirmation import get_meeting_for_update
from api.models.meeting import Meeting
from api.schemas.vote import (
    MyVoteResponse,
    VoteOptionResponse,
    VoteOptionsResponse,
    VoteUpdate,
    VoteResultItem,
    VoteResultResponse,
    VoteRecommendation,
)

#모임 및 PickTogether 활성화 여부 검증
async def validate_picktogether(
        db: AsyncSession,
        meeting_id: int,
        require_active: bool = False,
) -> Meeting:
    if require_active:
        meeting = await get_meeting_for_update(
            db,
            meeting_id,
        )
    else:
        meeting = await meeting_crud.get_meeting(
            db,
            meeting_id,
        )

    if meeting is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="존재하지 않는 모임입니다.",
        )

    if not meeting.use_picktogether:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="PickTogether가 활성화되지 않은 모임입니다.",
        )

    if require_active and meeting.status != "active":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="종료되거나 확정된 모임은 수정할 수 없습니다.",
        )

    return meeting

#전체 투표 선택지 조회
async def get_vote_options(
        db: AsyncSession,
) -> VoteOptionsResponse:
    options = await vote_crud.get_vote_options(db)

    food = []
    activity = []

    for option in options:
        item = VoteOptionResponse.model_validate(option)

        if option.category == "food":
            food.append(item)

        elif option.category == "activity":
            activity.append(item)

    return VoteOptionsResponse(
        food=food,
        activity=activity,
    )

#현재 참여자의 투표 조회
async def get_my_votes(
        db: AsyncSession,
        meeting_id: int,
        member_id: int,
) -> MyVoteResponse:
    await validate_picktogether(db, meeting_id)

    option_ids = await vote_crud.get_my_votes(db, member_id)

    return MyVoteResponse(
        meeting_id=meeting_id,
        member_id=member_id,
        option_ids=option_ids,
        submitted=bool(option_ids),
    )

#투표 등록 및 수정
async def submit_votes(
        db: AsyncSession,
        meeting_id: int,
        member_id: int,
        data: VoteUpdate,
) -> MyVoteResponse:
    await validate_picktogether(db, meeting_id, require_active=True)

    try:
        option_ids = await vote_crud.update_votes(
            db=db, 
            member_id=member_id, 
            option_ids=data.option_ids
        )

    except ValueError as exc:
        await db.rollback()

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    return MyVoteResponse(
        meeting_id=meeting_id,
        member_id=member_id,
        option_ids=option_ids,
        submitted=bool(option_ids),
    )

#최다 득표 항목 조회(공동 1위 포함)
def get_top_options(
        items: list[VoteResultItem],
) -> list[VoteResultItem]:
    if not items:
        return []

    max_count = max(item.vote_count for item in items)

    #아직 투표가 없다면 추천하지 않음
    if max_count == 0:
        return []

    
    return [
        item for item in items
        if item.vote_count == max_count
    ]

#전체 투표 결과 및 추천 조회
async def get_vote_result(
        db: AsyncSession,
        meeting_id: int,
) -> VoteResultResponse:
    await validate_picktogether(db, meeting_id)

    result = await vote_crud.get_vote_result(db, meeting_id)

    food = [
        VoteResultItem.model_validate(item)
        for item in result["food"]
    ]

    activity= [
        VoteResultItem.model_validate(item)
        for item in result["activity"]
    ]

    recommendation = VoteRecommendation(
        food=get_top_options(food),
        activity=get_top_options(activity),
    )

    member_count = result["member_count"]
    submitted_count = result["submitted_count"]

    all_submitted = (
        member_count > 0
        and submitted_count == member_count
    )


    return VoteResultResponse(
        meeting_id=meeting_id,
        member_count=member_count,
        submitted_count=submitted_count,
        food=food,
        activity=activity,
        recommendation=recommendation,
        all_submitted=all_submitted,
    )