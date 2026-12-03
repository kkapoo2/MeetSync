from collections import Counter
from datetime import UTC, date

from api.schemas.availability import (
    WHENWE_TIMEZONE,
    AvailabilityListResponse,
    AvailabilityParticipant,
    AvailabilitySlotCount,
)


def summarize_availability(
    start_date: date, rows, current_member_id: int
) -> AvailabilityListResponse:
    counts = Counter()
    my_slots = []
    participants = {}

    for member_id, nickname, stored_slot in rows:
        if member_id not in participants:
            participants[member_id] = AvailabilityParticipant(
                id=member_id,
                nickname=nickname,
                submitted=False,
            )

        if stored_slot is None:
            continue

        participants[member_id].submitted = True
        slot = stored_slot.replace(tzinfo=UTC).astimezone(WHENWE_TIMEZONE)
        counts[slot] += 1

        if member_id == current_member_id:
            my_slots.append(slot)

    return AvailabilityListResponse(
        start_date=start_date,
        slot_starts=sorted(my_slots),
        slots=[
            AvailabilitySlotCount(slot_start=slot, count=counts[slot])
            for slot in sorted(counts)
        ],
        participants=list(participants.values()),
    )


def recommend_slot(
    summary: AvailabilityListResponse,
) -> AvailabilitySlotCount | None:
    # 슬롯은 시간순이므로 인원수가 같으면 앞 시간대를 고른다.
    return max(summary.slots, key=lambda slot: slot.count, default=None)