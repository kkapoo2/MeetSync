from datetime import datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from api.db import Base

#PickTogether에서 사용하는 투표 선택지와 참여자의 투표 기록을 저장하는 모델

class VoteOption(Base):
    __tablename__ = "vote_options"

    __table_args__ = (
        UniqueConstraint(
            "category",
            "name",
            name="uq_vote_options_category_name",
        ),
        CheckConstraint(
            "category IN ('food', 'activity')",
            name="ck_vote_options_category",
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True, autoincrement=True
    )

    category: Mapped[str] = mapped_column(
        String(20), nullable=False
    )

    name: Mapped[str] = mapped_column(
        String(50), nullable=False
    )

    image_url: Mapped[str | None] = mapped_column(
        String(500), nullable=True
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean, default=True, nullable=False
    )


class Vote(Base):
    __tablename__ = "votes"

    __table_args__ = (
        UniqueConstraint(
            "member_id",
            "option_id",
            name="uq_votes_member_option",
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

    option_id: Mapped[int] = mapped_column(
        ForeignKey("vote_options.id"),
        nullable=False,
        index=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.utc_timestamp(),
        nullable=False,
    )