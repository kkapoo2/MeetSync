import Button from "../components/common/Button.jsx";
import Icon from "../components/common/Icon.jsx";
import { useMeeting } from "../state/MeetingContext.jsx";

function formatWhenWeSlot(slot) {
  if (!slot) return "";

  const start = new Date(slot);
  if (Number.isNaN(start.getTime())) return "";

  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);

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
    confirmed,
    setConfirmed,
    place,
    notify,
    enabledFeatures,
  } = useMeeting();

  const whenweStatus = dashboard?.features?.whenwe?.status;
  const whenweComplete = meetingSession
    ? whenweStatus === "submitted" || whenweStatus === "confirmed"
    : submitted;

  const recommendedTime = whenweComplete
    ? formatWhenWeSlot(dashboard?.recommended_start_at)
    : "";

  const whenweText = meetingSession
    ? recommendedTime || "언제 만날까요?"
    : "목요일 14:00 ~ 16:00";

  const cardText = {
    1: whenweText,
    2: place,
    3: votes.length ? votes.join(", ") : "함께 취향을 골라주세요",
  };

  const confirmedSummary = enabledFeatures
    .map((feature) => {
      if (feature.id === 1) {
        return meetingSession ? recommendedTime : "6월 18일 목요일 오후 2시";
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
              <span className={scheduleComplete ? "status" : "status pending"}>
                {scheduleComplete
                  ? "제출 완료"
                  : feature.id === 3 && votes.length
                    ? "투표 완료"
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
          <h3>모두의 선택이 모였나요?</h3>
          <p>
            {enabledFeatures.length === 3
              ? "시간과 장소, 취향을 확인하고 약속을 확정해요."
              : "선택한 항목을 확인하고 약속을 확정해요."}
          </p>
        </div>
        <Button
          className="button primary"
          onClick={() => {
            setConfirmed(true);
            notify("선택한 항목으로 우리의 약속이 확정되었어요!");
          }}
          disabled={confirmed}
        >
          {confirmed ? "약속 확정 완료" : "최종 약속 확정하기"}
          <Icon name="check" size={17} />
        </Button>
      </div>
    </>
  );
}