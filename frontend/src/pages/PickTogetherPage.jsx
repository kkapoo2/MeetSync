import { useEffect, useState } from "react";
import Card from "../components/common/Card.jsx";
import Button from "../components/common/Button.jsx";
import Icon from "../components/common/Icon.jsx";
import { useMeeting } from "../state/MeetingContext.jsx";
import { meetingRequest } from "../utils/meetingApi.js";

const categories = [
  { id: "food", title: "오늘은 무엇을 먹을까요?", names: ["이탈리안", "한식", "일식", "중식"] },
  { id: "activity", title: "밥 먹고, 무엇을 할까요?", names: ["감성 카페", "전시 관람", "산책", "보드게임"] },
];

const activityIcons = { "감성 카페": "clock", "전시 관람": "spark", "산책": "pin", "보드게임": "users" };
const demoOptions = categories.flatMap(({ id, names }) =>
  names.map((name, index) => ({ id: name, name, category: id, count: 3 - index })),
);


export default function PickTogetherPage({
  readOnly = false,
}) {
  const { meetingSession, ...meeting } = useMeeting();

  return (
    <VotePage
      key={meetingSession?.id ?? "demo"}
      session={meetingSession}
      meeting={meeting}
      readOnly={readOnly}
    />
  );
}


function VotePage({ session, meeting, readOnly = false, }) {
  const { setTab, votes, setVotes, notify } = meeting;
  const [choices, setChoices] = useState(null);
  const [totals, setTotals] = useState(null);
  const [loadedSelection, setLoadedSelection] = useState(false);
  const [loadErrors, setLoadErrors] = useState({});
  const [selection, setSelection] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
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
  const hasSelectedFood = options.some(
    (option) =>
      option.category === "food" &&
      selected.includes(option.id),
  );

  const hasSelectedActivity = options.some(
    (option) =>
      option.category === "activity" &&
      selected.includes(option.id),
  );

  const hasRequiredSelections =
    hasSelectedFood && hasSelectedActivity;
  const recommendedFoods =
    totals?.recommendation?.food ?? [];

  const recommendedActivities =
    totals?.recommendation?.activity ?? [];

  async function refreshVoteResults() {
    if (!path || !token || refreshing || saving) return;

    setRefreshing(true);

    try {
      const data = await meetingRequest(
        path + "/result",
        { token }
      );

      setTotals(data);

      setLoadErrors((previous) => {
        const next = { ...previous };
        delete next["득표 집계"];
        return next;
      });

      notify("투표 현황을 갱신했어요.");
    } catch (cause) {
      setLoadErrors((previous) => ({
        ...previous,
        "득표 집계": cause.message,
      }));
    } finally {
      setRefreshing(false);
    }
  }

  async function submitVote() {
    if (readOnly) return;

    if (!canVote || !hasRequiredSelections || saving) {
      return;
    }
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
          <p>
            함께 먹고, 함께 즐기고 싶은 것을 골라주세요.
            음식과 활동을 각각 하나 이상 선택해 주세요!
          </p>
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

      {session && (
        <Card className="panel taste-status-panel">
          <div className="taste-status-header">
            <div className="taste-section-heading">
              <span className="taste-option-icon">
                <Icon name="users" size={23} />
              </span>

              <div>
                <h3>우리의 투표 현황</h3>
                <p>친구들의 취향이 하나씩 모이고 있어요.</p>
              </div>
            </div>

            <Button
              className="button secondary taste-refresh-button"
              onClick={refreshVoteResults}
              disabled={!token || refreshing || saving}
            >
              {refreshing ? "갱신 중..." : "새로고침"}
            </Button>
          </div>

          {totals ? (
            <>
              <div className="taste-progress-info">
                <span>투표 참여율</span>

                <div>
                  <strong>{totals.submitted_count}</strong>
                  <span> / {totals.member_count}명 완료</span>
                </div>
              </div>

              <div className="vote-bar taste-progress-bar">
                <i
                  style={{
                    width: `${(totals.submitted_count /
                      Math.max(totals.member_count, 1)) *
                      100
                      }%`,
                  }}
                />
              </div>

              <p className="taste-status-message">
                {totals.all_submitted
                  ? "모든 친구가 투표를 완료했어요!"
                  : `아직 ${totals.member_count - totals.submitted_count
                  }명의 친구가 투표하지 않았어요.`}
              </p>
            </>
          ) : (
            <p className="taste-status-message">
              {loadErrors["득표 집계"]
                ? "투표 현황을 불러오지 못했어요."
                : "투표 현황을 불러오는 중이에요."}
            </p>
          )}

          {loadErrors["득표 집계"] && (
            <p className="taste-status-error" role="alert">
              {loadErrors["득표 집계"]}
            </p>
          )}
        </Card>
      )}


      {categories.map(({ id: category, title }) => (
        <Card className="panel taste-panel" key={category}>
          <h3>
            {title}
            <span>복수 선택 가능</span>
          </h3>
          <div className="taste-options">
            {options.filter((option) => option.category === category).map((option) => {
              const checked = selected.includes(option.id);
              const count = option.count + (!session && checked ? 1 : 0);
              const percent = session ? option.percent : (count / 5) * 100;
              return (
                <button
                  type="button"
                  key={option.id}
                  aria-pressed={checked}
                  disabled={readOnly || !canVote || saving}
                  className={`taste-option ${checked ? "voted" : ""}`}
                  onClick={() =>
                    toggleSelection((current) =>
                      current.includes(option.id)
                        ? current.filter((id) => id !== option.id)
                        : [...current, option.id],
                    )
                  }
                >
                  <span className="taste-option-icon">
                    <Icon name={activityIcons[option.name] ?? "heart"} size={25} />
                  </span>
                  <h4>{option.name}</h4>
                  <div className="vote-bar"><i style={{ width: `${percent}%` }} /></div>
                  <span>
                    {session && !totals
                      ? "집계 미표시"
                      : `${count}명 선택 · ${Math.round(percent)}%`}
                  </span>
                  <span className="vote-check">
                    {checked ? <Icon name="check" size={17} /> : "+"}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>
      ))}


      {session && totals && (
        <Card className="panel taste-result-panel">
          <div className="taste-section-heading">
            <span className="taste-option-icon">
              <Icon name="spark" size={23} />
            </span>

            <div>
              <h3>우리의 취향이 모였어요!</h3>
              <p>
                {totals.all_submitted
                  ? "모든 친구의 취향을 반영한 결과예요."
                  : "현재까지 친구들이 가장 많이 선택한 취향이에요."}
              </p>
            </div>
          </div>

          <div className="taste-result-grid">
            {[
              {
                id: "food",
                title: "함께 먹고 싶은 음식",
                icon: "heart",
                items: recommendedFoods,
                empty: "아직 음식 투표가 없어요.",
              },
              {
                id: "activity",
                title: "함께 하고 싶은 활동",
                icon: "spark",
                items: recommendedActivities,
                empty: "아직 활동 투표가 없어요.",
              },
            ].map(({ id, title, icon, items, empty }) => (
              <div className="taste-result-card" key={id}>
                <div className="taste-result-heading">
                  <Icon name={icon} size={18} />
                  <h4>{title}</h4>

                  {items.length > 1 && (
                    <span className="taste-tie-tag">
                      공동 1위
                    </span>
                  )}
                </div>

                {items.length > 0 ? (
                  items.map((item) => (
                    <div
                      className="taste-result-item"
                      key={item.option_id}
                    >
                      <div className="taste-result-info">
                        <strong>{item.name}</strong>

                        <span>
                          {item.vote_count}명 선택 ·{" "}
                          {Math.round(item.vote_percent)}%
                        </span>
                      </div>

                      <div className="vote-bar">
                        <i
                          style={{
                            width: `${item.vote_percent}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="taste-result-empty">
                    {empty}
                  </p>
                )}
              </div>
            ))}
          </div>

          <p className="taste-result-note">
            {totals.all_submitted
              ? "친구들의 취향을 참고해서 즐거운 약속을 만들어 보세요."
              : "모든 친구가 투표하면 최종 취향을 확인할 수 있어요."}
          </p>
        </Card>
      )}

      <div className="finalize-panel">
        <p>
          {readOnly
            ? "우리의 취향이 최종 약속에 반영되었어요."
            : !hasSelectedFood
              ? "마음에 드는 음식을 하나 이상 골라주세요."
              : !hasSelectedActivity
                ? "함께 즐기고 싶은 활동을 하나 이상 골라주세요."
                : `${selectedNames.join(", ")} · 우리의 취향이 모이고 있어요!`}
        </p>

        <Button
          className="button primary"
          disabled={
            readOnly ||
            !canVote ||
            !hasRequiredSelections ||
            saving
          }
          onClick={submitVote}
        >
          {readOnly
            ? "취향 투표 확정 완료"
            : saving
              ? "저장 중…"
              : "투표 완료하기"}

          <Icon name="check" size={17} />
        </Button>
      </div>
    </>
  );
}
