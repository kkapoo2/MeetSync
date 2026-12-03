const foodIcons = {
  italian: {
    label: "이탈리안",
    artwork: (
      <>
        <path d="M16 21c7-5 17-5 24 0L28 42 16 21Z" />
        <path d="M19 26c5-4 13-4 18 0" />
        <circle cx="24" cy="28" r="1.6" />
        <circle cx="32" cy="28" r="1.6" />
        <circle cx="28" cy="34" r="1.6" />
      </>
    ),
  },
  korean: {
    label: "한식",
    artwork: (
      <>
        <ellipse cx="28" cy="26" rx="15" ry="8.5" />
        <path d="M13 26c0 8 6 14 15 14s15-6 15-14M23 40h10" />
        <path d="M24 23c1-2 5-3 7-1 2 0 4 2 3 4-1 3-8 4-11 1-1-1-1-3 1-4Z" />
        <circle cx="28" cy="25" r="1.5" />
        <path d="m18 24 3 1m-4 3 4 1m15-6 3 1m-3 4 3-1" />
      </>
    ),
  },
  japanese: {
    label: "일식",
    artwork: (
      <>
        <path d="M13 30c1-6 8-12 17-12 6 0 11 4 13 8 1 2-1 4-4 4-5-1-9 2-13 2-5 0-9 2-12 1-1 0-2-1-1-3Z" />
        <path d="M17 33v2c0 3 3 4 5 3 2 2 5 2 7 0 3 1 6 0 7-2 3 0 4-2 4-4v-2" />
        <path d="M29 18c-5 3-9 8-11 14m18-12c-5 3-9 7-11 12m15-9c-3 2-6 4-8 7" />
      </>
    ),
  },
  chinese: {
    label: "중식",
    artwork: (
      <>
        <path d="M28 15c3 0 3 4 7 6 6 3 9 7 9 12 0 6-6 8-16 8s-16-2-16-8c0-5 3-9 9-12 4-2 4-6 7-6Z" />
        <path d="M25 22c-3 2-5 6-6 10m9-10c1 5 1 10-1 14m4-14c1 4 4 7 7 9" />
      </>
    ),
  },
};

export function FoodCategoryIcon({ category, selected = false, size = 44 }) {
  const icon = foodIcons[category];
  if (!icon) return null;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      role="img"
      aria-label={icon.label}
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
        stroke={selected ? "#9A79BE" : "#BE8F68"}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {icon.artwork}
      </g>
    </svg>
  );
}