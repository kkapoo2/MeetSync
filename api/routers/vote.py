
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from api.db import get_db
from api.dependencies.auth import get_meeting_member
from api.models.member import Member
from api.schemas.vote import (
    VoteOptionsResponse,
    VoteUpdate,
    MyVoteResponse,
    VoteResultResponse,
)
from api.services import picktogether as picktogether_service


router = APIRouter(tags=["PickTogether"])


#전체 투표 선택지 조회
@router.get(
    "/vote-options",
    response_model=VoteOptionsResponse,
)
async def get_vote_options(
    db: AsyncSession = Depends(get_db),
):
    return await picktogether_service.get_vote_options(db)


#현재 참여자의 투표 조회
@router.get(
    "/meetings/{meeting_id}/votes/me",
    response_model=MyVoteResponse,
)
async def get_my_votes(
    meeting_id: int,
    current_member: Member = Depends(get_meeting_member),
    db: AsyncSession = Depends(get_db),
):
    return await picktogether_service.get_my_votes(
        db=db,
        meeting_id=meeting_id,
        member_id=current_member.id,
    )


#투표 등록 및 수정
@router.put(
    "/meetings/{meeting_id}/votes",
    response_model=MyVoteResponse,
)
async def submit_votes(
    meeting_id: int,
    data: VoteUpdate,
    current_member: Member = Depends(get_meeting_member),
    db: AsyncSession = Depends(get_db),
):
    return await picktogether_service.submit_votes(
        db=db,
        meeting_id=meeting_id,
        member_id=current_member.id,
        data=data,
    )


#모임 전체 투표 결과 및 추천 조회
@router.get(
    "/meetings/{meeting_id}/votes/result",
    response_model=VoteResultResponse,
)
async def get_vote_result(
    meeting_id: int,
    current_member: Member = Depends(get_meeting_member),
    db: AsyncSession = Depends(get_db),
):
    return await picktogether_service.get_vote_result(
        db=db,
        meeting_id=meeting_id,
    )
