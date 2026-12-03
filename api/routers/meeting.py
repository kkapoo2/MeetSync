from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from api.cruds import meeting as meeting_crud
from api.db import get_db
from api.dependencies.auth import get_meeting_member
from api.models.member import Member
from api.schemas.meeting import MeetingCreate, MeetingCreateResponse, MeetingResponse

router = APIRouter(prefix="/meetings", tags=["Meetings"])


@router.post(
    "",
    response_model=MeetingCreateResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_meeting(
    data: MeetingCreate,
    db: AsyncSession = Depends(get_db),
):
    try:
        meeting, host, access_token = await meeting_crud.create_meeting(db, data)
    except RuntimeError as exc:
        raise HTTPException(
            status_code=503,
            detail="모임 생성에 실패했습니다. 다시 시도해 주세요.",
        ) from exc

    return MeetingCreateResponse(
        **MeetingResponse.model_validate(meeting).model_dump(),
        member_id=host.id,
        nickname=host.nickname,
        is_host=host.is_host,
        access_token=access_token,
    )


@router.get("/{meeting_id}", response_model=MeetingResponse)
async def get_meeting(
    meeting_id: int,
    current_member: Member = Depends(get_meeting_member),
    db: AsyncSession = Depends(get_db),
):
    meeting = await meeting_crud.get_meeting(db, meeting_id)

    if meeting is None:
        raise HTTPException(status_code=404, detail="모임을 찾을 수 없습니다.")

    return meeting


@router.delete(
    "/{meeting_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(get_meeting_member)],
)
async def delete_meeting(
    meeting_id: int,
    db: AsyncSession = Depends(get_db),
) -> None:
    meeting = await meeting_crud.get_meeting(db, meeting_id)

    if meeting is None:
        raise HTTPException(status_code=404, detail="모임을 찾을 수 없습니다.")

    await db.delete(meeting)
    await db.commit()