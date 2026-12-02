import Icon from "../common/Icon.jsx";
export default function FeatureCard({ feature: f, onSelect }) {
  return (
    <button key={f.id} className={`feature-card ${f.color}`} onClick={() => onSelect(f.id)}>
      <div className="feature-card-top">
        <span className={`feature-icon ${f.color}`}>
          <Icon name={f.icon} size={23} />
        </span>
        <span className="feature-step">0{f.id}</span>
      </div>
      <div className="feature-name">
        {f.name}
        <span>{f.label}</span>
      </div>
      <h3>{f.title}</h3>
      <p>{f.desc}</p>
      <div className={`feature-visual visual-${f.id}`}>
        {f.id === 1 ? (
          <>
            <div className="mini-week">
              {["월", "화", "수", "목", "금"].map((d, i) => (
                <div className={i === 3 ? "best" : ""} key={d}>
                  <span>{d}</span>
                  <b>
                    {[2, 3, 1, 5, 2][i]}
                    <small>/5</small>
                  </b>
                  <i style={{ height: [14, 24, 8, 39, 14][i] }} />
                </div>
              ))}
            </div>
            <span className="visual-caption">
              <Icon name="check" size={12} /> 목요일, 전원 참석 가능!
            </span>
          </>
        ) : f.id === 2 ? (
          <div className="map-mini">
            <div className="map-road road-a" />
            <div className="map-road road-b" />
            <div className="map-road road-c" />
            <span className="map-point point-a">지</span>
            <span className="map-point point-b">수</span>
            <span className="map-point point-c">민</span>
            <span className="map-destination">
              <Icon name="pin" size={19} />
            </span>
            <span className="map-caption">
              모두에게 가까운 <b>성수역</b>
            </span>
          </div>
        ) : (
          <div className="mini-polls">
            {[
              ["이탈리안", 80, "4표"],
              ["한식", 60, "3표"],
              ["일식", 40, "2표"],
            ].map(([name, percent, count], i) => (
              <div className={`mini-poll ${i === 0 ? "winning" : ""}`} key={name}>
                <span className="poll-fill" style={{ width: `${percent}%` }} />
                <span>
                  {name}
                  {i === 0 && <Icon name="heart" size={11} />}
                </span>
                <b>{count}</b>
              </div>
            ))}
          </div>
        )}
      </div>
      <span className="feature-link">
        자세히 알아보기 <Icon name="arrow" size={15} />
      </span>
    </button>
  );
}
