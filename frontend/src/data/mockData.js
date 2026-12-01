// Static presentation fixtures. Replace these with FastAPI response data when integrating.
export const scheduleCounts = [1, 2, 1, 4, 2, 2, 3, 1, 5, 2, 2, 2, 2, 5, 3, 1, 3, 2, 4, 2];
export const placeCandidates = ["성수역", "왕십리역", "건대입구역"];
export const people = [
  { name: "지민", color: "#e6d9ff", initials: "지", place: "홍대입구", time: 24 },
  { name: "수빈", color: "#ffdfca", initials: "수", place: "강남역", time: 28 },
  { name: "민준", color: "#d5e9e4", initials: "민", place: "왕십리역", time: 22 },
  { name: "유진", color: "#f7dce6", initials: "유", place: "서울역", time: 18 },
  { name: "나", color: "#dbe4ff", initials: "나", place: "건대입구", time: 26 },
];
export const features = [
  {
    id: 1,
    name: "WhenWe",
    setupLabel: "만날 시간",
    label: "시간 맞추기",
    title: "모두가 되는 시간, 한눈에.",
    desc: "일일이 물어볼 필요 없이, 가능한 시간을 모아\n우리 모두에게 딱 맞는 시간을 찾아요.",
    icon: "calendar",
    color: "purple",
  },
  {
    id: 2,
    name: "Halfway",
    setupLabel: "만날 장소",
    label: "중간 장소 찾기",
    title: "누구에게나 공평한 만남.",
    desc: "각자의 출발지와 이동 시간을 고려해\n모두의 발걸음이 가벼워지는 곳을 추천해요.",
    icon: "pin",
    color: "blue",
  },
  {
    id: 3,
    name: "PickTogether",
    setupLabel: "음식과 활동",
    label: "취향 모으기",
    title: "우리의 취향이 만나는 순간.",
    desc: "음식부터 활동까지, 함께 고르고 투표하며\n모두가 즐거운 하루를 완성해요.",
    icon: "heart",
    color: "peach",
  },
];
