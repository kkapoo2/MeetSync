import { useEffect, useState } from "react";
import Card from "../components/common/Card.jsx";
import Button from "../components/common/Button.jsx";
import Icon from "../components/common/Icon.jsx";
import { useMeeting } from "../state/MeetingContext.jsx";
import { meetingRequest } from "../utils/meetingApi.js";
import { FoodCategoryIcon } from "../components/meeting/FoodCategoryIcon.jsx";
import { ActivityCategoryIcon } from "../components/meeting/ActivityCategoryIcon.jsx";

const categories = [
  { id: "food", title: "오늘은 무엇을 먹을까요?", names: ["이탈리안", "한식", "일식", "중식"] },
  { id: "activity", title: "밥 먹고, 무엇을 할까요?", names: ["감성 카페", "전시 관람", "산책", "보드게임"] },
];

const activityCategories = new Map([
  ["감성 카페", "cafe"],
  ["전시 관람", "exhibition"],
  ["산책", "walk"],
  ["보드게임", "boardgame"],
]);
const demoOptions = categories.flatMap(({ id, names }) =>
  names.map((name, index) => ({ id: name, name, category: id, count: 3 - index })),
);

const foodCategories = new Map([
  ["이탈리안", "italian"],
  ["한식", "korean"],
  ["일식", "japanese"],
  ["중식", "chinese"],
]);

export default function PickTogetherPage() {
  const { meetingSession, ...meeting } = useMeeting();
  return <VotePage key={meetingSession?.id ?? "demo"} session={meetingSession} meeting={meeting} />;
}

function VotePage({ session, meeting }) {
  const { setTab, votes, setVotes, notify } = meeting;
  const [choices, setChoices] = useState(null);
  const [totals, setTotals] = useState(null);
  const [loadedSelection, setLoadedSelection] = useState(false);
  const [loadErrors, setLoadErrors] = useState({});
  const [selection, setSelection] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const path = session && `/meetings/${session.id}/votes`;
  const token = session?.token;

  useEffect(() => {
    if (!path || !token) return;
    const controller = new AbortController();
    const requestOptions = { token, signal: controller.signal };
    function load(label, url, apply) {
      meetingRequest(url, requestOptions)
        .then((data) => {
          if (!controller.signal.aborted) apply(data);
        })
        .catch((cause) => {
          if (!controller.signal.aborted) {
            setLoadErrors((previous) => ({ ...previous, [label]: cause.message }));
          }
        });
    }

    load("선택지", "/vote-options", setChoices);
    load("내 투표", path + "/me", (data) => {
      setSelection(data.option_ids);
      setLoadedSelection(true);
    });
    load("득표 집계", path + "/result", setTotals);
    return () => controller.abort();
  }, [path, token]);

  const options = session
    ? categories.flatMap(({ id: category }) => {
        const scores = new Map((totals?.[category] ?? []).map((item) => [item.option_id, item]));
        return (choices?.[category] ?? []).filter((option) => option.is_active).map((option) => ({
          ...option,
          category,
          count: scores.get(option.id)?.vote_count ?? 0,
          percent: scores.get(option.id)?.vote_percent ?? 0,
        }));
      })
    : demoOptions;
  const selected = session ? selection : votes;
  const toggleSelection = session ? setSelection : setVotes;
  const selectedNames = options.filter((option) => selected.includes(option.id)).map((option) => option.name);
  const loading = Boolean(session && !choices && !loadErrors["선택지"]);

  const canVote = !session || (Boolean(choices) && loadedSelection);

  async function submitVote() {
    if (!canVote || !selected.length || saving) return;
    if (session) {
      setSaving(true);
      setError("");
      try {
        await meetingRequest(path, {
          method: "PUT",
          token,
          body: { option_ids: selected },
        });
      } catch (cause) {
        setError(cause.message);
        return;
      } finally {
        setSaving(false);
      }
    }
    notify("취향 투표가 저장되었어요.");
    setTab(0);
  }

  return (
    <>
      <div className="tool-heading">
        <span className="feature-icon peach">
          <Icon name="heart" size={25} />
        </span>
        <div>
          <h2>우리의 취향이 만나는 순간</h2>
          <p>함께 먹고, 함께 즐기고 싶은 것을 골라주세요. 여러 개 선택해도 좋아요!</p>
        </div>
      </div>
      {loading && <p role="status">투표 항목을 불러오는 중이에요.</p>}
      {Object.entries(loadErrors)
        .filter(([label]) => label !== "득표 집계")
        .map(([label, message]) => (
          <p key={label} role="alert">
            {label} 조회 실패 · {message}
          </p>
        ))}
      {session && choices && !options.length && <p role="status">등록된 투표 선택지가 없어요.</p>}
      {error && <p role="alert">{error}</p>}
      {categories.map(({ id: category, title }) => (
        <Card className="panel taste-panel" key={category}>
          <h3>
            {title}
            <span>복수 선택 가능</span>
          </h3>
          <div className="taste-options">
            {options.filter((option) => option.category === category).map((option) => {
              const checked = selected.includes(option.id);
              const foodCategory = category === "food" ? foodCategories.get(option.name) : undefined;
              const activityCategory = category === "activity" ? activityCategories.get(option.name) : undefined;
              const count = option.count + (!session && checked ? 1 : 0);
              const percent = session ? option.percent : (count / 5) * 100;
              return (
                <button
                  type="button"
                  key={option.id}
                  aria-pressed={checked}
                  disabled={!canVote || saving}
                  className={`taste-option ${checked ? "voted" : ""}`}
                  onClick={() =>
                    toggleSelection((current) =>
                      current.includes(option.id)
                        ? current.filter((id) => id !== option.id)
                        : [...current, option.id],
                    )
                  }
                >
                  <span
                    className="taste-option-icon"
                    aria-hidden="true"
                    style={foodCategory || activityCategory ? { background: "transparent" } : undefined}
                  >
                    {foodCategory ? (
                      <FoodCategoryIcon category={foodCategory} selected={checked} size={43} />
                    ) : activityCategory ? (
                      <ActivityCategoryIcon
                        category={activityCategory}
                        selected={checked}
                        size={43}
                      />
                    ) : (
                      <Icon name="heart" size={25} />
                    )}
                  </span>
                  <h4>{option.name}</h4>
                  <div className="vote-bar"><i style={{ width: `${percent}%` }} /></div>
                  <span>{session && !totals ? "집계 미표시" : `${count}명 선택`}</span>
                  <span className="vote-check">
                    {checked ? <Icon name="check" size={17} /> : "+"}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>
      ))}
      <div className="finalize-panel">
        <p>
          {selectedNames.length
            ? `${selectedNames.join(", ")} · 우리의 취향이 모이고 있어요!`
            : "마음에 드는 음식과 활동을 골라주세요."}
        </p>
        <Button
          className="button primary"
          disabled={!canVote || !selected.length || saving}
          onClick={submitVote}
        >
          {saving ? "저장 중…" : "투표 완료하기"} <Icon name="check" size={17} />
        </Button>
      </div>
    </>
  );
}
