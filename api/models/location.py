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

#Halfway에서 각 참여자의 출발 장소를 저장하는 모델

class Location(Base):
    __tablename__ = "locations"

    id: Mapped[int] = mapped_column(
        primary_key=True, autoincrement=True
    )

    member_id: Mapped[int] = mapped_column(
        ForeignKey("members.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )

    place_name: Mapped[str] = mapped_column(
        String(100), nullable=False
    )

    address: Mapped[str] = mapped_column(
        String(255), nullable=False
    )

    latitude: Mapped[Decimal] = mapped_column(
        Numeric(10, 7), nullable=False
    )

    longitude: Mapped[Decimal] = mapped_column(
        Numeric(10, 7), nullable=False
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.utc_timestamp(),
        onupdate=func.utc_timestamp(),
        nullable=False,
    )