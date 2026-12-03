from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from api.models.location import Location
from api.models.member import Member
from api.schemas.location import LocationUpdate


#현재 참여자의 출발지 조회
async def get_location(
    db: AsyncSession,
    member_id: int,
) -> Location | None:

    result = await db.execute(
        select(Location)
        .where(Location.member_id == member_id)
    )

    return result.scalar_one_or_none()


#출발지 등록 및 수정
async def update_location(
    db: AsyncSession,
    member_id: int,
    data: LocationUpdate,
) -> Location:

    #동일 참여자의 동시 출발지 수정 방지
    result = await db.execute(
        select(Member.id)
        .where(Member.id == member_id)
        .with_for_update()
    )

    result.scalar_one()

    #기존 출발지 조회
    result = await db.execute(
        select(Location)
        .where(Location.member_id == member_id)
        .with_for_update()
    )

    location = result.scalar_one_or_none()

    #좌표 타입 변환
    latitude = Decimal(str(data.latitude))
    longitude = Decimal(str(data.longitude))

    #출발지가 없는 경우 새로 등록
    if location is None:
        location = Location(
            member_id=member_id,
            place_name=data.place_name,
            address=data.address,
            latitude=latitude,
            longitude=longitude,
        )

        db.add(location)

    #기존 출발지가 있는 경우 수정
    else:
        location.place_name = data.place_name
        location.address = data.address
        location.latitude = latitude
        location.longitude = longitude

    await db.commit()
    await db.refresh(location)

    return location
