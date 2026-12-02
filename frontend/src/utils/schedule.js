import { scheduleCounts } from "../data/mockData.js";

export const SCHEDULE_TIMES = [12, 14, 16, 18];
export const WEEKDAY_LABELS = ["월", "화", "수", "목", "금", "토", "일"];
export const SAMPLE_WEEK = "2026-06-15";
const sampleOwnSlots = [8, 13];

export function getScheduleSlotId(row, date) {
  return `${date}@${SCHEDULE_TIMES[row]}`;
}

export function addDays(dateKey, days) {
  const date = new Date(`${dateKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function getDateRange(startDate) {
  return Array.from({ length: 7 }, (_, index) => addDays(startDate, index));
}

export function getDayLabel(date) {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return WEEKDAY_LABELS[(day + 6) % 7];
}

export function getDraftSlots(dates, responses) {
  return SCHEDULE_TIMES.flatMap((hour, row) =>
    dates
      .filter((date) => responses[date]?.draft.includes(hour))
      .map((date) => getScheduleSlotId(row, date)),
  );
}

export function submitDateRange(dates, responses) {
  const next = { ...responses };
  dates.forEach((date) => {
    const draft = responses[date]?.draft ?? [];
    next[date] = { draft: [...draft], saved: [...draft] };
  });
  return next;
}

export function formatShortDate(dateKey) {
  const [, month, day] = dateKey.split("-").map(Number);
  return `${month}월 ${day}일`;
}

export function getScheduleCounts(dates, responses = {}) {
  // The original fixture includes the sample user's two slots. Remove that
  // contribution before adding the user's latest submission, exactly once.
  return SCHEDULE_TIMES.flatMap((hour, row) =>
    dates.map((date) => {
      const sampleColumn = Math.round(
        (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${SAMPLE_WEEK}T00:00:00Z`)) / 86400000,
      );
      const sampleIndex = row * 5 + sampleColumn;
      const others =
        sampleColumn >= 0 && sampleColumn < 5
          ? scheduleCounts[sampleIndex] - (sampleOwnSlots.includes(sampleIndex) ? 1 : 0)
          : 0;
      return others + (responses[date]?.saved?.includes(hour) ? 1 : 0);
    }),
  );
}

export function getRecommendedSlot(counts, dates) {
  const max = Math.max(...counts);
  if (!max) return null;
  // Keep the existing Thursday 14:00 suggestion when equally attended.
  const preferred = dates.length + dates.findIndex((date) => getDayLabel(date) === "목");
  const index = counts[preferred] === max ? preferred : counts.indexOf(max);
  const column = index % dates.length;
  const hour = SCHEDULE_TIMES[Math.floor(index / dates.length)];
  return {
    date: dates[column],
    weekday: getDayLabel(dates[column]),
    hour,
    count: max,
    label: `${getDayLabel(dates[column])}요일 ${hour}:00 – ${hour + 2}:00`,
  };
}
