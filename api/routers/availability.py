from datetime import UTC, date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from api.cruds import availability as availability_crud
from api.cruds import meeting as meeting_crud
from api.cruds.confirmation import get_meeting_for_update
from api.db import get_db
from api.dependencies.auth import get_meeting_member
from api.models.member import Member
from api.schemas.availability import (
    WHENWE_TIMEZONE,
    AvailabilityCreate,
    AvailabilityListResponse,
    AvailabilityRecommendation,
    AvailabilityResponse,
    AvailabilityResultResponse,
)
from api.services.whenwe import recommend_slot, summarize_availability

router = APIRouter(prefix="/meetings", tags=["WhenWe"])


@router.post("/{meeting_id}/availability", response_model=AvailabilityResponse)
async def create_availability(
    meeting_id: int,
    data: AvailabilityCreate,
    current_member: Member = Depends(get_meeting_member),
    db: AsyncSession = Depends(get_db),
) -> AvailabilityResponse:
    meeting = await get_meeting_for_update(db, meeting_id)

    if meeting is None:
        raise HTTPException(status_code=404, detail="모임을 찾을 수 없습니다.")

    if not meeting.use_whenwe or meeting.status != "active":
        raise HTTPException(
            status_code=409,
            detail="일정을 제출할 수 없는 모임입니다.",
        )

    if meeting.start_date is not None and meeting.end_date is not None:
        if any(
            not meeting.start_date <= slot.date() <= meeting.end_date
            for slot in data.slot_starts
        ):
            raise HTTPException(
                status_code=422,
                detail="선택한 시간이 모임의 날짜 범위를 벗어났습니다.",
            )

    await availability_crud.replace_availability(db, current_member.id, data)

    return AvailabilityResponse(
        start_date=data.start_date,
        slot_starts=data.slot_starts,
    )


async def get_availability_summary(
    db: AsyncSession,
    current_member: Member,
    start_date: date,
):
    meeting = await meeting_crud.get_meeting(db, current_member.meeting_id)

    if meeting is None:
        raise HTTPException(status_code=404, detail="모임을 찾을 수 없습니다.")

    if not meeting.use_whenwe:
        raise HTTPException(
            status_code=409,
            detail="시간 조율을 사용하지 않는 모임입니다.",
        )

    try:
        rows = await availability_crud.list_availability_rows(
            db, meeting.id, start_date
        )
    except OverflowError as exc:
        raise HTTPException(
            status_code=422,
            detail="지원하는 날짜 범위를 벗어났습니다.",
        ) from exc

    summary = summarize_availability(start_date, rows, current_member.id)
    return summary, rows


@router.get(
    "/{meeting_id}/availability",
    response_model=AvailabilityListResponse,
)
async def list_availability(
    start_date: date,
    current_member: Member = Depends(get_meeting_member),
    db: AsyncSession = Depends(get_db),
):
    summary, _ = await get_availability_summary(db, current_member, start_date)
    return summary


@router.get(
    "/{meeting_id}/availability/result",
    response_model=AvailabilityResultResponse,
)
async def availability_result(
    start_date: date,
    current_member: Member = Depends(get_meeting_member),
    db: AsyncSession = Depends(get_db),
):
    summary, rows = await get_availability_summary(db, current_member, start_date)
    best_slot = recommend_slot(summary)

    if best_slot is None:
        return AvailabilityResultResponse(
            start_date=start_date,
            recommendation=None,
        )

    member_ids = [
        member_id
        for member_id, _, stored_slot in rows
        if stored_slot is not None
        and stored_slot.replace(tzinfo=UTC).astimezone(WHENWE_TIMEZONE)
        == best_slot.slot_start
    ]

    return AvailabilityResultResponse(
        start_date=start_date,
        recommendation=AvailabilityRecommendation(
            slot_start=best_slot.slot_start,
            count=best_slot.count,
            member_ids=member_ids,
        ),
    )