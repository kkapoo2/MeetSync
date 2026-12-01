import Button from "../components/common/Button.jsx";
import FeatureCard from "../components/landing/FeatureCard.jsx";
import Icon from "../components/common/Icon.jsx";
import Avatars from "../components/common/Avatars.jsx";
import { features } from "../data/mockData.js";
import { useMeeting } from "../state/MeetingContext.jsx";
import HeroArt from "../components/landing/HeroArt.jsx";
export default function LandingPage() {
  const { openStart, openDemo } = useMeeting();
  return (
    <main>
      <section className="hero">
        <div className="section-shell hero-layout">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="eyebrow-star">
                <Icon name="spark" size={14} />
              </span>{" "}
              함께하는 순간에, 더 집중할 수 있도록 <span className="eyebrow-line" />
            </div>
            <h1>
              우리의 약속,
              <br />더 쉽고{" "}
              <span className="highlight">
                완벽하게
                <svg viewBox="0 0 295 15" preserveAspectRatio="none">
                  <path d="M3 11Q140-3 290 8" />
                </svg>
              </span>
              <span className="period">.</span>
            </h1>
            <p className="hero-description">
              언제, 어디서, 무엇을 할지
              <br />
              <strong>MeetSync에서 한 번에!</strong>
              <br />
              <span>복잡한 조율은 줄이고, 함께하는 즐거움은 더해요.</span>
            </p>
            <div className="hero-buttons">
              <Button className="button primary large" onClick={() => openStart()}>
                약속 잡기 시작하기 <Icon name="arrow" size={18} />
              </Button>
            </div>
            <div className="hero-note">
              <span>
                <Icon name="check" size={13} /> 회원가입 없이 간편하게
              </span>
              <i />
              <span>
                <Icon name="check" size={13} /> 누구나 무료로
              </span>
            </div>
          </div>
          <HeroArt />
        </div>
      </section>
      <div className="trust-strip">
        <span>단톡방 속 끝없는 질문은 이제 그만.</span>
        <strong>
          “언제 돼?” <i /> “어디서 볼까?” <i /> “뭐 먹을래?”
        </strong>
        <span>MeetSync 하나면 충분해요.</span>
      </div>
      <section className="features-section section-shell" id="features">
        <div className="section-heading">
          <span className="section-kicker">LESS PLANNING, MORE MEETING</span>
          <h2>
            약속의 시작부터 완성까지, <span>한곳에서.</span>
          </h2>
          <p>흩어져 있던 약속 준비를 하나로. 세 가지 기능이 자연스럽게 이어져요.</p>
        </div>
        <div className="feature-grid">
          {features.map((f) => (
            <FeatureCard key={f.id} feature={f} onSelect={openDemo} />
          ))}
        </div>
        <div className="connected-note">
          <span />
          <Icon name="link" size={15} />
          <p>
            따로 쓰지 말고, <b>하나의 약속으로 연결하세요.</b>
          </p>
          <span />
        </div>
      </section>
      <section className="how-section" id="how-it-works">
        <div className="section-shell">
          <div className="section-heading">
            <span className="section-kicker">SIMPLE AS ONE, TWO, THREE</span>
            <h2>
              만나는 과정도, <span>즐거워야 하니까.</span>
            </h2>
            <p>복잡한 가입도, 앱 설치도 필요 없어요. 링크 하나면 준비 끝!</p>
          </div>
          <div className="steps">
            {[
              {
                title: "모임을 만들고",
                text: "모임 이름만 정하면 나만의 약속 공간이 완성돼요.",
                icon: "calendar",
              },
              {
                title: "친구를 초대하고",
                text: "초대 링크나 코드로 친구들을 한곳에 모아요.",
                icon: "users",
              },
              {
                title: "우리의 약속 완성!",
                text: "시간, 장소, 취향을 모아 가장 좋은 만남을 만들어요.",
                icon: "check",
              },
            ].map((step, i) => (
              <div className="step" key={step.title}>
                <span className="step-number">STEP 0{i + 1}</span>
                <span className="step-icon">
                  <Icon name={step.icon} size={27} />
                </span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
                {i < 2 && (
                  <span className="step-arrow">
                    <Icon name="arrow" />
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="preview-section section-shell">
        <div className="preview-copy">
          <span className="section-kicker">OUR PLANS, IN SYNC</span>
          <h2>
            약속이 완성되는 모습,
            <br />
            미리 만나보세요.
          </h2>
          <p>
            누가 참여했는지, 어디까지 정해졌는지.
            <br />
            우리 모임의 모든 것을 한눈에 확인해요.
          </p>
          <Button className="button secondary" onClick={() => openDemo()}>
            우리 모임 미리 체험하기 <Icon name="arrow" size={16} />
          </Button>
          <span className="preview-caption">클릭 한 번으로, 가입 없이 체험해 보세요.</span>
        </div>
        <div className="dashboard-preview">
          <div className="preview-window-bar">
            <span />
            <span />
            <span />
            <b>우리의 약속 공간</b>
          </div>
          <div className="preview-window-content">
            <div className="preview-group-heading">
              <div>
                <span className="small-tag">친구 모임</span>
                <h3>오랜만에 우리 만나요</h3>
              </div>
              <Avatars small />
            </div>
            <div className="preview-progress">
              <span>약속이 거의 완성되고 있어요!</span>
              <b>2 / 3</b>
              <div>
                <i />
              </div>
            </div>
            {features.map((f, i) => (
              <div className="preview-feature" key={f.name}>
                <span className={`feature-icon ${f.color}`}>
                  <Icon name={f.icon} size={17} />
                </span>
                <div>
                  <strong>{f.name}</strong>
                  <span>
                    {
                      [
                        "6월 18일 목요일 · 오후 2:00",
                        "성수역 · 모두에게 공평한 장소",
                        "오늘은 어떤 음식을 먹을까요?",
                      ][i]
                    }
                  </span>
                </div>
                <span className={i === 2 ? "status pending" : "status"}>
                  {i === 2 ? "투표 중" : "선택 완료"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="bottom-cta">
        <span className="cta-decoration">✦</span>
        <span className="section-kicker">GOOD TIMES START HERE</span>
        <h2>좋은 만남의 시작, MeetSync.</h2>
        <p>약속을 잡는 수고 대신, 함께할 순간을 기대하세요.</p>
        <Button className="button primary large" onClick={() => openStart()}>
          우리의 첫 약속 만들기 <Icon name="arrow" size={18} />
        </Button>
        <span className="cta-decoration right">✧</span>
      </section>
    </main>
  );
}
