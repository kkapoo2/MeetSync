import Card from "../components/common/Card.jsx";
import Button from "../components/common/Button.jsx";
import Icon from "../components/common/Icon.jsx";
import Avatars from "../components/common/Avatars.jsx";
import MiniHeatmap from "../components/common/MiniHeatmap.jsx";
import { people } from "../data/mockData.js";
import { useMeeting } from "../state/MeetingContext.jsx";
export default function WhenWePage() {
  const { submitted, setSubmitted, notify, selectedSlots, setSelectedSlots } = useMeeting();
  return (
    <>
      <div className="tool-heading">
        <span className="feature-icon purple">
          <Icon name="calendar" size={25} />
        </span>
        <div>
          <h2>우리, 언제 만날까요?</h2>
          <p>가능한 시간대를 눌러 선택해 주세요. 색이 진할수록 많은 친구들이 가능해요.</p>
        </div>
      </div>
      <div className="tool-grid">
        <Card className="panel calendar-panel">
          <div className="panel-heading">
            <h3>2026년 6월</h3>
            <span>6월 15일 – 6월 19일</span>
          </div>
          <div className="calendar-dates">
            {["15 월", "16 화", "17 수", "18 목", "19 금"].map((d, i) => (
              <span className={i === 3 ? "selected-date" : ""} key={d}>
                {d}
              </span>
            ))}
          </div>
          <MiniHeatmap
            interactive
            selectedSlots={selectedSlots}
            onSelectionChange={setSelectedSlots}
          />
          <div className="heat-legend">
            <span>가능한 인원</span>
            <i className="heat-1" />
            <i className="heat-2" />
            <i className="heat-3" />
            <i className="heat-4" />
            <i className="heat-5" />
            <span>5명</span>
          </div>
          <Button
            className="button primary"
            onClick={() => {
              setSubmitted(true);
              notify("참석 가능한 시간을 제출했어요.");
            }}
          >
            {submitted ? "일정 다시 제출하기" : "내 일정 제출하기"}
            <Icon name="check" size={16} />
          </Button>
        </Card>
        <aside>
          <div className="recommendation">
            <span className="section-kicker">
              <Icon name="spark" size={15} /> BEST TIME FOR EVERYONE
            </span>
            <h3>모두가 함께할 수 있는 시간</h3>
            <strong>목요일 14:00 – 16:00</strong>
            <p>6월 18일 · 5명 중 5명 참석 가능</p>
            <Avatars />
          </div>
          <div className="panel participant-list">
            <h3>친구들의 일정 제출 현황</h3>
            {people.map((p, i) => (
              <div key={p.name}>
                <span className="person-avatar" style={{ background: p.color }}>
                  {p.initials}
                </span>
                <span>{p.name}</span>
                <span className={`status ${i === 4 && !submitted ? "pending" : ""}`}>
                  {i === 4 && !submitted ? "입력 대기" : "제출 완료"}
                </span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </>
  );
}
