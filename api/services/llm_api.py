import json
import logging

import httpx

from api.config import settings


logger = logging.getLogger(__name__)

LLM_MODEL = "gemini-3.5-flash-lite"

LLM_API_URL = (
    "https://generativelanguage.googleapis.com"
    f"/v1beta/models/{LLM_MODEL}:generateContent"
)


SYSTEM_PROMPT = """
당신은 약속 장소 추천 서비스 MeetSync의 AI입니다.

제공된 추천 장소와 이동 시간 데이터를 바탕으로
각 장소의 추천 이유를 작성하세요.

규칙:
1. 제공된 데이터만 사용하세요.
2. 추천 순위와 이동 시간을 변경하지 마세요.
3. 확인되지 않은 주변 시설이나 교통 정보를
   만들어내지 마세요.
4. 평균 이동 시간, 최대 이동 시간,
   참여자 간 이동 시간 차이를 고려하세요.
5. 각 장소의 장점과 단점을 객관적으로 설명하세요.
6. 각 추천 이유는 한국어 2~3문장으로 작성하세요.
7. 반드시 아래 JSON 형식으로 응답하세요.
8. 공평성 점수는 낮을수록 좋은 점수입니다.
9. 이동 시간 차이가 작다는 이유만으로
   전체적으로 가장 공평한 장소라고 단정하지 마세요.
10. 이동 시간은 실제 확정 시간이 아닌 예상 시간입니다.
11. 동일한 점수라도 제공된 추천 순위를 유지하세요.

{
    "recommendations": [
        {
            "rank": 1,
            "reason": "추천 이유"
        }
    ]
}
"""


#AI에 전달할 추천 데이터 생성
def build_recommendation_data(
    recommendations: list[dict],
) -> list[dict]:

    return [
        {
            "rank": item["rank"],
            "place_name": item["place_name"],
            "average_minutes": item["average_minutes"],
            "max_minutes": item["max_minutes"],
            "min_minutes": item["min_minutes"],
            "gap_minutes": (
                item["max_minutes"]
                - item["min_minutes"]
            ),
            "fairness_score": item["fairness_score"],
        }
        for item in recommendations
    ]


#Gemini API를 이용한 추천 이유 생성
async def generate_recommendation_reasons(
    recommendations: list[dict],
) -> dict[int, str]:

    if not recommendations:
        return {}

    key = settings.LLM_API_KEY.strip()

    if not key:
        logger.warning("LLM API key is not configured")
        return {}

    recommendation_data = build_recommendation_data(
        recommendations
    )

    try:
        async with httpx.AsyncClient(
            timeout=15.0
        ) as client:

            response = await client.post(
                LLM_API_URL,
                headers={
                    "x-goog-api-key": key,
                    "Content-Type": "application/json",
                },
                json={
                    "systemInstruction": {
                        "parts": [
                            {"text": SYSTEM_PROMPT}
                        ]
                    },
                    "contents": [
                        {
                            "role": "user",
                            "parts": [
                                {
                                    "text": json.dumps(
                                        recommendation_data,
                                        ensure_ascii=False,
                                    )
                                }
                            ],
                        }
                    ],
                    "generationConfig": {
                        "temperature": 0.2,
                        "maxOutputTokens": 2048,
                        "responseMimeType": "application/json",
                    },
                },
            )

            response.raise_for_status()
            data = response.json()

        candidate = data["candidates"][0]

        if candidate.get("finishReason") != "STOP":
            return {}

        parts = candidate["content"]["parts"]

        content = "".join(
            part.get("text", "")
            for part in parts
            if not part.get("thought", False)
        )

        parsed = json.loads(content)

        valid_ranks = {
            item["rank"]
            for item in recommendations
        }

        reasons = {}

        for item in parsed["recommendations"]:

            rank = item["rank"]
            reason = item["reason"]

            if (
                type(rank) is int
                and rank in valid_ranks
                and isinstance(reason, str)
                and reason.strip()
            ):
                reasons[rank] = reason.strip()[:500]

        return reasons

    except httpx.HTTPStatusError as exc:
        logger.warning(
            "Gemini API HTTP error: %s",
            exc.response.status_code,
        )

    except (
        httpx.RequestError,
        ValueError,
        KeyError,
        IndexError,
        TypeError,
        AttributeError,
    ) as exc:
        logger.warning(
            "Gemini API processing failed: %s",
            type(exc).__name__,
        )

    return {}


#기존 추천 결과에 AI 추천 이유 추가
async def attach_ai_reasons(
    recommendations: list[dict],
) -> list[dict]:

    reasons = await generate_recommendation_reasons(
        recommendations
    )

    return [
        {
            **item,
            "ai_reason": reasons.get(item["rank"]),
        }
        for item in recommendations
    ]
