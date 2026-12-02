import { useState } from "react";
import Icon from "../common/Icon.jsx";
import { getDateRange } from "../../utils/schedule.js";

export default function ScheduleCalendar({ selectedDate, onSelect }) {
  const [visibleMonth, setVisibleMonth] = useState(() => selectedDate.slice(0, 7));
  const [year, month] = visibleMonth.split("-").map(Number);
  const firstDay = new Date(Date.UTC(year, month - 1, 1));
  const offset = (firstDay.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const rangeDates = getDateRange(selectedDate);
  const cellCount = Math.ceil((offset + days) / 7) * 7;

  function moveMonth(direction) {
    const date = new Date(Date.UTC(year, month - 1 + direction, 1));
    setVisibleMonth(date.toISOString().slice(0, 7));
  }

  return (
    <div className="schedule-calendar">
      <div className="panel-heading">
        <h3 aria-live="polite">
          {year}년 {month}월
        </h3>
        <div className="calendar-month-controls">
          <button type="button" onClick={() => moveMonth(-1)} aria-label="이전 달">
            <Icon name="chevron" size={16} className="previous-month-icon" />
          </button>
          <button type="button" onClick={() => moveMonth(1)} aria-label="다음 달">
            <Icon name="chevron" size={16} />
          </button>
        </div>
      </div>
      <div
        className="month-calendar-grid"
        role="group"
        aria-label={`${year}년 ${month}월 날짜 선택`}
      >
        {["월", "화", "수", "목", "금", "토", "일"].map((day) => (
          <span className="calendar-weekday" key={day}>
            {day}
          </span>
        ))}
        {Array.from({ length: cellCount }, (_, index) => {
          const day = index - offset + 1;
          if (day < 1 || day > days) return <span key={index} />;
          const date = `${visibleMonth}-${String(day).padStart(2, "0")}`;
          return (
            <button
              type="button"
              key={date}
              className={`calendar-day ${rangeDates.includes(date) ? "in-selected-range" : ""} ${date === selectedDate ? "is-selected" : ""}`}
              aria-label={`${month}월 ${day}일부터 7일 선택`}
              aria-pressed={date === selectedDate}
              onClick={() => onSelect(date)}
            >
              {day}
            </button>
          );
        })}
      </div>
      <p className="calendar-help">시작 날짜를 선택하면 그날부터 7일간의 시간표를 볼 수 있어요.</p>
    </div>
  );
}
