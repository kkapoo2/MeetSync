import Card from "../components/common/Card.jsx";
import Button from "../components/common/Button.jsx";
import Icon from "../components/common/Icon.jsx";
import Avatars from "../components/common/Avatars.jsx";
import MiniHeatmap from "../components/common/MiniHeatmap.jsx";
import { people } from "../data/mockData.js";
import { useMeeting } from "../state/MeetingContext.jsx";
import ScheduleCalendar from "../components/meeting/ScheduleCalendar.jsx";
import {
  formatShortDate,
  getRecommendedSlot,
  getScheduleSlotId,
  getDayLabel,
} from "../utils/schedule.js";
export default function WhenWePage() {
  const {
    submitted,
    submitSchedule,
    editSchedule,
    editingSchedule,
    notify,
    selectedSlots,
    setSelectedSlots,
    availabilityCounts,
    activeScheduleDate,
    setActiveScheduleDate,
    scheduleDates,
  } = useMeeting();
  const recommendation = getRecommendedSlot(availabilityCounts, scheduleDates);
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
        <Card className="panel calendar-panel" style={{ "--heatmap-days": scheduleDates.length }}>
          <ScheduleCalendar selectedDate={activeScheduleDate} onSelect={setActiveScheduleDate} />
          <div className="schedule-week-heading">
            <h3>선택한 7일 시간표</h3>
            <span>
              {formatShortDate(scheduleDates[0])} – {formatShortDate(scheduleDates.at(-1))}
            </span>
          </div>
          <div className="calendar-dates">
            {scheduleDates.map((date) => (
              <span className={date === activeScheduleDate ? "selected-date" : ""} key={date}>
                {Number(date.slice(-2))} {getDayLabel(date)}
              </span>
            ))}
          </div>
          <MiniHeatmap
            interactive={editingSchedule}
            showCounts
            showSelection={editingSchedule}
            counts={availabilityCounts}
            dates={scheduleDates}
            selectedSlots={selectedSlots}
            onSelectionChange={setSelectedSlots}
            getSlotId={(row, column) => getScheduleSlotId(row, scheduleDates[column])}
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
          <p className="schedule-status" aria-live="polite">
            {editingSchedule
              ? "가능한 시간을 선택해 주세요. 선택한 시간은 제출 후 합계에 반영돼요."
              : "일정이 제출되었어요. 내 선택 표시 없이 전체 참석 인원만 보여드려요."}
          </p>
          <Button
            className="button primary"
            onClick={() => {
              if (!editingSchedule) {
                editSchedule();
                return;
              }
              submitSchedule();
              notify("참석 가능한 시간을 합계에 반영했어요.");
            }}
          >
            {!editingSchedule
              ? "일정 수정하기"
              : submitted
                ? "일정 다시 제출하기"
                : "내 일정 제출하기"}
            <Icon name="check" size={16} />
          </Button>
        </Card>
        <aside>
          <div className="recommendation">
            <span className="section-kicker">
              <Icon name="spark" size={15} /> BEST TIME FOR EVERYONE
            </span>
            <h3>
              {recommendation?.count === people.length
                ? "모두가 함께할 수 있는 시간"
                : "가장 많은 친구들이 가능한 시간"}
            </h3>
            <strong>{recommendation ? recommendation.label : "아직 모인 일정이 없어요"}</strong>
            <p>
              {recommendation
                ? `${formatShortDate(recommendation.date)} · ${people.length}명 중 ${recommendation.count}명 참석 가능`
                : "선택한 기간의 일정을 제출하면 추천 시간을 확인할 수 있어요."}
            </p>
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
