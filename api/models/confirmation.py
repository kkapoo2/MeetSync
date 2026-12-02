from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Numeric,
    String,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from api.db import Base

#방장이 최종적으로 확정한 약속 정보를 저장하는 모델

class Confirmation(Base):
    __tablename__ = "confirmations"

    id: Mapped[int] = mapped_column(
        primary_key=True, autoincrement=True
    )

    meeting_id: Mapped[int] = mapped_column(
        ForeignKey("meetings.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )

    start_at: Mapped[datetime | None] = mapped_column(
        DateTime, nullable=True
    )

    end_at: Mapped[datetime | None] = mapped_column(
        DateTime, nullable=True
    )

    place_name: Mapped[str | None] = mapped_column(
        String(100), nullable=True
    )

    place_address: Mapped[str | None] = mapped_column(
        String(255), nullable=True
    )

    latitude: Mapped[Decimal | None] = mapped_column(
        Numeric(10, 7), nullable=True
    )

    longitude: Mapped[Decimal | None] = mapped_column(
        Numeric(10, 7), nullable=True
    )

    food_option_id: Mapped[int | None] = mapped_column(
        ForeignKey("vote_options.id"),
        nullable=True,
    )

    activity_option_id: Mapped[int | None] = mapped_column(
        ForeignKey("vote_options.id"),
        nullable=True,
    )

    confirmed_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.utc_timestamp(),
        nullable=False,
    )