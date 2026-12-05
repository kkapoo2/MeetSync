from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
)
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from api.db import get_db
from api.models.member import Member

from api.cruds import meeting as meeting_crud
from api.cruds import member as member_crud
from api.cruds.confirmation import get_meeting_for_update
from api.schemas.member import (
    MemberJoin,
    MemberResponse,
    MemberJoinResponse,
)

from api.dependencies.auth import get_meeting_member


router = APIRouter(
    prefix="/meetings",
    tags=["Members"],
)


@router.post(
    "/join",
    response_model=MemberJoinResponse,
    status_code=status.HTTP_201_CREATED,
)
async def join_meeting(
    data: MemberJoin,
    db: AsyncSession = Depends(get_db),
):
    meeting = await meeting_crud.get_meeting_by_invite_code(
        db,
        data.invite_code,
    )

    if meeting is None:
        raise HTTPException(
            status_code=404,
            detail="유효하지 않은 초대 코드입니다.",
        )

    meeting = await get_meeting_for_update(
        db,
        meeting.id,
    )

    if meeting is None:
        raise HTTPException(
            status_code=404,
            detail="존재하지 않는 모임입니다.",
        )
    if meeting.status != "active":
        raise HTTPException(
            status_code=409,
            detail="이미 종료되거나 확정된 모임입니다.",
        )

    existing_member = (
        await member_crud.get_member_by_nickname(
            db,
            meeting.id,
            data.nickname,
        )
    )

    if existing_member is not None:
        raise HTTPException(
            status_code=409,
            detail="이미 사용 중인 닉네임입니다.",
        )

    try:
        member, access_token = (
            await member_crud.create_member(
                db,
                meeting.id,
                data.nickname,
            )
        )

    except IntegrityError as exc:
        await db.rollback()

        if "uq_members_meeting_nickname" in str(exc.orig):
            raise HTTPException(
                status_code=409,
                detail="이미 사용 중인 닉네임입니다.",
            ) from exc

        raise

    return MemberJoinResponse(
        **MemberResponse.model_validate(
            member
        ).model_dump(),
        access_token=access_token,
    )


@router.get(
    "/{meeting_id}/members",
    response_model=list[MemberResponse],
)
async def get_members(
    meeting_id: int,
    current_member: Member = Depends(
        get_meeting_member
    ),
    db: AsyncSession = Depends(get_db),
):
    return await member_crud.get_members(
        db,
        meeting_id,
    )


@router.get(
    "/{meeting_id}/members/me",
    response_model=MemberResponse,
)
async def get_my_member(
    current_member: Member = Depends(
        get_meeting_member
    ),
):
    return current_member