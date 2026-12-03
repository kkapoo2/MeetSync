import asyncio
from sqlalchemy import select
from api.db import AsyncSessionLocal, async_engine
from api.models.vote import VoteOption

#PickTogether 기본 투표 선택지
DEFAULT_VOTE_OPTIONS = {
    "food": [
        "이탈리안",
        "한식",
        "일식",
        "중식",
    ],
    "activity": [
        "감성 카페",
        "전시 관람",
        "산책",
        "보드게임",
    ],
}

async def seed_vote_options():
    async with AsyncSessionLocal() as db:
        created_count = 0

        for category, names in DEFAULT_VOTE_OPTIONS.items():
            for name in names:
                result = await db.execute(
                    select(VoteOption).where(
                        VoteOption.category == category,
                        VoteOption.name == name,
                    )
                )

                existing_option = result.scalar_one_or_none()

                #이미 등록된 선택지는 건너뛰기
                if existing_option is not None:
                    continue

                option = VoteOption(
                    category=category,
                    name=name,
                    is_active=True,
                )

                db.add(option)
                created_count += 1
        await db.commit()

        print(f"투표 선택지 {created_count}개 등록 완료")

async def main():
    try:
        await seed_vote_options()
    finally:
        await async_engine.dispose()

if __name__ == "__main__":
    asyncio.run(main())