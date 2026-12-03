import { useEffect, useState } from "react";
import Button from "../components/common/Button.jsx";
import Icon from "../components/common/Icon.jsx";
import Avatars from "../components/common/Avatars.jsx";
import { useMeeting } from "../state/MeetingContext.jsx";
import { meetingRequest } from "../utils/meetingApi.js";
import DashboardPage from "./DashboardPage.jsx";
import WhenWePage from "./WhenWePage.jsx";
import HalfwayPage from "./HalfwayPage.jsx";
import PickTogetherPage from "./PickTogetherPage.jsx";

const avatarColors = ["#e9ddfa", "#fbe4cf", "#dcece6", "#f6dee8", "#dfe6fc"];

function avatarColor(memberId) {
  return avatarColors[Number(memberId) % avatarColors.length];
}

export default function WorkspacePage() {
  const {
    meetingSession,
    setView,
    group,
    tab,
    setTab,
    copy,
    enabledFeatures,
  } = useMeeting();

  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState("");
  const meetingId = meetingSession?.id;
  const token = meetingSession?.token;

  useEffect(() => {
    setDashboard(null);
    setError("");
    if (!meetingId || !token) return;

    const controller = new AbortController();

    meetingRequest(`/meetings/${meetingId}/dashboard`, {
      token,
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted) setDashboard(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError("참가자 정보를 불러오지 못했어요.");
        }
      });

    return () => controller.abort();
  }, [meetingId, token]);

  const currentDashboard =
    dashboard?.meeting.id === meetingId ? dashboard : null;
  const members = currentDashboard?.members ?? [];
  const inviteCode =
    currentDashboard?.meeting.invite_code ?? meetingSession?.inviteCode;
  const activeTab =
    tab === 0 || enabledFeatures.some((feature) => feature.id === tab)
      ? tab
      : 0;

  return (
    <main className="workspace section-shell">
      <button className="back-link" onClick={() => setView("landing")}>
        ← 메인으로 돌아가기
      </button>

      <div className="workspace-title">
        <div>
          <span className="section-kicker">OUR LITTLE GET-TOGETHER</span>
          <h1>{currentDashboard?.meeting.title ?? group}</h1>
          <p>좋은 사람들과 함께, 좋은 시간을 만들어봐요.</p>
        </div>
        <Button className="button secondary" onClick={copy}>
          <Icon name="link" size={17} /> 친구 초대하기
        </Button>
      </div>

      <div className="group-info">
        <div>
          {meetingSession ? (
            currentDashboard ? (
              <>
                <div className="avatars" role="group" aria-label="모임 참가자">
                  {members.slice(0, 4).map((member) => (
                    <span key={member.id} title={member.nickname} style={{ backgroundColor: avatarColor(member.id) }}>
                      {member.nickname.slice(0, 1)}
                    </span>
                  ))}
                  {members.length > 4 && (
                    <span className="avatar-more">+{members.length - 4}</span>
                  )}
                </div>
                <span>
                  <b>{currentDashboard.member_count}명</b>이 함께하고 있어요
                </span>
              </>
            ) : (
              <span role="status">
                {error || "참가자 정보를 불러오는 중이에요."}
              </span>
            )
          ) : (
            <>
              <Avatars />
              <span><b>5명</b>이 함께하고 있어요</span>
            </>
          )}
        </div>
        <span>
          모임 코드 <b>{meetingSession ? inviteCode ?? "—" : "MEET24"}</b>
        </span>
      </div>

      <div className="workspace-tabs">
        {[{ id: 0, name: "모임 대시보드" }, ...enabledFeatures].map((feature) => (
          <button
            className={activeTab === feature.id ? "active" : ""}
            onClick={() => setTab(feature.id)}
            key={feature.id}
          >
            {feature.icon && <Icon name={feature.icon} size={17} />}
            {feature.name}
          </button>
        ))}
      </div>

      {activeTab === 0 && <DashboardPage />}
      {activeTab === 1 && <WhenWePage />}
      {activeTab === 2 && <HalfwayPage />}
      {activeTab === 3 && <PickTogetherPage />}
    </main>
  );
}