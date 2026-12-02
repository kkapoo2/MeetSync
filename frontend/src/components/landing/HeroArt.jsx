import Icon from "../common/Icon.jsx";
import Avatars from "../common/Avatars.jsx";
import MiniHeatmap from "../common/MiniHeatmap.jsx";
export default function HeroArt() {
  return (
    <div className="hero-art" aria-label="친구들과 시간, 장소, 취향을 맞추는 MeetSync 미리보기">
      <div className="orbit orbit-one" />
      <div className="orbit orbit-two" />
      <div className="art-dot dot-one" />
      <div className="art-dot dot-two" />
      <div className="float-label">
        <span className="online-dot" />
        우리의 다음 만남이 시작되는 곳
      </div>
      <div className="hero-board">
        <div className="board-top">
          <span className="board-icon">
            <Icon name="calendar" size={19} />
          </span>
          <div>
            <strong>오랜만에 우리 만나요</strong>
            <span>친구들과 함께하는 주말 약속</span>
          </div>
          <span className="ellipsis">···</span>
        </div>
        <div className="board-members">
          <Avatars small />
          <span>
            <b>5명</b>이 함께하고 있어요
          </span>
        </div>
        <div className="board-divider" />
        <div className="board-section-title">
          <b>우리, 언제 만날까요?</b>
          <span>
            6월 3주차 <Icon name="chevron" size={12} />
          </span>
        </div>
        <MiniHeatmap />
        <div className="board-result">
          <span className="result-check">
            <Icon name="check" size={14} />
          </span>
          <div>
            <strong>목요일 오후 2시, 모두 가능해요!</strong>
            <span>가장 많은 친구들이 함께할 수 있는 시간</span>
          </div>
          <Icon name="spark" size={19} />
        </div>
      </div>
      <div className="floating-card place-float">
        <span className="feature-icon blue">
          <Icon name="pin" size={22} />
        </span>
        <div>
          <span>우리의 중간 지점은?</span>
          <strong>성수역에서 만나요</strong>
          <small>평균 이동 시간 24분</small>
        </div>
        <span className="tiny-map">
          <i />
          <i />
          <b />
        </span>
      </div>
      <div className="floating-card taste-float">
        <span className="feature-icon peach">
          <Icon name="heart" size={21} />
        </span>
        <div>
          <span>오늘은 뭘 먹을까요?</span>
          <strong>우리 모두 좋아하는 파스타</strong>
        </div>
        <span className="vote-pill">4표</span>
      </div>
      <div className="mini-spark spark-one">✦</div>
      <div className="mini-spark spark-two">✧</div>
    </div>
  );
}
