import Button from "../components/common/Button.jsx";
import Icon from "../components/common/Icon.jsx";
import Avatars from "../components/common/Avatars.jsx";
import { features } from "../data/mockData.js";
import { useMeeting } from "../state/MeetingContext.jsx";
import DashboardPage from "./DashboardPage.jsx";
import WhenWePage from "./WhenWePage.jsx";
import HalfwayPage from "./HalfwayPage.jsx";
import PickTogetherPage from "./PickTogetherPage.jsx";
export default function WorkspacePage() {
  const { setView, group, tab, setTab, copy } = useMeeting();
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
        {["모임 대시보드", "WhenWe", "Halfway", "PickTogether"].map((name, i) => (
          <button className={tab === i ? "active" : ""} onClick={() => setTab(i)} key={name}>
            {i > 0 && <Icon name={features[i - 1].icon} size={17} />}
            {name}
          </button>
        ))}
      </div>
      {tab === 0 && <DashboardPage />}
      {tab === 1 && <WhenWePage />}
      {tab === 2 && <HalfwayPage />}
      {tab === 3 && <PickTogetherPage />}
    </main>
  );
}
