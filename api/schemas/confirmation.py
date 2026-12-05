from datetime import datetime, UTC

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    AwareDatetime,
    model_validator,
    field_validator,
)


# 최종 약속 확정 요청
class ConfirmationCreate(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",
    )

    # WhenWe
    start_at: AwareDatetime | None = None
    end_at: AwareDatetime | None = None

    # Halfway
    place_name: str | None = Field(
        default=None,
        min_length=1,
        max_length=100,
    )
    place_address: str | None = Field(
        default=None,
        max_length=255,
    )
    latitude: float | None = Field(
        default=None,
        ge=-90,
        le=90,
    )
    longitude: float | None = Field(
        default=None,
        ge=-180,
        le=180,
    )

    # PickTogether
    food_option_id: int | None = Field(
        default=None,
        gt=0,
    )
    activity_option_id: int | None = Field(
        default=None,
        gt=0,
    )

    @model_validator(mode="after")
    def validate_confirmation(self):

        if (self.start_at is None) != (self.end_at is None):
            raise ValueError(
                "시작 시간과 종료 시간을 함께 입력해 주세요."
            )

        if (
            self.start_at is not None
            and self.end_at is not None
            and self.end_at <= self.start_at
        ):
            raise ValueError(
                "종료 시간은 시작 시간보다 늦어야 합니다."
            )

        if (self.latitude is None) != (self.longitude is None):
            raise ValueError(
                "위도와 경도를 함께 입력해 주세요."
            )

        return self


# 최종 약속 확정 응답
class ConfirmationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    meeting_id: int

    start_at: datetime | None
    end_at: datetime | None

    place_name: str | None
    place_address: str | None
    latitude: float | None
    longitude: float | None

    food_option_id: int | None
    activity_option_id: int | None

    confirmed_at: datetime

    @field_validator(
        "start_at",
        "end_at",
        "confirmed_at",
        mode="after",
    )
    @classmethod
    def attach_timezone(cls, value):
        if value is not None and value.tzinfo is None:
            return value.replace(tzinfo=UTC)

        return value
