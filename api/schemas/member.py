from datetime import datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
)


class MemberJoin(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True
    )

    invite_code: str = Field(
        min_length=8,
        max_length=8,
        pattern=r"^[A-Za-z2-9]{8}$",
    )

    nickname: str = Field(
        min_length=1,
        max_length=30,
    )

    @field_validator("invite_code")
    @classmethod
    def normalize_invite_code(cls, value: str) -> str:
        return value.upper()


class MemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    meeting_id: int
    nickname: str
    is_host: bool
    joined_at: datetime


class MemberJoinResponse(MemberResponse):
    access_token: str
    token_type: str = "bearer"