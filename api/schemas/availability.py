from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, model_validator

WHENWE_TIMEZONE = ZoneInfo("Asia/Seoul")
SLOT_HOURS = (12, 14, 16, 18)
WINDOW_DAYS = 7


class AvailabilityCreate(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        json_schema_extra={
            "examples": [
                {
                    "start_date": "2026-12-05",
                    "slot_starts": [
                        "2026-12-05T14:00:00+09:00"
                    ],
                }
            ]
        },
    )

    start_date: date
    slot_starts: list[AwareDatetime] = Field(
        min_length=1,
        max_length=WINDOW_DAYS * len(SLOT_HOURS),
    )

    @model_validator(mode="after")
    def validate_slots(self) -> "AvailabilityCreate":
        try:
            end_date = self.start_date + timedelta(days=WINDOW_DAYS)
            slots = [
                slot.astimezone(WHENWE_TIMEZONE)
                for slot in self.slot_starts
            ]
        except OverflowError as exc:
            raise ValueError("지원하는 날짜 범위를 벗어났습니다.") from exc

        for slot in slots:
            if not self.start_date <= slot.date() < end_date:
                raise ValueError("선택한 시간은 시작일부터 7일 이내여야 합니다.")

            if slot.hour not in SLOT_HOURS or any(
                (slot.minute, slot.second, slot.microsecond)
            ):
                raise ValueError(
                    "한국 시간 기준 12, 14, 16, 18시만 선택할 수 있습니다."
                )

        if len(set(slots)) != len(slots):
            raise ValueError("같은 시간대를 중복해서 선택할 수 없습니다.")

        self.slot_starts = sorted(slots)
        return self


class AvailabilityResponse(BaseModel):
    start_date: date
    slot_starts: list[datetime]

class AvailabilitySlotCount(BaseModel):
    slot_start: datetime
    count: int


class AvailabilityParticipant(BaseModel):
    id: int
    nickname: str
    submitted: bool


class AvailabilityListResponse(AvailabilityResponse):
    slots: list[AvailabilitySlotCount]
    participants: list[AvailabilityParticipant]

class AvailabilityRecommendation(AvailabilitySlotCount):
    member_ids: list[int]


class AvailabilityResultResponse(BaseModel):
    start_date: date
    recommendation: AvailabilityRecommendation | None