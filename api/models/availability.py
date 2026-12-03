from datetime import datetime

from sqlalchemy import (
    DateTime,
    ForeignKey,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from api.db import Base

#WhenWe 기능에서 참여자가 선택한 가능 시간 저장하는 모델

class Availability(Base):
    __tablename__ = "availabilities"

    __table_args__ = (
        UniqueConstraint(
            "member_id",
            "slot_start",
            name="uq_availabilities_member_slot",
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True, autoincrement=True
    )

    member_id: Mapped[int] = mapped_column(
        ForeignKey("members.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    slot_start: Mapped[datetime] = mapped_column(
        DateTime, nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.utc_timestamp(),
        nullable=False,
    )