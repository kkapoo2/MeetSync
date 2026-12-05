import { useEffect, useState } from "react";
import Avatars from "../components/common/Avatars.jsx";
import Button from "../components/common/Button.jsx";
import Card from "../components/common/Card.jsx";
import Icon from "../components/common/Icon.jsx";
import MiniHeatmap from "../components/common/MiniHeatmap.jsx";
import ScheduleCalendar from "../components/meeting/ScheduleCalendar.jsx";
import { people } from "../data/mockData.js";
import { useMeeting } from "../state/MeetingContext.jsx";
import { meetingRequest } from "../utils/meetingApi.js";
import {
  formatShortDate,
  getDateRange,
  getDayLabel,
  getRecommendedSlot,
  getScheduleSlotId,
  SCHEDULE_TIMES,
} from "../utils/schedule.js";

export default function WhenWePage({ readOnly = false }) {
  const { meetingSession } = useMeeting();

  return meetingSession ? (
    <ConnectedWhenWePage
      key={meetingSession.id}
      session={meetingSession}
      readOnly={readOnly}
    />
  ) : (
    <DemoWhenWePage />
  );
}

function ScheduleWeekHeading({ dates, selectedDate }) {
  return (
    <>
      <div className="schedule-week-heading">
        <h3>선택한 7일 시간표</h3>
        <span>
          {formatShortDate(dates[0])} – {formatShortDate(dates.at(-1))}
        </span>
      </div>

      <div className="calendar-dates" style={{ "--heatmap-days": dates.length }}>
        {dates.map((date) => (
          <span
            key={date}
            className={date === selectedDate ? "selected-date" : ""}
          >
            {Number(date.slice(-2))} {getDayLabel(date)}
          </span>
        ))}
      </div>
    </>
  );
}

