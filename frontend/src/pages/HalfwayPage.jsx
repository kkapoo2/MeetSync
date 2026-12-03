import DepartureSearch from "../components/meeting/DepartureSearch.jsx";
import Button from "../components/common/Button.jsx";
import Icon from "../components/common/Icon.jsx";
import { people, placeCandidates } from "../data/mockData.js";
import { useMeeting } from "../state/MeetingContext.jsx";
import { useCallback, useState } from "react";
import { meetingRequest } from "../utils/meetingApi.js";
import NaverMeetingMap from "../components/meeting/NaverMeetingMap.jsx";

export default function HalfwayPage() {
  const { place, setPlace, notify, departures, setDepartures,meetingSession } = useMeeting();
  const [departure, setDeparture] = useState(null);
  const meetingId = meetingSession?.id;
  const token = meetingSession?.token;

  const searchPlaces = useCallback(
    (query, signal) =>
      meetingRequest(
        `/meetings/${meetingId}/locations/search?q=${encodeURIComponent(query)}`,
        { token, signal },
      ),
    [meetingId, token],
  );
  return (
    <>
      <div className="tool-heading">
        <span className="feature-icon blue">
          <Icon name="pin" size={25} />
        </span>
        <div>
          <h2>모두에게 공평한 만남의 장소</h2>
          <p>단순한 중간 지점이 아닌, 각자의 이동 부담을 고려해요. · 예시 데이터</p>
        </div>
      </div>
      <div className="location-layout">
                <NaverMeetingMap
          locations={
            departure && departure.meetingId === meetingId
              ? [departure.place]
              : []
          }
        />
        <aside className="panel departure-panel">
          <h3>어디서 출발하시나요?</h3>
          <p>장소를 검색하고 아래 후보에서 출발지를 선택해 주세요.</p>
                    {meetingSession ? (
            <DepartureSearch
              key={meetingId}
              person={{ name: "나", initials: "나", color: "#dfe6fc" }}
              value={departure && departure.meetingId === meetingId ? departure.place.name : ""}
              searchPlaces={searchPlaces}
              onSelect={(place) => setDeparture({ meetingId, place })}
              />
            ) : (
              people.map((person) => (
                <DepartureSearch
                  key={person.name}
                  person={person}
                  value={departures[person.name]}
                  onSelect={(value) =>
                    setDepartures((current) => ({ ...current, [person.name]: value }))
                  }
                />
              ))
            )}
          <Button
            className="button primary"
            onClick={() =>
              notify("예시 위치를 기준으로 추천했어요. 실제 경로 분석은 지도 API 연결이 필요해요.")
            }
          >
            <Icon name="spark" size={16} /> 만남 장소 추천받기
          </Button>
        </aside>
      </div>
      <div className="places-grid">
        {placeCandidates.map((p, i) => (
          <button
            className={`panel place-option ${place === p ? "selected-place" : ""}`}
            key={p}
            onClick={() => setPlace(p)}
          >
            <span className="small-tag">{i === 0 ? "BEST · 가장 공평해요" : `추천 ${i + 1}`}</span>
            <h3>
              {p}
              <Icon name="pin" size={19} />
            </h3>
            <p>
              평균 {24 + i * 4}분 · 최대 이동 시간 {28 + i * 7}분
            </p>
            <div className="travel-bars">
              {people.map((person) => (
                <div key={person.name}>
                  <span>{person.name}</span>
                  <i style={{ width: `${person.time * 2 + i * 8}%` }} />
                  <small>{person.time + i * 4}분</small>
                </div>
              ))}
            </div>
            <span className="feature-link">
              {place === p ? "선택된 만남 장소" : "이 장소 선택하기"}
              <Icon name={place === p ? "check" : "arrow"} size={15} />
            </span>
          </button>
        ))}
      </div>
      <div className="insight">
        <Icon name="spark" />
        <p>
          <b>왜 성수역인가요?</b> 모두의 이동 시간이 18~28분으로, 가장 먼 친구도 30분 안에 도착해요.
          개인별 이동 시간 차이가 가장 작아 모두에게 공평한 곳이에요.
        </p>
      </div>
    </>
  );
}
