import { useEffect, useRef, useState } from "react";
import Button from "../components/common/Button.jsx";
import TextInput from "../components/common/TextInput.jsx";
import Card from "../components/common/Card.jsx";
import Icon from "../components/common/Icon.jsx";
import { useMeeting } from "../state/MeetingContext.jsx";
import { features } from "../data/mockData.js";

export default function StartMeetingPage() {
  const {
    setGroup,
    setNickname,
    code,
    setCode,
    startMode,
    setModal,
    openDemo,
    notify,
    setEnabledFeatureIds,
    setTab,
    setConfirmed,
  } = useMeeting();
  const [groupName, setGroupName] = useState("");
  const [hostName, setHostName] = useState("");
  const [joinNickname, setJoinNickname] = useState("");
  const [selectedFeatureIds, setSelectedFeatureIds] = useState(() =>
    features.map((feature) => feature.id),
  );
  const [createError, setCreateError] = useState("");
  const [joinError, setJoinError] = useState("");
  const joinNameRef = useRef(null);

  useEffect(() => {
    if (startMode === "join") joinNameRef.current?.focus({ preventScroll: true });
  }, [startMode]);

  function createMeeting(event) {
    event.preventDefault();
    if (groupName.trim().length < 2 || hostName.trim().length < 2) {
      setCreateError("모임 이름과 내 이름을 공백 제외 2자 이상 입력해 주세요.");
      return;
    }
    if (!selectedFeatureIds.length) {
      setCreateError("함께 정할 것을 한 가지 이상 선택해 주세요.");
      return;
    }
    setCreateError("");
    setGroup(groupName.trim());
    setNickname(hostName.trim());
    setEnabledFeatureIds(selectedFeatureIds);
    setTab(0);
    setConfirmed(false);
    // Keep the existing mock creation-complete flow; no backend request is made.
    setModal("complete");
  }

  function joinMeeting(event) {
    event.preventDefault();
    if (joinNickname.trim().length < 2) {
      setJoinError("닉네임을 공백 제외 2자 이상 입력해 주세요.");
      return;
    }
    if (code.trim().toUpperCase() !== "MEET24") {
      setJoinError("초대 코드를 확인해 주세요. 체험용 코드는 MEET24예요.");
      return;
    }
    setJoinError("");
    setNickname(joinNickname.trim());
    openDemo();
    notify(`${joinNickname.trim()}님, 모임에 참여했어요!`);
  }

  return (
    <main className="start-meeting-page">
      <div className="start-meeting-shell">
        <header className="start-heading">
          <h1>새로운 약속의 시작</h1>
          <p>모임을 만들거나, 친구가 보낸 초대 코드로 함께하세요.</p>
        </header>
        <div className="start-meeting-grid">
          <Card className="panel start-create-card" aria-labelledby="create-meeting-title">
            <span className="start-step">01</span>
            <h2 id="create-meeting-title">우리 모임 만들기</h2>
            <p className="start-card-description">이름만 정하면, 함께할 준비는 끝이에요.</p>
            <form onSubmit={createMeeting}>
              <div className="start-field">
                <label htmlFor="start-group-name">
                  모임 이름 <span aria-hidden="true">*</span>
                </label>
                <TextInput
                  id="start-group-name"
                  placeholder="오랜만에, 우리 다섯"
                  value={groupName}
                  onChange={(event) => {
                    setGroupName(event.target.value);
                    setCreateError("");
                  }}
                  required
                  minLength={2}
                  maxLength={30}
                  aria-describedby="start-group-hint"
                />
                <p id="start-group-hint">2~30자 이내로 입력해 주세요.</p>
              </div>
              <div className="start-field">
                <label htmlFor="start-host-name">
                  내 이름 <span aria-hidden="true">*</span>
                </label>
                <TextInput
                  id="start-host-name"
                  placeholder="강남역 대장 토끼"
                  value={hostName}
                  onChange={(event) => {
                    setHostName(event.target.value);
                    setCreateError("");
                  }}
                  required
                  minLength={2}
                  maxLength={20}
                  autoComplete="nickname"
                  aria-describedby="start-host-hint"
                />
                <p id="start-host-hint">친구들이 알아볼 수 있는 이름을 사용해 주세요.</p>
              </div>
              <fieldset className="start-features">
                <legend>함께 정할 것</legend>
                <div>
                  {features.map((feature) => (
                    <button
                      type="button"
                      key={feature.id}
                      aria-pressed={selectedFeatureIds.includes(feature.id)}
                      onClick={() => {
                        setSelectedFeatureIds((current) =>
                          current.includes(feature.id)
                            ? current.filter((id) => id !== feature.id)
                            : [...current, feature.id],
                        );
                        setCreateError("");
                      }}
                    >
                      <Icon name="check" size={14} aria-hidden="true" />
                      {feature.setupLabel}
                    </button>
                  ))}
                </div>
              </fieldset>
              {createError && (
                <p className="start-form-error" role="alert">
                  {createError}
                </p>
              )}
              <Button type="submit" className="button primary start-submit">
                모임 만들기 <Icon name="arrow" size={15} />
              </Button>
              <p className="start-form-note">모임을 만들면 초대 코드와 링크가 자동으로 생성돼요.</p>
            </form>
          </Card>
          <aside className="start-sidebar">
            <Card className="panel start-join-card" aria-labelledby="join-meeting-title">
              <h2 id="join-meeting-title">이미 초대받으셨나요?</h2>
              <p className="start-card-description">친구에게 받은 6자리 코드를 입력해 주세요.</p>
              <form onSubmit={joinMeeting}>
                <div className="start-field">
                  <label htmlFor="start-join-name">닉네임</label>
                  <TextInput
                    ref={joinNameRef}
                    id="start-join-name"
                    placeholder="예: 쌍문동 고라니"
                    value={joinNickname}
                    onChange={(event) => {
                      setJoinNickname(event.target.value);
                      setJoinError("");
                    }}
                    required
                    minLength={2}
                    maxLength={20}
                    autoComplete="nickname"
                  />
                </div>
                <div className="start-field">
                  <label htmlFor="start-invite-code">초대 코드</label>
                  <TextInput
                    id="start-invite-code"
                    placeholder="예: MEET24"
                    value={code}
                    onChange={(event) => {
                      setCode(event.target.value.toUpperCase());
                      setJoinError("");
                    }}
                    required
                    minLength={6}
                    maxLength={6}
                    pattern="[A-Za-z0-9]{6}"
                    title="영문 또는 숫자로 된 6자리 초대 코드"
                    autoCapitalize="characters"
                    spellCheck={false}
                    aria-invalid={Boolean(joinError)}
                    aria-describedby={joinError ? "start-join-error" : undefined}
                  />
                </div>
                {joinError && (
                  <p className="start-form-error" id="start-join-error" role="alert">
                    {joinError}
                  </p>
                )}
                <Button type="submit" className="button primary start-submit">
                  모임 참여하기 <Icon name="arrow" size={15} />
                </Button>
                <p className="start-form-note">로그인하지 않아도 바로 참여할 수 있어요.</p>
              </form>
            </Card>
            <Card className="panel start-guide-card" aria-labelledby="start-guide-title">
              <h3 id="start-guide-title">약속은 이렇게 완성돼요</h3>
              <ol>
                {[
                  "모임을 만들고 친구를 초대해요",
                  "각자의 일정과 출발지, 취향을 모아요",
                  "추천 결과를 보고 약속을 확정해요",
                ].map((step, index) => (
                  <li key={step}>
                    <span>{index + 1}</span>
                    {step}
                  </li>
                ))}
              </ol>
            </Card>
          </aside>
        </div>
        <p className="start-privacy-note">
          소중한 약속을 위해, 개인정보는 모임 참여자에게만 공개돼요.
        </p>
      </div>
    </main>
  );
}
