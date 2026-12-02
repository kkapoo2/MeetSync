import Button from "../components/common/Button.jsx";
import Icon from "../components/common/Icon.jsx";
import Avatars from "../components/common/Avatars.jsx";
import { useMeeting } from "../state/MeetingContext.jsx";
import DashboardPage from "./DashboardPage.jsx";
import WhenWePage from "./WhenWePage.jsx";
import HalfwayPage from "./HalfwayPage.jsx";
import PickTogetherPage from "./PickTogetherPage.jsx";
export default function WorkspacePage() {
  const { setView, group, tab, setTab, copy, enabledFeatures } = useMeeting();
  // Feature IDs stay stable even when preceding tabs are not enabled.
  const activeTab = tab === 0 || enabledFeatures.some((feature) => feature.id === tab) ? tab : 0;
  return (
    <main className="workspace section-shell">
      <button className="back-link" onClick={() => setView("landing")}>
        ← 메인으로 돌아가기
      </button>
      <div className="workspace-title">
        <div>
          <span className="section-kicker">OUR LITTLE GET-TOGETHER</span>
          <h1>{group}</h1>
          <p>좋은 사람들과 함께, 좋은 시간을 만들어봐요.</p>
        </div>
        <Button className="button secondary" onClick={copy}>
          <Icon name="link" size={17} /> 친구 초대하기
        </Button>
      </div>
      <div className="group-info">
        <div>
          <Avatars />
          <span>
            <b>5명</b>이 함께하고 있어요
          </span>
        </div>
        <span>
          모임 코드 <b>MEET24</b>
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
