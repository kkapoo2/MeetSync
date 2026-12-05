from typing import Literal
from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StrictInt,
    field_validator,
)

#투표 카테고리
VoteCategory = Literal["food", "activity"]

#개별 투표 선택지 응답
class VoteOptionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    category: VoteCategory
    name: str | None = None
    is_active: bool

#전체 투표 선택지 응답
class VoteOptionsResponse(BaseModel):
    food: list[VoteOptionResponse]
    activity: list[VoteOptionResponse]


#투표 등록 및 수정 요청
class VoteUpdate(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
    )

    option_ids: list[StrictInt] = Field(
        min_length=1,
        max_length=100,
    )

    @field_validator("option_ids")
    @classmethod
    def validate_option_ids(
        cls,
        value: list[int],
    ) -> list[int]:

        if any(option_id <= 0 for option_id in value):
            raise ValueError(
                "투표 선택지 ID는 양수여야 합니다."
            )

        if len(value) != len(set(value)):
            raise ValueError(
                "동일한 선택지를 중복 선택할 수 없습니다."
            )

        return value

#현재 참여자의 투표 정보
class MyVoteResponse(BaseModel):
    meeting_id: int
    member_id: int
    option_ids: list[int]
    submitted: bool


#개별 투표 항목의 집계 결과
class VoteResultItem(BaseModel):
    option_id: int
    name: str
    image_url: str | None = None
    vote_count: int = Field(ge=0)
    vote_percent: float = Field(ge=0, le=100)


#최다 득표 추천 결과
class VoteRecommendation(BaseModel):
    food: list[VoteResultItem]
    activity: list[VoteResultItem]


#모임 전체 투표 결과

class VoteResultResponse(BaseModel):
    meeting_id: int
    member_count: int = Field(ge=0)
    submitted_count: int = Field(ge=0)

    food: list[VoteResultItem]
    activity: list[VoteResultItem]

    recommendation: VoteRecommendation
    all_submitted: bool

