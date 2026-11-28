import { useState } from "react";
import Icon from "./Icon.jsx";
import { scheduleCounts } from "../../data/mockData.js";
export default function MiniHeatmap({ interactive = false, selectedSlots, onSelectionChange }) {
  const [localSlots, setLocalSlots] = useState([8, 13]);
  const selected = selectedSlots ?? localSlots;
  const setSelected = onSelectionChange ?? setLocalSlots;
  const values = scheduleCounts;
  return (
    <div className="heatmap">
      <div className="heatmap-head">
        <span />
        <span>월</span>
        <span>화</span>
        <span>수</span>
        <span className="active-day">목</span>
        <span>금</span>
      </div>
      {[12, 14, 16, 18].map((time, row) => (
        <div className="heatmap-row" key={time}>
          <span className="time-label">{time}:00</span>
          {values.slice(row * 5, row * 5 + 5).map((v, col) => (
            <button
              aria-label={`${["월", "화", "수", "목", "금"][col]}요일 ${time}시 ${v}명 가능`}
              key={col}
              type="button"
              aria-pressed={interactive ? selected.includes(row * 5 + col) : undefined}
              tabIndex={interactive ? 0 : -1}
              className={`heat-cell heat-${v} ${selected.includes(row * 5 + col) ? "chosen" : ""}`}
              onClick={() =>
                interactive &&
                setSelected((s) =>
                  s.includes(row * 5 + col)
                    ? s.filter((n) => n !== row * 5 + col)
                    : [...s, row * 5 + col],
                )
              }
            >
              {interactive ? `${v}/5` : v === 5 ? <Icon name="check" size={13} /> : ""}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
