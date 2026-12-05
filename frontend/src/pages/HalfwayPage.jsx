import { useCallback, useEffect, useState } from "react";
import NaverMeetingMap from "../components/meeting/NaverMeetingMap.jsx";
import DepartureSearch from "../components/meeting/DepartureSearch.jsx";
import Button from "../components/common/Button.jsx";
import Icon from "../components/common/Icon.jsx";
import { people, placeCandidates } from "../data/mockData.js";
import { useMeeting } from "../state/MeetingContext.jsx";
import { meetingRequest } from "../utils/meetingApi.js";

export default function HalfwayPage({
  members = [],
  readOnly = false,
  confirmation = null,
}) {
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
  const [recommendations, setRecommendations] = useState([]);
  const [selectedRecommendation, setSelectedRecommendation] = useState(null);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);
  const [recommendationError, setRecommendationError] = useState("");
  const [hasRequested, setHasRequested] = useState(false);
  const [loadingSavedRecommendations, setLoadingSavedRecommendations] =
    useState(false);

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

  const loadSavedRecommendations = useCallback(
    async (signal) => {
      if (!meetingId || !token) return;

      const data = await meetingRequest(
        `/meetings/${meetingId}/locations/recommend`,
        {
          method: "GET",
          token,
          signal,
        }
      );

      if (signal?.aborted) return;

      const items = data?.recommendations ?? [];

      setRecommendations(items);
      setHasRequested(items.length > 0);

      setSelectedRecommendation((previous) => {
        return (
          items.find(
            (item) =>
              item.place_name === previous?.place_name &&
              item.latitude === previous?.latitude &&
              item.longitude === previous?.longitude
          ) ??
          items[0] ??
          null
        );
      });
    },
    [meetingId, token]
  );

  useEffect(() => {
    if (!readOnly || !confirmation || !recommendations.length) {
      return;
    }

    const confirmedCandidate = recommendations.find(
      (candidate) =>
        candidate.place_name === confirmation.place_name &&
        Math.abs(
          Number(candidate.latitude) -
          Number(confirmation.latitude)
        ) < 0.000001 &&
        Math.abs(
          Number(candidate.longitude) -
          Number(confirmation.longitude)
        ) < 0.000001
    );

    if (confirmedCandidate) {
      setSelectedRecommendation(confirmedCandidate);
    }
  }, [
    readOnly,
    confirmation?.place_name,
    confirmation?.latitude,
    confirmation?.longitude,
    recommendations,
  ]);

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

  useEffect(() => {
    if (!meetingId || !token) return;

    const controller = new AbortController();

    setLoadingSavedRecommendations(true);
    setRecommendationError("");

    loadSavedRecommendations(controller.signal)
      .catch((error) => {
        if (!controller.signal.aborted) {
          setRecommendationError(error.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingSavedRecommendations(false);
        }
      });

    return () => controller.abort();
  }, [meetingId, token, loadSavedRecommendations]);

  useEffect(() => {
    if (!meetingId || !token) return;

    setPlace(selectedRecommendation?.place_name ?? "");
  }, [meetingId, token, selectedRecommendation, setPlace]);

  const searchPlaces = useCallback(
    (query, signal) =>
      meetingRequest(
        `/meetings/${meetingId}/locations/search?q=${encodeURIComponent(query)}`,
        { token, signal },
      ),
    [meetingId, token],
  );


  async function selectDeparture(result) {
    if (readOnly) return;
    if (
      !meetingId ||
      !token ||
      savingDeparture ||
      loadingRecommendations ||
      loadingSavedRecommendations ||
      loadingLocations
    ) return;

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
      setRecommendations([]);
      setSelectedRecommendation(null);
      setRecommendationError("");
      setHasRequested(false);
      setPlace("");

      await loadLocations();
      await loadSavedRecommendations();

      notify("출발지가 저장되었어요.");
    } catch (error) {
      setLocationError(error.message);
      notify(error.message);
    } finally {
      setSavingDeparture(false);
    }
  }


  async function refreshHalfway() {
    if (
      loadingLocations ||
      loadingRecommendations ||
      loadingSavedRecommendations ||
      savingDeparture
    ) return;

    setLoadingLocations(true);
    setLoadingSavedRecommendations(true);
    setLocationError("");
    setRecommendationError("");

    try {
      await loadLocations();
      await loadSavedRecommendations();
    } catch (error) {
      setLocationError(error.message);
    } finally {
      setLoadingLocations(false);
      setLoadingSavedRecommendations(false);
    }
  }

  async function requestRecommendations() {
    if (readOnly) return;
    if (!meetingSession) {
      notify("예시 출발지를 기준으로 추천 장소를 표시했어요.");
      return;
    }

    if (
      !meetingId ||
      !token ||
      loadingRecommendations ||
      loadingSavedRecommendations ||
      loadingLocations ||
      savingDeparture
    ) return;

    if (!allSubmitted) {
      notify("모든 참여자가 출발지를 등록해야 해요.");
      return;
    }

    setLoadingRecommendations(true);
    setRecommendationError("");
    setRecommendations([]);
    setSelectedRecommendation(null);
    setPlace("");
    setHasRequested(false);

    try {
      const data = await meetingRequest(
        `/meetings/${meetingId}/locations/recommend`,
        {
          method: "POST",
          token,
        }
      );

      const items = data.recommendations ?? [];

      setRecommendations(items);
      setHasRequested(true);

      if (items.length > 0) {
        setSelectedRecommendation(items[0]);
        setPlace(items[0].place_name);

        notify("만남 장소 추천이 완료되었어요.");
      } else {
        notify("조건에 맞는 추천 장소를 찾지 못했어요.");
      }
    } catch (error) {
      setRecommendationError(error.message);
      notify(error.message);
    } finally {
      setLoadingRecommendations(false);
    }
  }

  function selectRecommendation(candidate) {
    setSelectedRecommendation(candidate);
    setPlace(candidate.place_name);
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
            destination={selectedRecommendation}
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
                  readOnly ||
                  !token ||
                  savingDeparture ||
                  loadingLocations ||
                  loadingRecommendations ||
                  loadingSavedRecommendations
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


              <Button
                className="button secondary"
                onClick={refreshHalfway}
                disabled={
                  loadingLocations ||
                  loadingRecommendations ||
                  loadingSavedRecommendations ||
                  savingDeparture
                }
              >
                {loadingLocations || loadingSavedRecommendations
                  ? "출발지 현황 확인 중..."
                  : "출발지 현황 새로고침"}
              </Button>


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
            onClick={requestRecommendations}
            disabled={
              readOnly ||
              Boolean(meetingSession) &&
              (
                !token ||
                !allSubmitted ||
                loadingLocations ||
                savingDeparture ||
                loadingRecommendations ||
                loadingSavedRecommendations
              )
            }
          >
            <Icon name="spark" size={16} />

            {readOnly
              ? "만남 장소 확정 완료"
              : loadingRecommendations
                ? "만남 장소를 분석하고 있어요..."
                : "만남 장소 추천받기"}
          </Button>

          {meetingSession && !allSubmitted && !loadingLocations && (
            <p className="input-hint">
              {memberCount < 2
                ? "최소 2명의 참여자가 필요해요."
                : "모든 참여자가 출발지를 등록하면 추천받을 수 있어요."}
            </p>
          )}

          {recommendationError && (
            <p role="alert" style={{ color: "#dc2626" }}>
              {recommendationError}
            </p>
          )}
        </aside>
      </div>

      {!meetingSession && (
        <>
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
      )}

      {meetingSession && (
        <>

          {loadingRecommendations && (
            <div className="halfway-guide" role="status">
              <span className="halfway-guide-icon halfway-guide-loading">
                <Icon name="spark" size={25} />
              </span>

              <div className="halfway-guide-content">
                <span className="halfway-guide-label">
                  HALFWAY · AI RECOMMENDATION
                </span>

                <h3>모두에게 공평한 장소를 찾고 있어요.</h3>

                <p>
                  참여자별 대중교통 이동 시간을 비교하고
                  AI 추천 이유를 생성하고 있어요.
                </p>
              </div>
            </div>
          )}

          {loadingSavedRecommendations && !loadingRecommendations && (
            <div className="halfway-guide" role="status">
              <span className="halfway-guide-icon halfway-guide-loading">
                <Icon name="pin" size={25} />
              </span>

              <div className="halfway-guide-content">
                <span className="halfway-guide-label">
                  HALFWAY · SAVED RESULTS
                </span>

                <h3>우리의 만남 장소를 불러오고 있어요.</h3>

                <p>
                  이전에 추천받은 장소가 있는지 확인하고 있어요.
                </p>
              </div>
            </div>
          )}

          {!loadingRecommendations &&
            !loadingSavedRecommendations &&
            !hasRequested &&
            !recommendationError && (
              <div className="halfway-guide">
                <span className="halfway-guide-icon">
                  <Icon
                    name={allSubmitted ? "spark" : "pin"}
                    size={25}
                  />
                </span>

                <div className="halfway-guide-content">
                  <span className="halfway-guide-label">
                    HALFWAY · MEET IN THE MIDDLE
                  </span>

                  <h3>
                    {allSubmitted
                      ? "모든 출발지가 모였어요!"
                      : "친구들의 출발지를 기다리고 있어요."}
                  </h3>

                  <p>
                    {allSubmitted
                      ? "만남 장소 추천받기 버튼을 눌러 우리 모두에게 공평한 장소를 찾아보세요."
                      : "모든 친구가 출발지를 등록하면 공평한 만남 장소를 추천해 드려요."}
                  </p>
                </div>
              </div>
            )}


          {hasRequested &&
            !loadingRecommendations &&
            !loadingSavedRecommendations &&
            recommendations.length === 0 && (
              <div className="panel">
                <h3>추천 장소를 찾지 못했어요.</h3>
                <p>
                  출발지를 확인한 후 다시 추천받아 보세요.
                </p>
              </div>
            )}

          <div className="places-grid">
            {!loadingSavedRecommendations &&
              recommendations.map((candidate) => {
                const isSelected =
                  selectedRecommendation?.rank === candidate.rank;
                const isConfirmedPlace =
                  readOnly &&
                  Boolean(confirmation) &&
                  candidate.place_name === confirmation.place_name &&
                  Math.abs(
                    Number(candidate.latitude) -
                    Number(confirmation.latitude)
                  ) < 0.000001 &&
                  Math.abs(
                    Number(candidate.longitude) -
                    Number(confirmation.longitude)
                  ) < 0.000001;
                return (
                  <button
                    type="button"
                    className={`panel place-option ${isSelected ? "selected-place" : ""
                      }`}
                    key={candidate.rank}
                    onClick={() => selectRecommendation(candidate)}
                  >
                    <span
                      className={`small-tag ${isConfirmedPlace ? "confirmed-place-tag" : ""
                        }`}
                    >
                      {isConfirmedPlace
                        ? "최종 확정 장소"
                        : candidate.rank === 1
                          ? "가장 공평해요"
                          : `추천 ${candidate.rank}위`}
                    </span>

                    <h3>
                      {candidate.place_name}
                      <Icon name="pin" size={19} />
                    </h3>

                    <p>{candidate.address}</p>

                    <p>
                      평균 {candidate.average_minutes}분 ·
                      최대 이동 시간 {candidate.max_minutes}분
                    </p>

                    <div className="travel-bars">
                      {candidate.travel_times.map((person) => (
                        <div key={person.member_id}>
                          <span>{person.nickname}</span>

                          <i
                            style={{
                              width: `${(person.minutes /
                                Math.max(candidate.max_minutes, 1)) *
                                100
                                }%`,
                            }}
                          />

                          <small>{person.minutes}분</small>
                        </div>
                      ))}
                    </div>

                    <span className="feature-link">
                      {readOnly
                        ? isSelected
                          ? "현재 확인 중인 장소"
                          : "장소 정보 확인하기"
                        : isSelected
                          ? "선택된 만남 장소"
                          : "이 장소 선택하기"}

                      <Icon
                        name={isSelected ? "check" : "arrow"}
                        size={15}
                      />
                    </span>
                  </button>
                );
              })}
          </div>

          {selectedRecommendation &&
            !loadingSavedRecommendations && (
              <div className="insight">
                <Icon name="spark" />
                <p>
                  <b>
                    왜 {selectedRecommendation.place_name}인가요?
                  </b>{" "}
                  {selectedRecommendation.ai_reason ??
                    `평균 이동 시간은 ${selectedRecommendation.average_minutes
                    }분이며, 참여자 간 이동 시간 차이는 ${selectedRecommendation.max_minutes -
                    selectedRecommendation.min_minutes
                    }분이에요.`}
                </p>
              </div>
            )}
        </>
      )}

    </>
  );
}