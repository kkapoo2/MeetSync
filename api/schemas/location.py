from datetime import UTC, datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
)


#출발지 등록 및 수정 요청
class LocationUpdate(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",
    )

    place_name: str = Field(
        min_length=1,
        max_length=100,
    )

    address: str = Field(
        max_length=255,
    )

    latitude: float = Field(
        ge=-90,
        le=90,
    )

    longitude: float = Field(
        ge=-180,
        le=180,
    )


#등록된 출발지 응답
class LocationResponse(BaseModel):
    model_config = ConfigDict(
        from_attributes=True
    )

    id: int
    member_id: int

    place_name: str
    address: str

    latitude: float
    longitude: float

    updated_at: datetime

    @field_validator("updated_at", mode="after")
    @classmethod
    def attach_timezone(cls, value: datetime) -> datetime:
        if value.tzinfo is None:
            return value.replace(tzinfo=UTC)

        return value


#참여자별 출발지 정보
class MemberLocationResponse(BaseModel):
    member_id: int
    nickname: str

    place_name: str | None = None
    address: str | None = None

    latitude: float | None = None
    longitude: float | None = None

    submitted: bool


#모임 전체 출발지 조회 응답
class MeetingLocationsResponse(BaseModel):
    meeting_id: int

    member_count: int = Field(ge=0)
    submitted_count: int = Field(ge=0)

    all_submitted: bool

    locations: list[MemberLocationResponse]
