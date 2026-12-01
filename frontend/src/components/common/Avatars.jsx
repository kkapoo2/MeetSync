import { people } from "../../data/mockData.js";
export default function Avatars({ small = false }) {
  return (
    <div className={`avatars ${small ? "small" : ""}`}>
      {people.slice(0, 4).map((p) => (
        <span key={p.name} style={{ background: p.color }}>
          {p.initials}
        </span>
      ))}
      <span className="avatar-more">+1</span>
    </div>
  );
}
