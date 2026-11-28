import Card from "../components/common/Card.jsx";
import Button from "../components/common/Button.jsx";
import Icon from "../components/common/Icon.jsx";
import { useMeeting } from "../state/MeetingContext.jsx";
export default function PickTogetherPage() {
  const { setTab, votes, setVotes, notify } = useMeeting();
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
      {["오늘은 무엇을 먹을까요?", "밥 먹고, 무엇을 할까요?"].map((title, category) => (
        <Card className="panel taste-panel" key={title}>
          <h3>
            {title}
            <span>복수 선택 가능</span>
          </h3>
          <div className="taste-options">
            {(category === 0
              ? ["이탈리안", "한식", "일식", "중식"]
              : ["감성 카페", "전시 관람", "산책", "보드게임"]
            ).map((option, i) => (
              <button
                key={option}
                className={`taste-option ${votes.includes(option) ? "voted" : ""}`}
                onClick={() =>
                  setVotes((v) =>
                    v.includes(option) ? v.filter((n) => n !== option) : [...v, option],
                  )
                }
              >
                <span className="taste-option-icon">
                  <Icon
                    name={category === 0 ? "heart" : ["clock", "spark", "pin", "users"][i]}
                    size={25}
                  />
                </span>
                <h4>{option}</h4>
                <div className="vote-bar">
                  <i
                    style={{
                      width: `${[70, 50, 32, 18][i] + (votes.includes(option) ? 15 : 0)}%`,
                    }}
                  />
                </div>
                <span>{[3, 2, 1, 0][i] + (votes.includes(option) ? 1 : 0)}명 선택</span>
                <span className="vote-check">
                  {votes.includes(option) ? <Icon name="check" size={17} /> : "+"}
                </span>
              </button>
            ))}
          </div>
        </Card>
      ))}
      <div className="finalize-panel">
        <p>
          {votes.length
            ? `${votes.join(", ")} · 우리의 취향이 모이고 있어요!`
            : "마음에 드는 음식과 활동을 골라주세요."}
        </p>
        <Button
          className="button primary"
          disabled={!votes.length}
          onClick={() => {
            notify("취향 투표가 저장되었어요.");
            setTab(0);
          }}
        >
          투표 완료하기 <Icon name="check" size={17} />
        </Button>
      </div>
    </>
  );
}
