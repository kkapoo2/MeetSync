const activityIcons = {
  cafe: (
    <>
      <path d="M15 25h21v4c0 7-4 11-10.5 11S15 36 15 29v-4Z" />
      <path d="M36 26h2a4 4 0 0 1 0 8h-3M13 42h26" />
      <path d="M22 21c-4-4 4-4 0-8m7 8c-4-4 4-4 0-8" />
    </>
  ),
  exhibition: (
    <>
      <rect x="13" y="16" width="30" height="24" rx="3" />
      <circle cx="22" cy="24" r="2.5" />
      <path d="m15 35 7-6 5 4 7-7 7 8" />
    </>
  ),
  walk: (
    <>
      <rect
        x="16" y="22" width="8" height="14" rx="4"
        transform="rotate(-18 20 29)"
      />
      <ellipse
        cx="23" cy="41" rx="3.3" ry="4"
        transform="rotate(-18 23 41)"
      />
      <rect
        x="32" y="12" width="8" height="14" rx="4"
        transform="rotate(18 36 19)"
      />
      <ellipse
        cx="33" cy="31" rx="3.3" ry="4"
        transform="rotate(18 33 31)"
      />
    </>
  ),
  boardgame: (
    <>
      <rect x="15" y="15" width="26" height="26" rx="6" />
      <g fill="currentColor" stroke="none">
        <circle cx="22" cy="22" r="1.7" />
        <circle cx="34" cy="22" r="1.7" />
        <circle cx="28" cy="28" r="1.7" />
        <circle cx="22" cy="34" r="1.7" />
        <circle cx="34" cy="34" r="1.7" />
      </g>
    </>
  ),
};

export function ActivityCategoryIcon({
  category,
  selected = false,
  size = 44,
}) {
  const artwork = activityIcons[category];
  if (!artwork) return null;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      aria-hidden="true"
      style={{ color: selected ? "#9A79BE" : "#BE8F68" }}
    >
      <rect
        x="1"
        y="1"
        width="54"
        height="54"
        rx="14"
        fill={selected ? "#F0E5FA" : "#FAEDE1"}
      />
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {artwork}
      </g>
    </svg>
  );
}