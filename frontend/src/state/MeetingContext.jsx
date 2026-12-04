import { createContext, useContext, useEffect, useRef, useState } from "react";
import { people, features } from "../data/mockData.js";
import { meetingRequest } from "../utils/meetingApi.js";
import {
  getDateRange,
  getScheduleCounts,
  getDraftSlots,
  getScheduleSlotId,
  submitDateRange,
  SCHEDULE_TIMES,
} from "../utils/schedule.js";
const MeetingContext = createContext(null);
// In-memory UI state only: no API calls, persistence, or cross-user synchronization.
export function MeetingProvider({ children }) {
  const [meetingSession, setMeetingSession] = useState(null);

  const [view, setView] = useState(() =>
    new URLSearchParams(window.location.search).has("invite") ? "start" : "landing",
  );
  const [modal, setModal] = useState(null);
  const [nickname, setNickname] = useState("");
  const [startMode, setStartMode] = useState(() =>
    new URLSearchParams(window.location.search).has("invite") ? "join" : "create",
  );
  const [group, setGroup] = useState("오랜만에 우리 만나요");
  const [code, setCode] = useState(() =>
    (new URLSearchParams(window.location.search).get("invite") || "").slice(0, 8).toUpperCase(),
  );
  const [tab, setTab] = useState(0);
  const [enabledFeatureIds, setEnabledFeatureIds] = useState(() =>
    features.map((feature) => feature.id),
  );
  const enabledFeatures = features.filter((feature) => enabledFeatureIds.includes(feature.id));
  const [toast, setToast] = useState("");
  const [votes, setVotes] = useState([]);
  const [confirmed, setConfirmed] = useState(false);
  const [place, setPlace] = useState("성수역");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [activeScheduleDate, setScheduleStart] = useState("2026-06-18");
  const [scheduleResponses, setScheduleResponses] = useState({
    "2026-06-18": { draft: [14, 16], saved: null },
  });
  const [editingSchedule, setEditingSchedule] = useState(true);
  const scheduleDates = getDateRange(activeScheduleDate);
  const selectedSlots = getDraftSlots(scheduleDates, scheduleResponses);
  const submitted = scheduleDates.every((date) => scheduleResponses[date]?.saved != null);
  const availabilityCounts = getScheduleCounts(scheduleDates, scheduleResponses);
  function setActiveScheduleDate(date) {
    setScheduleStart(date);
    setEditingSchedule(!getDateRange(date).every((day) => scheduleResponses[day]?.saved != null));
  }
  function setSelectedSlots(update) {
    setScheduleResponses((current) => {
      const previous = getDraftSlots(scheduleDates, current);
      const nextSlots = typeof update === "function" ? update(previous) : update;
      const next = { ...current };
      scheduleDates.forEach((date) => {
        next[date] = {
          draft: SCHEDULE_TIMES.filter((_, row) =>
            nextSlots.includes(getScheduleSlotId(row, date)),
          ),
          saved: current[date]?.saved ?? null,
        };
      });
      return next;
    });
  }
  function submitSchedule() {
    setScheduleResponses((current) => submitDateRange(scheduleDates, current));
    setEditingSchedule(false);
  }
  function editSchedule() {
    setEditingSchedule(true);
  }
  const [departures, setDepartures] = useState(() =>
    Object.fromEntries(people.map((person) => [person.name, person.place])),
  );
  const toastTimer = useRef(null);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);
  const notify = (message) => {
    window.clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = window.setTimeout(() => setToast(""), 3500);
  };
  const openDemo = (section = 0) => {
    setView("dashboard");
    setTab(section);
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const openStart = (mode = "create") => {
    setStartMode(mode);
    setModal(null);
    setMobileMenu(false);
    setView("start");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
    const inviteCode = meetingSession?.inviteCode ?? "MEET24";
  const inviteUrl =
    `${window.location.origin}${window.location.pathname}?invite=` +
    encodeURIComponent(inviteCode);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      notify("초대 링크를 복사했어요. 친구에게 공유해 보세요!");
    } catch {
      notify(`초대 코드 ${inviteCode}를 친구에게 공유해 주세요.`);
    }
  };
  return (
    <MeetingContext.Provider
      value={{
        view,
        setView,
        modal,
        setModal,
        nickname,
        setNickname,
        startMode,
        openStart,
        group,
        setGroup,
        code,
        setCode,
        tab,
        setTab,
        enabledFeatures,
        setEnabledFeatureIds,
        toast,
        submitted,
        submitSchedule,
        editSchedule,
        editingSchedule,
        availabilityCounts,
        activeScheduleDate,
        setActiveScheduleDate,
        scheduleDates,
        votes,
        setVotes,
        confirmed,
        setConfirmed,
        place,
        setPlace,
        mobileMenu,
        setMobileMenu,
        selectedSlots,
        setSelectedSlots,
        departures,
        setDepartures,
        notify,
        openDemo,
        copy,
        inviteUrl,
        meetingSession,
        setMeetingSession,
      }}
    >
      {children}
    </MeetingContext.Provider>
  );
}
export function useMeeting() {
  const value = useContext(MeetingContext);
  if (!value) throw new Error("useMeeting must be used inside MeetingProvider");
  return value;
}
