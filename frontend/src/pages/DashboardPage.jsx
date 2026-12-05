import Button from "../components/common/Button.jsx";
import Icon from "../components/common/Icon.jsx";
import ConfirmationModal from "../components/meeting/ConfirmationModal.jsx";
import { useMeeting } from "../state/MeetingContext.jsx";
import { useEffect, useState } from "react";
import { meetingRequest } from "../utils/meetingApi.js";

function formatWhenWeSlot(slot, endSlot = null) {
  if (!slot) return "";

  const start = new Date(slot);
  if (Number.isNaN(start.getTime())) return "";

  const end = endSlot
    ? new Date(endSlot)
    : new Date(start.getTime() + 2 * 60 * 60 * 1000);

  if (Number.isNaN(end.getTime())) return "";

  const date = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(start);

  const time = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  return `${date} ${time.format(start)} ~ ${time.format(end)}`;
}

export default function DashboardPage({ dashboard } = {}) {
  const {
    meetingSession,
    setTab,
    submitted,
    votes,
    confirmed: demoConfirmed,
    setConfirmed,
    place,
    notify,
    enabledFeatures,
  } = useMeeting();
  const [voteResult, setVoteResult] = useState(null);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [savedConfirmation, setSavedConfirmation] = useState(null);

  const confirmed = meetingSession
    ? dashboard?.is_confirmed === true ||
    savedConfirmation?.meeting_id === meetingSession.id
    : demoConfirmed;
  const finalConfirmation = meetingSession
    ? dashboard?.confirmation ??
    (
      savedConfirmation?.meeting_id === meetingSession.id
        ? savedConfirmation
        : null
    )
    : null;
  const canConfirm = meetingSession
    ? dashboard?.is_host === true &&
    dashboard?.all_features_submitted === true &&
    !confirmed
    : !confirmed;
  const meetingId = meetingSession?.id;
  const token = meetingSession?.token;
  const pickTogetherEnabled = enabledFeatures.some((feature) => feature.id === 3);

  useEffect(() => {
    setVoteResult(null);
    if (!meetingId || !token || !pickTogetherEnabled) return;

    const controller = new AbortController();
    let timer;

    async function loadVoteResult() {
      try {
        const result = await meetingRequest(
          `/meetings/${meetingId}/votes/result`,
          { token, signal: controller.signal },
        );

        if (!controller.signal.aborted) {
          setVoteResult(result);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("PickTogether 결과 조회 실패", error);
        }
      } finally {
        if (!controller.signal.aborted) {
          timer = window.setTimeout(loadVoteResult, 5000);
        }
      }
    }

    loadVoteResult();

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [meetingId, token, pickTogetherEnabled]);

  const currentVoteResult =
    voteResult?.meeting_id === meetingId ? voteResult : null;

  const pickTogetherComplete = meetingSession
    ? currentVoteResult?.all_submitted === true
    : votes.length > 0;

  const topVoteNames = pickTogetherComplete && currentVoteResult
    ? [
      ...(currentVoteResult.food ?? []),
      ...(currentVoteResult.activity ?? []),
    ]
      .filter((option) => option.vote_count > 0)
      .sort((a, b) => b.vote_count - a.vote_count || a.option_id - b.option_id)
      .slice(0, 2)
      .map((option) => option.name)
      .join(" · ")
    : "";

  const confirmedFoodName = (
    currentVoteResult?.food ?? []
  ).find(
    (option) =>
      option.option_id === finalConfirmation?.food_option_id
  )?.name;

  const confirmedActivityName = (
    currentVoteResult?.activity ?? []
  ).find(
    (option) =>
      option.option_id === finalConfirmation?.activity_option_id
  )?.name;

  const confirmedTasteText = [
    confirmedFoodName,
    confirmedActivityName,
  ]
    .filter(Boolean)
    .join(" · ");


  const pickTogetherText = meetingSession
    ? confirmed
      ? confirmedFoodName && confirmedActivityName
        ? confirmedTasteText
        : "확정된 취향을 불러오는 중..."
      : topVoteNames || "함께 취향을 골라주세요"
    : votes.join(", ") || "함께 취향을 골라주세요";

  const whenweStatus = dashboard?.features?.whenwe?.status;
  const whenweComplete = meetingSession
    ? whenweStatus === "submitted" || whenweStatus === "confirmed"
    : submitted;

  const recommendedTime = whenweComplete
    ? formatWhenWeSlot(dashboard?.recommended_start_at)
    : "";


  const confirmedTime = formatWhenWeSlot(
    finalConfirmation?.start_at,
    finalConfirmation?.end_at
  );

  const whenweText = meetingSession
    ? confirmed
      ? confirmedTime || "확정 시간을 불러오는 중..."
      : recommendedTime || "언제 만날까요?"
    : "목요일 14:00 ~ 16:00";

  const halfwayStatus = dashboard?.features?.halfway?.status;

  const recommendedPlace = dashboard?.recommended_place;

  const confirmedPlace = confirmed
    ? finalConfirmation?.place_name
    : null;


  const halfwayText = meetingSession
    ? confirmed
      ? confirmedPlace || "확정 장소를 불러오는 중..."
      : recommendedPlace?.place_name ||
      (!dashboard
        ? "만남 장소를 불러오는 중..."
        : halfwayStatus === "submitted"
          ? "만남 장소 추천이 필요해요"
          : "출발지 등록을 기다리고 있어요")
    : place;


  const cardText = {
    1: whenweText,
    2: halfwayText,
    3: pickTogetherText,
  };


  const confirmedSummary = enabledFeatures
    .map((feature) => {
      if (meetingSession) {
        if (feature.id === 1) return confirmedTime;
        if (feature.id === 2) return confirmedPlace;
        if (feature.id === 3) return confirmedTasteText;

        return "";
      }

      if (feature.id === 1) {
        return "6월 18일 목요일 오후 2시";
      }

      if (feature.id === 3 && !votes.length) {
        return "음식과 활동 함께하기";
      }

      return cardText[feature.id];
    })
    .filter(Boolean)
    .join(" · ");


  return (
    <>
      <div className="dashboard-welcome">
        <div>
          <span className="small-tag">
            {confirmed ? "약속 확정" : "함께 만드는 약속"}
          </span>
          <h2>
            {confirmed ? "우리의 약속이 완성됐어요!" : "다음 만남이 기다려져요."}
          </h2>
          <p>
            {confirmed
              ? [confirmedSummary, "함께 만나요."].filter(Boolean).join(" · ")
              : enabledFeatures.length === 3
                ? "세 가지 선택을 함께 완성하고, 소중한 만남을 시작하세요."
                : `선택한 ${enabledFeatures.length}가지 항목을 함께 완성하고, 소중한 만남을 시작하세요.`}
          </p>
        </div>
        <span className="welcome-art">
          <Icon name={confirmed ? "check" : "calendar"} size={54} />
        </span>
      </div>

      <div
        className="dashboard-cards"
        style={{ "--meeting-feature-count": enabledFeatures.length }}
      >
        {enabledFeatures.map((feature) => {
          const scheduleComplete = feature.id === 1 && whenweComplete;
          const voteComplete = feature.id === 3 && pickTogetherComplete;
          const halfwayComplete =
            feature.id === 2 &&
            (
              dashboard?.features?.halfway?.status === "submitted" ||
              dashboard?.features?.halfway?.status === "confirmed"
            );
          const halfwayRecommended =
            feature.id === 2 && Boolean(recommendedPlace);

          const halfwayConfirmed =
            feature.id === 2 && Boolean(confirmedPlace);
          const featureConfirmed = meetingSession
            ? confirmed && Boolean(finalConfirmation)
            : demoConfirmed;

          return (
            <button
              type="button"
              className="dashboard-card"
              onClick={() => setTab(feature.id)}
              key={feature.id}
            >
              <span className={`feature-icon ${feature.color}`}>
                <Icon name={feature.icon} size={25} />
              </span>

              <span
                className={
                  featureConfirmed ||
                    scheduleComplete ||
                    voteComplete ||
                    halfwayComplete ||
                    halfwayRecommended ||
                    halfwayConfirmed
                    ? "status"
                    : "status pending"
                }
              >
                {featureConfirmed
                  ? "확정 완료"
                  : scheduleComplete
                    ? "제출 완료"
                    : voteComplete
                      ? "투표 완료"
                      : halfwayRecommended
                        ? "추천 완료"
                        : halfwayComplete
                          ? "등록 완료"
                          : "진행 중"}
              </span>

              <h3>{feature.name}</h3>
              <p>{feature.label}</p>
              <strong>{cardText[feature.id]}</strong>
              <span className="feature-link">
                확인하고 참여하기 <Icon name="arrow" size={15} />
              </span>
            </button>
          );

        })}
      </div>

      <div className="finalize-panel">
        <div>
          <h3>
            {confirmed
              ? "우리의 약속이 확정되었어요!"
              : "모두의 선택이 모였나요?"}
          </h3>

          <p>
            {confirmed
              ? "함께 정한 약속을 확인해 보세요."
              : meetingSession && !dashboard
                ? "모임 정보를 불러오는 중이에요."
                : meetingSession && !dashboard?.all_features_submitted
                  ? "모든 참여자가 선택을 완료하면 약속을 확정할 수 있어요."
                  : meetingSession && !dashboard?.is_host
                    ? "방장이 최종 약속을 확정할 때까지 기다려 주세요."
                    : "선택한 항목을 확인하고 약속을 확정해요."}
          </p>
        </div>

        <Button
          className="button primary"
          disabled={!canConfirm}
          onClick={() => {
            if (!meetingSession) {
              setConfirmed(true);
              notify("선택한 항목으로 우리의 약속이 확정되었어요!");
              return;
            }

            setConfirmationOpen(true);
          }}
        >
          {confirmed
            ? "약속 확정 완료"
            : "최종 약속 확정하기"}

          <Icon name="check" size={17} />

        </Button>
      </div>


      {confirmationOpen && canConfirm && meetingSession && (
        <ConfirmationModal
          enabledFeatures={enabledFeatures}
          meetingSession={meetingSession}
          dashboard={dashboard}
          onClose={() => setConfirmationOpen(false)}
          onConfirmed={(result) => {
            setSavedConfirmation(result);
            setConfirmationOpen(false);

            notify("우리의 약속이 확정되었어요!");
          }}
        />
      )}


    </>
  );
}
