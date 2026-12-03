from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from api.db import get_db
from api.dependencies.auth import get_meeting_member
from api.models.member import Member
from api.schemas.halfway import HalfwayRecommendationResponse
from api.services.halfway import recommend_halfway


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
