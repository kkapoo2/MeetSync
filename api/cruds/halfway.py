from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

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
