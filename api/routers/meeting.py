from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
    Response,
)
from sqlalchemy.ext.asyncio import AsyncSession

from api.db import get_db
from api.cruds import meeting as meeting_crud
from api.schemas.meeting import (
    MeetingCreate,
    MeetingResponse,
    MeetingCreateResponse,
)
from api.models.member import Member
from api.dependencies.auth import get_meeting_member, require_host

router = APIRouter(
    prefix="/meetings",
    tags=["Meetings"],
)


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
        meeting, host, access_token = (
            await meeting_crud.create_meeting(db, data)
        )

    except RuntimeError as exc:
        raise HTTPException(
            status_code=503,
            detail="모임 생성에 실패했습니다. 다시 시도해 주세요.",
        ) from exc

    return MeetingCreateResponse(
        **MeetingResponse.model_validate(
            meeting
        ).model_dump(),
        member_id=host.id,
        nickname=host.nickname,
        is_host=host.is_host,
        access_token=access_token,
    )


@router.get(
    "/{meeting_id}",
    response_model=MeetingResponse,
)
async def get_meeting(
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

    return meeting

#모임  삭제(방장 전용)
@router.delete(
    "/{meeting_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
)

async def delete_meeting(
    meeting_id: int,
    current_member: Member = Depends(require_host),
    db: AsyncSession = Depends(get_db),
):
    meeting = await meeting_crud.get_meeting(
        db, meeting_id
    )

    if meeting is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="존재하지 않는 모임입니다.",
        )

    await meeting_crud.delete_meeting(db, meeting)

    return Response(
        status_code=status.HTTP_204_NO_CONTENT
    )