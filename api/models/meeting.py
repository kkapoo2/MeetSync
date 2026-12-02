from datetime import date, datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    String,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from api.db import Base

#모임의 기본 정보와 사용할 기능을 저장하는 모델

class Meeting(Base):
    __tablename__ = "meetings"

    __table_args__ = (
        CheckConstraint(
            "use_whenwe OR use_halfway OR use_picktogether",
            name="ck_meetings_enabled_features",
        ),
        CheckConstraint(
            "start_date IS NULL OR end_date IS NULL "
            "OR start_date <= end_date",
            name="ck_meetings_date_range",
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True, autoincrement=True
    )

    title: Mapped[str] = mapped_column(
        String(100), nullable=False
    )

    invite_code: Mapped[str] = mapped_column(
        String(8), unique=True, nullable=False
    )

    use_whenwe: Mapped[bool] = mapped_column(
        Boolean, default=True, nullable=False
    )

    use_halfway: Mapped[bool] = mapped_column(
        Boolean, default=True, nullable=False
    )

    use_picktogether: Mapped[bool] = mapped_column(
        Boolean, default=True, nullable=False
    )

    start_date: Mapped[date | None] = mapped_column(
        Date, nullable=True
    )

    end_date: Mapped[date | None] = mapped_column(
        Date, nullable=True
    )

    status: Mapped[str] = mapped_column(
        String(20), default="active", nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.utc_timestamp(),
        nullable=False,
    )