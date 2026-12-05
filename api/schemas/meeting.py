from datetime import UTC, date, datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    model_validator,
    field_validator,
)


class MeetingCreate(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",
    )

    title: str = Field(min_length=1, max_length=100)
    nickname: str = Field(min_length=1, max_length=30)

    use_whenwe: bool = True
    use_halfway: bool = True
    use_picktogether: bool = True

    start_date: date | None = None
    end_date: date | None = None

    @model_validator(mode="after")
    def validate_meeting(self):
        if not any([
            self.use_whenwe,
            self.use_halfway,
            self.use_picktogether,
        ]):
            raise ValueError(
                "최소 한 가지 기능을 선택해야 합니다."
            )

        if (self.start_date is None) != (
            self.end_date is None
        ):
            raise ValueError(
                "시작일과 종료일은 함께 입력해야 합니다."
            )

        if self.start_date and self.end_date:
            if self.start_date > self.end_date:
                raise ValueError(
                    "종료일은 시작일보다 빠를 수 없습니다."
                )

        return self


class MeetingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    invite_code: str

    use_whenwe: bool
    use_halfway: bool
    use_picktogether: bool

    start_date: date | None
    end_date: date | None

    status: str
    created_at: datetime
    
    @field_validator("created_at", mode="after")
    @classmethod
    def attach_timezone(cls, value: datetime) -> datetime:
        if value.tzinfo is None:
            return value.replace(tzinfo=UTC)

        return value


class MeetingCreateResponse(MeetingResponse):
    member_id: int
    nickname: str
    is_host: bool
    access_token: str
    token_type: str = "bearer"