import { useEffect, useState } from "react";
import Button from "../components/common/Button.jsx";
import Icon from "../components/common/Icon.jsx";
import Avatars from "../components/common/Avatars.jsx";
import { people } from "../data/mockData.js";
import { useMeeting } from "../state/MeetingContext.jsx";
import DashboardPage from "./DashboardPage.jsx";
import WhenWePage from "./WhenWePage.jsx";
import HalfwayPage from "./HalfwayPage.jsx";
import PickTogetherPage from "./PickTogetherPage.jsx";
import { meetingRequest } from "../utils/meetingApi.js";
import ConfirmedNotice from "../components/common/ConfirmedNotice.jsx";

export default function WorkspacePage() {
  const {
    meetingSession,
    setMeetingSession,
    setView,
    setCode,
    group,
    tab,
    setTab,
    copy,
    enabledFeatures,
    notify,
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
    let refreshTimer;

    async function refreshDashboard() {
      try {
        const data = await meetingRequest(`/meetings/${meetingId}/dashboard`, {
          token,
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setDashboard(data);
          setError("");
        }
      } catch (error) {
        if (controller.signal.aborted) return;

        if ([401, 403, 404].includes(error.status)) {
          controller.abort();

          const url = new URL(window.location.href);
          url.searchParams.delete("invite");

          window.history.replaceState(
            window.history.state,
            "",
            url
          );

          setMeetingSession(null);
          setCode("");
          setView("landing");

          notify("유효하지 않은 모임이에요. 다시 참여해 주세요.");
          return;
        }

        setError("참가자 정보를 불러오지 못했어요.");
      } finally {
        if (!controller.signal.aborted) {
          refreshTimer = window.setTimeout(refreshDashboard, 5000);
        }
      }
    }

    refreshDashboard();

    return () => {
      window.clearTimeout(refreshTimer);
      controller.abort();
    };
  }, [meetingId, token]);

  const currentDashboard =
    dashboard?.meeting?.id === meetingId
      ? dashboard
      : null;

  const members = (currentDashboard?.members ?? []).map((member, index) => ({
    ...member,
    initials: member.nickname.slice(0, 1),
    color: people[index % people.length].color,
  }));

  const inviteCode =
    currentDashboard?.meeting.invite_code ?? meetingSession?.inviteCode;
  useEffect(() => {
    if (!meetingId || !inviteCode) return;

    const url = new URL(window.location.href);
    if (url.searchParams.get("invite") === inviteCode) return;

    url.searchParams.set("invite", inviteCode);
    window.history.replaceState(window.history.state, "", url);
  }, [meetingId, inviteCode]);

  const activeTab =
    tab === 0 || enabledFeatures.some((feature) => feature.id === tab) ? tab : 0;
  const isWorkspaceLoading =
    Boolean(meetingSession) && !currentDashboard;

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
                    <span
                      key={member.id}
                      title={member.nickname}
                      style={{ background: member.color }}
                    >
                      {member.initials}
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

      {isWorkspaceLoading ? (
        <div
          className="workspace-loading"
          role={error ? "alert" : "status"}
        >
          <div className="workspace-loading-icon">
            <Icon name="calendar" size={28} />
          </div>

          <h3>
            {error
              ? "모임 정보를 불러오지 못했어요."
              : "우리의 모임을 준비하고 있어요."}
          </h3>

          <p>
            {error
              ? "잠시 후 자동으로 다시 연결할게요."
              : "잠시만 기다려 주세요!"}
          </p>
        </div>
      ) : (
        <>
          {currentDashboard?.is_confirmed === true &&
            activeTab !== 0 && (
              <ConfirmedNotice />
            )}

          {activeTab === 0 && (
            <DashboardPage
              dashboard={currentDashboard}
            />
          )}

          {activeTab === 1 && (
            <WhenWePage
              readOnly={
                currentDashboard?.is_confirmed === true
              }
            />
          )}

          {activeTab === 2 && (
            <HalfwayPage
              members={members}
              readOnly={
                currentDashboard?.is_confirmed === true
              }
              confirmation={
                currentDashboard?.confirmation ?? null
              }
            />
          )}

          {activeTab === 3 && (
            <PickTogetherPage
              readOnly={
                currentDashboard?.is_confirmed === true
              }
            />
          )}
        </>
      )}
    </main>
  );
}