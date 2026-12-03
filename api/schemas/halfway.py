from pydantic import BaseModel, Field

#참여자별 이동 시간
class MemberTravelTime(BaseModel):
    member_id: int
    nickname: str
    minutes: int = Field(ge=0)


#개별 추천 장소
class HalfwayRecommendation(BaseModel):
    rank: int = Field(ge=1, le=3)

    place_name: str
    address: str

    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)

    average_minutes: float = Field(ge=0)
    max_minutes: int = Field(ge=0)
    min_minutes: int = Field(ge=0)

    fairness_score: float = Field(ge=0)

    travel_times: list[MemberTravelTime]

    ai_reason: str | None = None

#전체 추천 결과
class HalfwayRecommendationResponse(BaseModel):
    meeting_id: int

    member_count: int = Field(ge=0)
    submitted_count: int = Field(ge=0)

    recommendations: list[HalfwayRecommendation] = Field(
        max_length=3
    )