// Mock search catalog. Replace this data source with a map search API later.
export const departurePlaces = [
  {
    id: "hongik",
    name: "홍대입구역",
    address: "서울 마포구 양화로 160",
    detail: "2호선 · 공항철도 · 경의중앙선",
    keywords: "홍대 연남동",
  },
  {
    id: "gangnam",
    name: "강남역",
    address: "서울 강남구 강남대로 396",
    detail: "2호선 · 신분당선",
    keywords: "강남 역삼",
  },
  {
    id: "wangsimni",
    name: "왕십리역",
    address: "서울 성동구 왕십리광장로 17",
    detail: "2호선 · 5호선 · 경의중앙선 · 수인분당선",
    keywords: "왕십리 성동",
  },
  {
    id: "seoul",
    name: "서울역",
    address: "서울 중구 한강대로 405",
    detail: "1호선 · 4호선 · 공항철도 · KTX",
    keywords: "서울 용산 기차",
  },
  {
    id: "konkuk",
    name: "건대입구역",
    address: "서울 광진구 아차산로 243",
    detail: "2호선 · 7호선",
    keywords: "건대 자양동",
  },
  {
    id: "seongsu",
    name: "성수역",
    address: "서울 성동구 아차산로 100",
    detail: "2호선",
    keywords: "성수 성동",
  },
  {
    id: "hapjeong",
    name: "합정역",
    address: "서울 마포구 양화로 55",
    detail: "2호선 · 6호선",
    keywords: "합정 마포",
  },
  {
    id: "jamsil",
    name: "잠실역",
    address: "서울 송파구 올림픽로 265",
    detail: "2호선 · 8호선",
    keywords: "잠실 송파",
  },
  {
    id: "sadang",
    name: "사당역",
    address: "서울 동작구 남부순환로 2089",
    detail: "2호선 · 4호선",
    keywords: "사당 동작",
  },
  {
    id: "sinchon",
    name: "신촌역",
    address: "서울 마포구 신촌로 90",
    detail: "2호선",
    keywords: "신촌 서대문",
  },
  {
    id: "yeouido",
    name: "여의도역",
    address: "서울 영등포구 의사당대로 101",
    detail: "5호선 · 9호선",
    keywords: "여의도 영등포",
  },
  {
    id: "jongno",
    name: "종로3가역",
    address: "서울 종로구 종로 129",
    detail: "1호선 · 3호선 · 5호선",
    keywords: "종로 익선동",
  },
];

export function searchDeparturePlaces(query) {
  const normalize = (text) => text.replace(/\s+/g, "").toLowerCase();
  const term = normalize(query);
  return departurePlaces
    .filter((place) => normalize(`${place.name} ${place.address} ${place.keywords}`).includes(term))
    .slice(0, 5);
}
