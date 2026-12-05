from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
import hashlib
import json

from api.models.halfway import HalfwayResult
from api.schemas.halfway import HalfwayRecommendationResponse
from api.models.member import Member
from api.models.location import Location


#모임 참여자별 출발지 조회
async def get_member_locations(
    db: AsyncSession,
    meeting_id: int,
) -> list[dict]:

    result = await db.execute(
        select(
            Member.id.label("member_id"),
            Member.nickname,
            Location.place_name,
            Location.address,
            Location.latitude,
            Location.longitude,
        )
        .select_from(Member)
        .outerjoin(
            Location,
            Member.id == Location.member_id,
        )
        .where(
            Member.meeting_id == meeting_id
        )
        .order_by(
            Member.is_host.desc(),
            Member.id.asc(),
        )
    )

    members = []

    for row in result.mappings().all():
        members.append({
            "member_id": row["member_id"],
            "nickname": row["nickname"],
            "place_name": row["place_name"],
            "address": row["address"],
            "latitude": (
                float(row["latitude"])
                if row["latitude"] is not None
                else None
            ),
            "longitude": (
                float(row["longitude"])
                if row["longitude"] is not None
                else None
            ),
        })

    return members

#출발지가 등록된 참여자만 조회
async def get_submitted_locations(
    db: AsyncSession,
    meeting_id: int,
) -> dict:

    members = await get_member_locations(
        db, meeting_id
    )

    submitted_members = [
        member
        for member in members
        if member["latitude"] is not None
        and member["longitude"] is not None
    ]

    return {
        "member_count": len(members),
        "submitted_count": len(submitted_members),
        "locations": submitted_members,
    }


#참여자 및 출발지 상태를 식별하는 해시 생성
def create_input_hash(members: list[dict]) -> str:

    sorted_members = sorted(
        members,
        key=lambda member: member["member_id"],
    )

    payload = json.dumps(
        sorted_members,
        ensure_ascii=False,
        sort_keys=True,
        separators=(",", ":"),
    )

    return hashlib.sha256(
        payload.encode("utf-8")
    ).hexdigest()


# DB에 저장된 추천 결과 조회
async def get_halfway_result(
    db: AsyncSession,
    meeting_id: int,
) -> HalfwayResult | None:

    result = await db.execute(
        select(HalfwayResult).where(
            HalfwayResult.meeting_id == meeting_id
        )
    )

    return result.scalar_one_or_none()


#현재 출발지와 일치하는 추천 결과만 조회
async def get_valid_halfway_result(
    db: AsyncSession,
    meeting_id: int,
) -> HalfwayRecommendationResponse | None:

    members = await get_member_locations(
        db,
        meeting_id,
    )

    current_hash = create_input_hash(members)

    saved_result = await get_halfway_result(
        db,
        meeting_id,
    )

    if saved_result is None:
        return None

    if saved_result.input_hash != current_hash:
        return None

    return HalfwayRecommendationResponse.model_validate(
        saved_result.result
    )

#추천 결과 생성 또는 갱신
async def save_halfway_result(
    db: AsyncSession,
    meeting_id: int,
    input_hash: str,
    data: HalfwayRecommendationResponse,
) -> HalfwayResult:

    saved_result = await get_halfway_result(
        db,
        meeting_id,
    )

    result_data = data.model_dump(mode="json")

    if saved_result is None:

        saved_result = HalfwayResult(
            meeting_id=meeting_id,
            input_hash=input_hash,
            result=result_data,
        )

        db.add(saved_result)

    else:

        saved_result.input_hash = input_hash
        saved_result.result = result_data

    await db.flush()
    await db.refresh(saved_result)

    return saved_result