function DemoWhenWePage() {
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
        <Card
          className="panel calendar-panel"
          style={{ "--heatmap-days": scheduleDates.length }}
        >
          <ScheduleCalendar
            selectedDate={activeScheduleDate}
            onSelect={setActiveScheduleDate}
          />

          <ScheduleWeekHeading
            dates={scheduleDates}
            selectedDate={activeScheduleDate}
          />


          <div
            className={
              editingSchedule ? "" : "schedule-selection-preview"
            }
          >
            <MiniHeatmap
              interactive={editingSchedule}
              showCounts
              showSelection={true}
              previewSelection={!editingSchedule}
              counts={availabilityCounts}
              dates={scheduleDates}
              selectedSlots={selectedSlots}
              onSelectionChange={setSelectedSlots}
              getSlotId={(row, column) =>
                getScheduleSlotId(row, scheduleDates[column])
              }
            />
          </div>

          {!editingSchedule && selectedSlots.length > 0 && (
            <div className="schedule-my-selection">
              <span className="schedule-selection-mark">
                <Icon name="check" size={11} />
              </span>

              <span>내가 선택한 시간</span>

              <span className="schedule-selection-count">
                {selectedSlots.length}개 시간대
              </span>
            </div>
          )}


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
              : "일정이 제출되었어요. 보라색 테두리로 내가 선택한 시간을 확인할 수 있어요."}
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
            <strong>
              {recommendation ? recommendation.label : "아직 모인 일정이 없어요"}
            </strong>
            <p>
              {recommendation
                ? `${formatShortDate(recommendation.date)} · ${people.length}명 중 ${recommendation.count}명 참석 가능`
                : "선택한 기간의 일정을 제출하면 추천 시간을 확인할 수 있어요."}
            </p>
            <Avatars />
          </div>

          <div className="panel participant-list">
            <h3>친구들의 일정 제출 현황</h3>
            {people.map((person, index) => (
              <div key={person.name}>
                <span
                  className="person-avatar"
                  style={{ background: person.color }}
                >
                  {person.initials}
                </span>
                <span>{person.name}</span>
                <span className={`status ${index === 4 && !submitted ? "pending" : ""}`}>
                  {index === 4 && !submitted ? "입력 대기" : "제출 완료"}
                </span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </>
  );
}

const avatarColors = ["#e9ddfa", "#fbe4cf", "#dcece6", "#f6dee8", "#dfe6fc"];

function avatarColor(memberId) {
  return avatarColors[Number(memberId) % avatarColors.length];
}

function toSlotId(slot) {
  return `${slot.slice(0, 10)}@${Number(slot.slice(11, 13))}`;
}

function ConnectedWhenWePage({ session, readOnly = false }) {
  const [startDate, setStartDate] = useState(
    () =>
      session.startDate ??
      new Intl.DateTimeFormat("sv-SE", {
        timeZone: "Asia/Seoul",
      }).format(new Date()),
  );
  const [schedule, setSchedule] = useState(null);
  const [selected, setSelected] = useState([]);
  const [editing, setEditing] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  const path = `/meetings/${session.id}/availability`;
  const dates = getDateRange(startDate);

  useEffect(() => {
    const controller = new AbortController();
    const options = { token: session.token, signal: controller.signal };
    const query = `?start_date=${encodeURIComponent(startDate)}`;

    Promise.all([
      meetingRequest(path + query, options),
      meetingRequest(path + "/result" + query, options),
    ])
      .then(([data, result]) => {
        if (controller.signal.aborted) return;

        setSchedule({ data, recommendation: result.recommendation });
        setSelected(data.slot_starts.map(toSlotId));
        setEditing(data.slot_starts.length === 0);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(cause.message);
      });

    return () => controller.abort();
  }, [path, revision, session.token, startDate]);

  function changeDate(date) {
    if (saving || date === startDate) return;

    setSchedule(null);
    setSelected([]);
    setError("");
    setStartDate(date);
  }

  async function submit() {
    if (readOnly) return;
    if (!schedule || saving) return;

    if (!editing) {
      setEditing(true);
      return;
    }

    if (selected.length === 0) {
      setError("가능한 시간을 한 칸 이상 선택해 주세요.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await meetingRequest(path, {
        token: session.token,
        body: {
          start_date: startDate,
          slot_starts: selected.map((slot) => {
            const [date, hour] = slot.split("@");
            return `${date}T${hour.padStart(2, "0")}:00:00+09:00`;
          }),
        },
      });

      setSchedule(null);
      setRevision((value) => value + 1);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setSaving(false);
    }
  }

  const participants = schedule?.data.participants ?? [];
  const countsBySlot = new Map(
    (schedule?.data.slots ?? []).map((slot) => [
      toSlotId(slot.slot_start),
      slot.count,
    ]),
  );
  const counts = SCHEDULE_TIMES.flatMap((hour) =>
    dates.map((date) => countsBySlot.get(`${date}@${hour}`) ?? 0),
  );
  const recommendation = schedule?.recommendation;
  const availableMemberIds = new Set(recommendation?.member_ids ?? []);
  const availableMembers = participants.filter((member) =>
    availableMemberIds.has(member.id),
  );

  return (
    <>
      <div className="tool-heading">
        <span className="feature-icon purple">
          <Icon name="calendar" size={25} />
        </span>
        <h2>우리, 언제 만날까요?</h2>
      </div>

      <div className="tool-grid">
        <Card
          className="panel calendar-panel"
          style={{ "--heatmap-days": dates.length }}
        >
          <ScheduleCalendar selectedDate={startDate} onSelect={changeDate} />

          <ScheduleWeekHeading dates={dates} selectedDate={startDate} />


          <div className={editing ? "" : "schedule-selection-preview"}>
            <MiniHeatmap
              interactive={Boolean(schedule) && editing && !saving && !readOnly}
              showCounts
              showSelection={true}
              previewSelection={!editing}
              counts={counts}
              dates={dates}
              selectedSlots={selected}
              onSelectionChange={(updater) => {
                setSelected(updater);
                setError("");
              }}
              getSlotId={(row, column) =>
                getScheduleSlotId(row, dates[column])
              }
              totalCount={participants.length}
            />
          </div>

          {schedule && !editing && selected.length > 0 && (
            <div className="schedule-my-selection">
              <span className="schedule-selection-mark">
                <Icon name="check" size={11} />
              </span>

              <span>내가 선택한 시간</span>

              <span className="schedule-selection-count">
                {selected.length}개 시간대
              </span>
            </div>
          )}


          {error && (
            <p className="schedule-error" role="alert">
              {error}
            </p>
          )}

          <Button
            className="button primary"
            disabled={readOnly || !schedule || saving}
            onClick={submit}
          >
            {saving
              ? "저장 중…"
              : !schedule
                ? "일정 불러오기 대기 중"
                : editing
                  ? "내 일정 제출하기"
                  : "일정 수정하기"}
          </Button>
        </Card>

        <aside>
          <div className="recommendation">
            <span className="section-kicker">
              <Icon name="spark" size={15} /> BEST TIME FOR EVERYONE
            </span>
            <h3>가장 많은 친구들이 가능한 시간</h3>

            {recommendation ? (
              <strong>
                {formatShortDate(recommendation.slot_start.slice(0, 10))}{" "}
                {recommendation.slot_start.slice(11, 16)} ·{" "}
                {recommendation.count}명
              </strong>
            ) : (
              <strong>
                {schedule ? "아직 모인 일정이 없어요" : "일정을 불러오는 중이에요"}
              </strong>
            )}

            {availableMembers.length > 0 && (
              <div
                className="avatars"
                role="group"
                aria-label="추천 시간 참석 가능 인원"
              >
                {availableMembers.slice(0, 4).map((member) => (
                  <span
                    key={member.id}
                    title={member.nickname}
                    style={{ backgroundColor: avatarColor(member.id) }}
                  >
                    {member.nickname.slice(0, 1)}
                  </span>
                ))}
                {availableMembers.length > 4 && (
                  <span className="avatar-more">
                    +{availableMembers.length - 4}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="panel participant-list">
            <h3>친구들의 일정 제출 현황</h3>
            {participants.map((member) => (
              <div key={member.id}>
                <span
                  className="person-avatar"
                  style={{ backgroundColor: avatarColor(member.id) }}
                >
                  {member.nickname.slice(0, 1)}
                </span>
                <span>{member.nickname}</span>
                <span className={`status ${member.submitted ? "" : "pending"}`}>
                  {member.submitted ? "제출 완료" : "입력 대기"}
                </span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </>
  );
}