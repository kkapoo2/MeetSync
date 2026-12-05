from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from api.db import get_db
from api.models.member import Member

from api.dependencies.auth import (
    get_meeting_member,
    require_host,
)

from api.schemas.confirmation import (
    ConfirmationCreate,
    ConfirmationResponse,
)

from api.services import confirmation as confirmation_service


router = APIRouter(
    prefix="/meetings",
    tags=["Confirmation"],
)


# 최종 약속 확정 (방장만 가능)
@router.post(
    "/{meeting_id}/confirm",
    response_model=ConfirmationResponse,
    status_code=status.HTTP_201_CREATED,
)
async def confirm_meeting(
    meeting_id: int,
    data: ConfirmationCreate,
    current_member: Member = Depends(require_host),
    db: AsyncSession = Depends(get_db),
):

    return await confirmation_service.confirm_meeting(
        db,
        meeting_id,
        current_member,
        data,
    )


# 최종 약속 결과 조회 (모든 참여자 가능)
@router.get(
    "/{meeting_id}/result",
    response_model=ConfirmationResponse,
)
async def get_confirmed_result(
    meeting_id: int,
    current_member: Member = Depends(get_meeting_member),
    db: AsyncSession = Depends(get_db),
):

    return await confirmation_service.get_confirmed_result(
        db,
        meeting_id,
    )
