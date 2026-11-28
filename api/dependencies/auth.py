from fastapi import Depends, HTTPException
from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials,
)
from sqlalchemy.ext.asyncio import AsyncSession

from api.db import get_db
from api.models.member import Member
from api.cruds import member as member_crud

#여러 Router에서 반복적으로 사용할 인증코드

bearer_scheme = HTTPBearer(auto_error=False)

#유효한 인증 토큰 확인
async def get_current_member(
    credentials: HTTPAuthorizationCredentials | None = Depends(
        bearer_scheme
    ),
    db: AsyncSession = Depends(get_db),
) -> Member:

    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="인증 토큰이 필요합니다.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    member = await member_crud.get_member_by_token(
        db,
        credentials.credentials,
    )

    if member is None:
        raise HTTPException(
            status_code=401,
            detail="유효하지 않은 인증 토큰입니다.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return member

#해당 모임의 참여자인지 확인
async def get_meeting_member(
    meeting_id: int,
    member: Member = Depends(get_current_member),
) -> Member:

    if member.meeting_id != meeting_id:
        raise HTTPException(
            status_code=403,
            detail="해당 모임에 접근할 권한이 없습니다.",
        )

    return member

#해당 모임의 방장인지 확인
async def require_host(
    member: Member = Depends(get_meeting_member),
) -> Member:

    if not member.is_host:
        raise HTTPException(
            status_code=403,
            detail="방장만 사용할 수 있는 기능입니다.",
        )

    return member