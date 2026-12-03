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
const WORKSPACE_STORAGE_KEY = "meetsync.workspace";

function readSavedWorkspace(inviteCode) {
  try {
    const saved = JSON.parse(
      sessionStorage.getItem(WORKSPACE_STORAGE_KEY) || "null",
    );
    const session = saved?.meetingSession;

    if (!session?.id || !session.token || !session.inviteCode) return null;
    if (inviteCode && inviteCode !== session.inviteCode.toUpperCase()) {
      return null;
    }

    return saved;
  } catch {
    return null;
  }
}

export function MeetingProvider({ children }) {
  const [inviteCode] = useState(() =>
    (new URLSearchParams(window.location.search).get("invite") ?? "")
      .trim()
      .toUpperCase()
      .slice(0, 8),
  );
  const [savedWorkspace] = useState(() => readSavedWorkspace(inviteCode));

  const [meetingSession, setMeetingSession] = useState(
    savedWorkspace?.meetingSession ?? null,
  );
  const [view, setView] = useState(
    savedWorkspace?.view ?? (inviteCode ? "start" : "landing"),
  );
  const [modal, setModal] = useState(savedWorkspace?.modal ?? null);
  const [nickname, setNickname] = useState(savedWorkspace?.nickname ?? "");
  const [startMode, setStartMode] = useState(inviteCode ? "join" : "create");
  const [group, setGroup] = useState(
    savedWorkspace?.group ?? "오랜만에 우리 만나요",
  );
  const [code, setCode] = useState(
    savedWorkspace?.meetingSession.inviteCode ?? inviteCode,
  );
  const [tab, setTab] = useState(savedWorkspace?.tab ?? 0);
  const [enabledFeatureIds, setEnabledFeatureIds] = useState(
    () => savedWorkspace?.enabledFeatureIds ?? features.map((feature) => feature.id),
  );
  const enabledFeatures = features.filter((feature) =>
  enabledFeatureIds.includes(feature.id),
);
  useEffect(() => {
    try {
      if (meetingSession?.token && (view === "dashboard" || modal === "complete")) {
        sessionStorage.setItem(
          WORKSPACE_STORAGE_KEY,
          JSON.stringify({
            meetingSession,
            view,
            modal: modal === "complete" ? "complete" : null,
            nickname,
            group,
            tab,
            enabledFeatureIds,
          }),
        );
      } else {
        sessionStorage.removeItem(WORKSPACE_STORAGE_KEY);
      }
    } catch {
      // 브라우저 저장소를 사용할 수 없어도 현재 화면은 유지해요.
    }
  }, [meetingSession, view, modal, nickname, group, tab, enabledFeatureIds]);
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
  const inviteUrl =
    `${window.location.origin}${window.location.pathname}?invite=` +
    encodeURIComponent(meetingSession?.inviteCode ?? "MEET24");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      notify("초대 링크를 복사했어요. 친구에게 공유해 보세요!");
    } catch {
      notify(`초대 코드 ${meetingSession?.inviteCode ?? "MEET24"}를 친구에게 공유해 주세요.`);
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
