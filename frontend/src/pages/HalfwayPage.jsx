import { useCallback, useEffect, useState } from "react";
import NaverMeetingMap from "../components/meeting/NaverMeetingMap.jsx";
import DepartureSearch from "../components/meeting/DepartureSearch.jsx";
import Button from "../components/common/Button.jsx";
import Icon from "../components/common/Icon.jsx";
import { people, placeCandidates } from "../data/mockData.js";
import { useMeeting } from "../state/MeetingContext.jsx";
import { meetingRequest } from "../utils/meetingApi.js";

export default function HalfwayPage({ members = [] }) {
  const {
    meetingSession,
    nickname,
    place,
    setPlace,
    notify,
    departures,
    setDepartures,
  } = useMeeting();

  const [locationData, setLocationData] = useState(null);
  const [loadingLocations, setLoadingLocations] = useState(false);
  const [savingDeparture, setSavingDeparture] = useState(false);
  const [locationError, setLocationError] = useState("");

  const meetingId = meetingSession?.id;
  const token = meetingSession?.token;

  const memberLocations =
    locationData && locationData.meeting_id === meetingId
      ? locationData.locations
      : [];

  const selectedDeparture = memberLocations.find(
    (location) =>
      location.nickname === nickname && location.submitted
  );

  const submittedLocations = memberLocations.filter(
    (location) => location.submitted
  );

  const submittedCount = submittedLocations.length;
  const memberCount = memberLocations.length;

  const allSubmitted =
    memberCount >= 2 && submittedCount === memberCount;

  const currentMember = members.find((member) => member.nickname === nickname);
  const myName = currentMember?.nickname || nickname || "참가자";
  const myPerson = {
    name: myName,
    initials: currentMember?.initials ?? myName.slice(0, 1),
    color: currentMember?.color ?? "#dfe6fc",
  };
  const otherMembers = members.filter((member) => member.id !== currentMember?.id);

  const loadLocations = useCallback(
    async (signal) => {
      if (!meetingId || !token) return;

      const data = await meetingRequest(
        `/meetings/${meetingId}/locations`,
        { token, signal }
      );

      if (!signal?.aborted) {
        setLocationData(data);
      }

      return data;
    },
    [meetingId, token]
  );

  useEffect(() => {
    if (!meetingId || !token) return;

    const controller = new AbortController();

    setLoadingLocations(true);
    setLocationError("");

    loadLocations(controller.signal)
      .catch((error) => {
        if (!controller.signal.aborted) {
          setLocationError(error.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingLocations(false);
        }
      });

    return () => controller.abort();
  }, [meetingId, token, loadLocations]);

  const searchPlaces = useCallback(
    (query, signal) =>
      meetingRequest(
        `/meetings/${meetingId}/locations/search?q=${encodeURIComponent(query)}`,
        { token, signal },
      ),
    [meetingId, token],
  );


  async function selectDeparture(result) {
    if (!meetingId || !token || savingDeparture) return;

    setSavingDeparture(true);
    setLocationError("");

    try {
      await meetingRequest(
        `/meetings/${meetingId}/locations`,
        {
          method: "PUT",
          token,
          body: {
            place_name: result.place_name,
            address: result.address ?? "",
            latitude: Number(result.latitude),
            longitude: Number(result.longitude),
          },
        }
      );

      await loadLocations();

      notify("출발지가 저장되었어요.");
    } catch (error) {
      setLocationError(error.message);
      notify(error.message);
    } finally {
      setSavingDeparture(false);
    }
  }


  return (
    <>
      <div className="tool-heading">
        <span className="feature-icon blue">
          <Icon name="pin" size={25} />
        </span>
        <div>
          <h2>모두에게 공평한 만남의 장소</h2>
          <p>장소를 검색하고 각자의 출발지를 확인해요.</p>
        </div>
      </div>

      <div className="location-layout">
        {meetingSession ? (
          <NaverMeetingMap
            locations={submittedLocations}
          />
        ) : (
          <div className="large-map">
            <div className="river" />
            <div className="city-road city-road-one" />
            <div className="city-road city-road-two" />
            <div className="city-road city-road-three" />
            <span className="district district-one">종로구</span>
            <span className="district district-two">성동구</span>
            <span className="district district-three">강남구</span>
            <span className="river-label">한강</span>

            {people.map((person, index) => (
              <span
                key={person.name}
                className={`location-marker marker-${index}`}
                style={{ background: person.color }}
              >
                {person.initials}
                <small>{departures[person.name]}</small>
              </span>
            ))}

            <div className="recommended-marker">
              <span><Icon name="pin" size={28} /></span>
              <b>{place}</b>
              <small>추천 만남 장소</small>
            </div>

            <div className="map-disclaimer">
              <Icon name="pin" size={13} /> 이동 부담 비교를 위한 예시 지도
            </div>
          </div>
        )}

        <aside className="panel departure-panel">
          <h3>어디서 출발하시나요?</h3>
          <p>장소를 검색하고 아래 후보에서 출발지를 선택해 주세요.</p>

          {meetingSession ? (
            <>
              <DepartureSearch
                key={meetingId}
                person={myPerson}
                value={selectedDeparture?.place_name ?? ""}
                searchPlaces={searchPlaces}
                onSelect={selectDeparture}
                disabled={
                  !token ||
                  savingDeparture ||
                  loadingLocations
                }
              />

              {otherMembers.map((member) => {
                const location = memberLocations.find(
                  (item) => item.member_id === member.id
                );

                return (
                  <div className="departure-input" key={member.id}>
                    <span
                      className="person-avatar"
                      style={{ background: member.color }}
                    >
                      {member.initials ?? member.nickname.slice(0, 1)}
                    </span>

                    <span>{member.nickname}</span>

                    <small>
                      {location?.submitted
                        ? location.place_name
                        : "출발지 미등록"}
                    </small>
                  </div>
                );
              })}

              <p>
                출발지 등록 {submittedCount}/{memberCount}명
              </p>

              {loadingLocations && (
                <p>출발지를 불러오는 중이에요.</p>
              )}

              {savingDeparture && (
                <p>출발지를 저장하는 중이에요.</p>
              )}

              {locationError && (
                <p role="alert" style={{ color: "#dc2626" }}>
                  {locationError}
                </p>
              )}
            </>
          ) : (
            people.map((person) => (
              <DepartureSearch
                key={person.name}
                person={person}
                value={departures[person.name]}
                onSelect={(value) =>
                  setDepartures((current) => ({
                    ...current,
                    [person.name]: value,
                  }))
                }
              />
            ))
          )}

          <Button
            className="button primary"
            onClick={() =>
              notify(
                meetingSession
                  ? "만남 장소 추천은 출발지 저장과 경로 API 연결이 필요해요."
                  : "예시 출발지를 기준으로 추천 장소를 표시했어요.",
              )
            }
          >
            <Icon name="spark" size={16} /> 만남 장소 추천받기
          </Button>
        </aside>
      </div>

      <div className="places-grid">
        {placeCandidates.map((candidate, index) => (
          <button
            type="button"
            className={`panel place-option ${place === candidate ? "selected-place" : ""}`}
            key={candidate}
            onClick={() => setPlace(candidate)}
          >
            <span className="small-tag">
              {index === 0 ? "예시 · 가장 공평해요" : `예시 추천 ${index + 1}`}
            </span>
            <h3>
              {candidate}
              <Icon name="pin" size={19} />
            </h3>
            <p>평균 {24 + index * 4}분 · 최대 이동 시간 {28 + index * 7}분</p>

            <div className="travel-bars">
              {people.map((person) => (
                <div key={person.name}>
                  <span>{person.name}</span>
                  <i style={{ width: `${person.time * 2 + index * 8}%` }} />
                  <small>{person.time + index * 4}분</small>
                </div>
              ))}
            </div>

            <span className="feature-link">
              {place === candidate ? "선택된 만남 장소" : "이 장소 선택하기"}
              <Icon name={place === candidate ? "check" : "arrow"} size={15} />
            </span>
          </button>
        ))}
      </div>

      <div className="insight">
        <Icon name="spark" />
        <p>
          <b>왜 성수역인가요?</b> 예시에서는 모두의 이동 시간이 18~28분이라
          가장 먼 친구도 30분 안에 도착해요.
        </p>
      </div>
    </>
  );
}