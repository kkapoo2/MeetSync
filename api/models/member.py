from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from api.db import Base

#모임에 참여한 비회원의 정보와 방장 권한을 저장하는 모델

class Member(Base):
    __tablename__ = "members"

    __table_args__ = (
        UniqueConstraint(
            "meeting_id",
            "nickname",
            name="uq_members_meeting_nickname",
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True, autoincrement=True
    )

    meeting_id: Mapped[int] = mapped_column(
        ForeignKey("meetings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    nickname: Mapped[str] = mapped_column(
        String(30), nullable=False
    )

    is_host: Mapped[bool] = mapped_column(
        Boolean, default=False, nullable=False
    )

    token_hash: Mapped[str] = mapped_column(
        String(64), unique=True, nullable=False
    )

    joined_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.utc_timestamp(),
        nullable=False,
    )