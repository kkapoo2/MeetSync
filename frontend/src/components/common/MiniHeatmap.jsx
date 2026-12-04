import { useState } from "react";
import Icon from "./Icon.jsx";
import { scheduleCounts } from "../../data/mockData.js";
import { getDayLabel } from "../../utils/schedule.js";
export default function MiniHeatmap({
  interactive = false,
  selectedSlots,
  onSelectionChange,
  counts = scheduleCounts,
  showSelection = true,
  previewSelection = false,
  dates,
  showCounts = false,
  getSlotId,
  totalCount = 5,
}) {
  const [localSlots, setLocalSlots] = useState([8, 13]);
  const selected = selectedSlots ?? localSlots;
  const setSelected = onSelectionChange ?? setLocalSlots;
  const values = counts;
  const dayLabels = dates ? dates.map(getDayLabel) : ["월", "화", "수", "목", "금"];
  const columnCount = dates?.length ?? 5;
  const slotId = (row, column) => (getSlotId ? getSlotId(row, column) : row * columnCount + column);
  return (
    <div className="heatmap" style={{ "--heatmap-days": columnCount }}>
      <div className="heatmap-head">
        <span />
        {dayLabels.slice(0, columnCount).map((day, index) => (
          <span className={index === 3 ? "active-day" : undefined} key={day}>
            {day}
          </span>
        ))}
      </div>
      {[12, 14, 16, 18].map((time, row) => (
        <div className="heatmap-row" key={time}>
          <span className="time-label">{time}:00</span>
          {values.slice(row * columnCount, (row + 1) * columnCount).map((v, col) => (
            <button

              aria-label={`${dates ? `${dates[col]} ` : ""}${dayLabels[col]}요일 ${time}시 ${v}명 가능${showSelection && selected.includes(slotId(row, col))
                  ? ", 내가 선택한 시간"
                  : ""
                }`}

              key={col}
              type="button"
              aria-pressed={interactive ? selected.includes(slotId(row, col)) : undefined}
              tabIndex={interactive ? 0 : -1}

              className={`heat-cell heat-${v} ${showSelection && selected.includes(slotId(row, col))
                ? previewSelection && !interactive
                  ? "preview-selected"
                  : interactive || showCounts
                    ? "draft-selected"
                    : "chosen"
                : ""
                }`}

              onClick={() =>
                interactive &&
                setSelected((s) =>
                  s.includes(slotId(row, col))
                    ? s.filter((n) => n !== slotId(row, col))
                    : [...s, slotId(row, col)],
                )
              }
            >
              {interactive || showCounts ? (
                `${v}/${totalCount}`
              ) : v === 5 ? (
                <Icon name="check" size={13} />
              ) : (
                ""
              )}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
