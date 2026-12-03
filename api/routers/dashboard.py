from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
)

from sqlalchemy.ext.asyncio import AsyncSession

from api.db import get_db
from api.models.member import Member

from api.dependencies.auth import get_meeting_member

from api.cruds import meeting as meeting_crud
from api.cruds import dashboard as dashboard_crud

from api.schemas.dashboard import DashboardResponse


router = APIRouter(
    prefix="/meetings",
    tags=["Dashboard"],
)


@router.get(
    "/{meeting_id}/dashboard",
    response_model=DashboardResponse,
)
async def get_dashboard(
    meeting_id: int,
    current_member: Member = Depends(
        get_meeting_member
    ),
    db: AsyncSession = Depends(get_db),
):

    meeting = await meeting_crud.get_meeting(
        db,
        meeting_id,
    )

    if meeting is None:
        raise HTTPException(
            status_code=404,
            detail="모임을 찾을 수 없습니다.",
        )

    return await dashboard_crud.get_dashboard(
        db,
        meeting,
        current_member,
    )