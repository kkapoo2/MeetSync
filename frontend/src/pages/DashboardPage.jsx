import Button from "../components/common/Button.jsx";
import Icon from "../components/common/Icon.jsx";
import { useMeeting } from "../state/MeetingContext.jsx";
export default function DashboardPage() {
  const { setTab, submitted, votes, confirmed, setConfirmed, place, notify, enabledFeatures } =
    useMeeting();
  const confirmedSummary = enabledFeatures
    .map(
      (feature) =>
        ({
          1: "6월 18일 목요일 오후 2시",
          2: place,
          3: votes.length ? votes.join(", ") : "음식과 활동 함께하기",
        })[feature.id],
    )
    .join(" · ");
  return (
    <>
      <div className="dashboard-welcome">
        <div>
          <span className="small-tag">{confirmed ? "약속 확정" : "함께 만드는 약속"}</span>
          <h2>{confirmed ? "우리의 약속이 완성됐어요!" : "다음 만남이 기다려져요."}</h2>
          <p>
            {confirmed
              ? `${confirmedSummary} · 함께 만나요.`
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
        {enabledFeatures.map((f) => (
          <button className="dashboard-card" onClick={() => setTab(f.id)} key={f.id}>
            <span className={`feature-icon ${f.color}`}>
              <Icon name={f.icon} size={25} />
            </span>
            <span className="status pending">
              {f.id === 1 && submitted
                ? "제출 완료"
                : f.id === 3 && votes.length
                  ? "투표 완료"
                  : "진행 중"}
            </span>
            <h3>{f.name}</h3>
            <p>{f.label}</p>
            <strong>
              {
                [
                  "목요일 14:00 ~ 16:00",
                  place,
                  votes.length ? votes.join(", ") : "함께 취향을 골라주세요",
                ][f.id - 1]
              }
            </strong>
            <span className="feature-link">
              확인하고 참여하기 <Icon name="arrow" size={15} />
            </span>
          </button>
        ))}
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
