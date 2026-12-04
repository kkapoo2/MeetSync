from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict

from api.schemas.meeting import MeetingResponse
from api.schemas.member import MemberResponse


FeatureStatus = Literal[
    "disabled",
    "pending",
    "in_progress",
    "submitted",
    "confirmed",
]

#개별 기능의 진행 상태
class FeatureProgress(BaseModel):
    enabled: bool
    status: FeatureStatus

    submitted_count: int
    total_count: int
    progress_percent: int

    my_submitted: bool

#세 가지 기능의 진행 정보
class DashboardFeatures(BaseModel):
    whenwe: FeatureProgress
    halfway: FeatureProgress
    picktogether: FeatureProgress

#최종 확정된 약속 정보
class ConfirmationSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    start_at: datetime | None
    end_at: datetime | None

    place_name: str | None
    place_address: str | None

    food_option_id: int | None
    activity_option_id: int | None

    confirmed_at: datetime

#대시보드 전체 응답
class DashboardResponse(BaseModel):
    meeting: MeetingResponse

    current_member: MemberResponse
    members: list[MemberResponse]

    member_count: int

    features: DashboardFeatures

    all_features_submitted: bool
    is_confirmed: bool
    is_host: bool

    confirmation: ConfirmationSummary | None = None
    recommended_start_at: datetime | None = None