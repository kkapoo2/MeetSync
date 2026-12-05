from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from api.db import get_db
from api.dependencies.auth import get_meeting_member
from api.models.member import Member
from api.schemas.halfway import HalfwayRecommendationResponse
from api.services.halfway import (
    recommend_halfway,
    get_saved_recommendations,
)


router = APIRouter(
    prefix="/meetings",
    tags=["Halfway"],
)


@router.post(
    "/{meeting_id}/locations/recommend",
    response_model=HalfwayRecommendationResponse,
    status_code=status.HTTP_200_OK,
    summary="중간 약속 장소 추천",
)
async def recommend_locations(
    meeting_id: int,
    current_member: Member = Depends(get_meeting_member),
    db: AsyncSession = Depends(get_db),
) -> HalfwayRecommendationResponse:

    return await recommend_halfway(
        db,
        meeting_id,
    )


#저장된 중간 약속 장소 추천 결과 조회
@router.get(
    "/{meeting_id}/locations/recommend",
    response_model=HalfwayRecommendationResponse | None,
    status_code=status.HTTP_200_OK,
    summary="저장된 중간 약속 장소 추천 결과 조회",
)
async def get_recommended_locations(
    meeting_id: int,
    current_member: Member = Depends(get_meeting_member),
    db: AsyncSession = Depends(get_db),
) -> HalfwayRecommendationResponse | None:

    return await get_saved_recommendations(
        db,
        meeting_id,
    )
