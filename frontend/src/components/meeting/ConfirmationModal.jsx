import { useEffect, useState } from "react";
import Button from "../common/Button.jsx";
import Icon from "../common/Icon.jsx";
import { meetingRequest } from "../../utils/meetingApi.js";
import "../../styles/confirmation.css";

function formatTimeSlot(slot) {
    if (!slot) return "";

    const start = new Date(slot);

    if (Number.isNaN(start.getTime())) return "";

    const end = new Date(
        start.getTime() + 2 * 60 * 60 * 1000
    );

    const date = new Intl.DateTimeFormat("ko-KR", {
        timeZone: "Asia/Seoul",
        month: "long",
        day: "numeric",
        weekday: "long",
    }).format(start);

    const time = new Intl.DateTimeFormat("ko-KR", {
        timeZone: "Asia/Seoul",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    });

    return `${date} ${time.format(start)} ~ ${time.format(end)}`;
}

export default function ConfirmationModal({
    onClose,
    onConfirmed,
    enabledFeatures = [],
    meetingSession,
    dashboard,
}) {
    const useWhenWe = enabledFeatures.some(
        (feature) => feature.id === 1
    );

    const useHalfway = enabledFeatures.some(
        (feature) => feature.id === 2
    );

    const usePickTogether = enabledFeatures.some(
        (feature) => feature.id === 3
    );

    const meetingId = meetingSession?.id;
    const token = meetingSession?.token;

    const [timeOptions, setTimeOptions] = useState([]);
    const [placeOptions, setPlaceOptions] = useState([]);
    const [foodOptions, setFoodOptions] = useState([]);
    const [activityOptions, setActivityOptions] = useState([]);

    const [selectedTime, setSelectedTime] = useState("");
    const [selectedPlace, setSelectedPlace] = useState(null);
    const [selectedFood, setSelectedFood] = useState(null);
    const [selectedActivity, setSelectedActivity] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [saving, setSaving] = useState(false);
    const [submitError, setSubmitError] = useState("");

    const canSubmit =
        Boolean(meetingId && token) &&
        !loading &&
        !saving &&
        !error &&
        (!useWhenWe || Boolean(selectedTime)) &&
        (!useHalfway || Boolean(selectedPlace)) &&
        (!usePickTogether ||
            (selectedFood !== null && selectedActivity !== null));

    const startDate =
        dashboard?.meeting?.start_date ??
        meetingSession?.startDate ??
        new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Seoul",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }).format(new Date());

    //최종 확정에 필요한 추천 결과 조회
    useEffect(() => {
        if (!meetingId || !token) {
            setLoading(false);
            setError("모임 정보를 확인할 수 없어요.");
            return;
        }

        const controller = new AbortController();

        async function loadConfirmationOptions() {
            setLoading(true);
            setError("");

            try {
                const [schedule, halfway, vote] = await Promise.all([
                    useWhenWe
                        ? meetingRequest(
                            `/meetings/${meetingId}/availability?start_date=${startDate}`,
                            { token, signal: controller.signal }
                        )
                        : Promise.resolve(null),

                    useHalfway
                        ? meetingRequest(
                            `/meetings/${meetingId}/locations/recommend`,
                            { token, signal: controller.signal }
                        )
                        : Promise.resolve(null),

                    usePickTogether
                        ? meetingRequest(
                            `/meetings/${meetingId}/votes/result`,
                            { token, signal: controller.signal }
                        )
                        : Promise.resolve(null),
                ]);

                if (controller.signal.aborted) return;

                //WhenWe: 한 명 이상 선택한 시간 후보
                const times = (schedule?.slots ?? [])
                    .filter((slot) => slot.count > 0)
                    .sort(
                        (a, b) =>
                            b.count - a.count ||
                            new Date(a.slot_start) - new Date(b.slot_start)
                    );

                //Halfway: 추천 순위대로 정렬
                const places = [...(halfway?.recommendations ?? [])]
                    .sort((a, b) => a.rank - b.rank);

                //PickTogether: 실제 득표한 음식
                const foods = (vote?.food ?? [])
                    .filter((option) => option.vote_count > 0)
                    .sort(
                        (a, b) =>
                            b.vote_count - a.vote_count ||
                            a.option_id - b.option_id
                    );

                //PickTogether: 실제 득표한 활동
                const activities = (vote?.activity ?? [])
                    .filter((option) => option.vote_count > 0)
                    .sort(
                        (a, b) =>
                            b.vote_count - a.vote_count ||
                            a.option_id - b.option_id
                    );

                setTimeOptions(times);
                setPlaceOptions(places);
                setFoodOptions(foods);
                setActivityOptions(activities);

                //각 기능의 최우선 추천 결과를 기본 선택
                setSelectedTime(times[0]?.slot_start ?? "");
                setSelectedPlace(places[0] ?? null);
                setSelectedFood(foods[0]?.option_id ?? null);
                setSelectedActivity(activities[0]?.option_id ?? null);

            } catch (error) {
                if (!controller.signal.aborted) {
                    setError(error.message);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadConfirmationOptions();

        return () => controller.abort();

    }, [
        meetingId,
        token,
        startDate,
        useWhenWe,
        useHalfway,
        usePickTogether,
    ]);

    //ESC 키로 모달 닫기 및 배경 스크롤 방지
    useEffect(() => {
        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = "hidden";

        function handleKeyDown(event) {
            if (event.key === "Escape" && !saving) {
                onClose();
            }
        }

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;

            window.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [onClose, saving]);

    function handleClose() {
        if (!saving) {
            onClose();
        }
    }

    async function handleConfirm() {
        if (!canSubmit) return;

        setSaving(true);
        setSubmitError("");

        try {
            const payload = {};

            // WhenWe
            if (useWhenWe) {
                const start = new Date(selectedTime);

                const end = new Date(
                    start.getTime() + 2 * 60 * 60 * 1000
                );

                payload.start_at = start.toISOString();
                payload.end_at = end.toISOString();
            }

            // Halfway
            if (useHalfway) {
                payload.place_name = selectedPlace.place_name;
                payload.place_address = selectedPlace.address;
                payload.latitude = selectedPlace.latitude;
                payload.longitude = selectedPlace.longitude;
            }

            // PickTogether
            if (usePickTogether) {
                payload.food_option_id = selectedFood;
                payload.activity_option_id = selectedActivity;
            }

            const result = await meetingRequest(
                `/meetings/${meetingId}/confirm`,
                {
                    method: "POST",
                    token,
                    body: payload,
                }
            );

            onConfirmed(result);

        } catch (error) {
            setSubmitError(
                error.message || "약속을 확정하지 못했어요."
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <div
            className="confirmation-overlay"
            onClick={handleClose}
        >
            <section
                className="confirmation-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="confirmation-title"
                onClick={(event) => event.stopPropagation()}
            >
                {/* 모달 헤더 */}
                <header className="confirmation-header">
                    <span className="confirmation-header-icon">
                        <Icon name="calendar" size={27} />
                    </span>

                    <div className="confirmation-heading">
                        <span className="confirmation-eyebrow">
                            OUR FINAL PLAN
                        </span>

                        <h2 id="confirmation-title">
                            우리의 약속을 확정해요!
                        </h2>

                        <p>
                            함께 모은 선택으로 최종 약속을 정해 주세요.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="confirmation-close"
                        onClick={handleClose}
                        disabled={saving}
                        aria-label="확정 창 닫기"
                    />
                </header>

                {/* 선택 항목 */}
                <div className="confirmation-body">

                    {/* WhenWe */}
                    {useWhenWe && (
                        <section className="confirmation-section whenwe">
                            <div className="confirmation-section-heading">
                                <span className="confirmation-feature-icon">
                                    <Icon name="calendar" size={21} />
                                </span>

                                <div>
                                    <h3>WhenWe</h3>
                                    <p>우리 모두가 만나는 시간</p>
                                </div>
                            </div>


                            {loading ? (
                                <div className="confirmation-placeholder">
                                    가능한 시간을 불러오고 있어요.
                                </div>
                            ) : timeOptions.length === 0 ? (
                                <div className="confirmation-placeholder">
                                    선택할 수 있는 시간 후보가 없어요.
                                </div>
                            ) : (
                                <div className="confirmation-options">
                                    {timeOptions.map((slot, index) => (
                                        <label
                                            key={slot.slot_start}
                                            className={`confirmation-option ${selectedTime === slot.slot_start ? "selected" : ""
                                                }`}
                                        >
                                            <input
                                                type="radio"
                                                name="confirmation-time"
                                                checked={selectedTime === slot.slot_start}
                                                onChange={() => setSelectedTime(slot.slot_start)}
                                            />

                                            <div className="confirmation-option-content">
                                                <strong>
                                                    {formatTimeSlot(slot.slot_start)}
                                                </strong>

                                                <small>
                                                    {slot.count}/{dashboard?.member_count ?? 0}명 가능
                                                </small>
                                            </div>

                                            {index === 0 && (
                                                <span className="confirmation-recommend-tag">
                                                    추천
                                                </span>
                                            )}
                                        </label>
                                    ))}
                                </div>
                            )}

                        </section>
                    )}

                    {/* Halfway */}
                    {useHalfway && (
                        <section className="confirmation-section halfway">
                            <div className="confirmation-section-heading">
                                <span className="confirmation-feature-icon">
                                    <Icon name="pin" size={21} />
                                </span>

                                <div>
                                    <h3>Halfway</h3>
                                    <p>모두에게 공평한 만남의 장소</p>
                                </div>
                            </div>


                            {loading ? (
                                <div className="confirmation-placeholder">
                                    추천 장소를 불러오고 있어요.
                                </div>
                            ) : placeOptions.length === 0 ? (
                                <div className="confirmation-placeholder">
                                    Halfway에서 먼저 만남 장소를 추천받아 주세요.
                                </div>
                            ) : (
                                <div className="confirmation-options">
                                    {placeOptions.map((candidate) => (
                                        <label
                                            key={candidate.rank}
                                            className={`confirmation-option ${selectedPlace?.rank === candidate.rank
                                                ? "selected"
                                                : ""
                                                }`}
                                        >
                                            <input
                                                type="radio"
                                                name="confirmation-place"
                                                checked={selectedPlace?.rank === candidate.rank}
                                                onChange={() => setSelectedPlace(candidate)}
                                            />

                                            <div className="confirmation-option-content">
                                                <strong>{candidate.place_name}</strong>

                                                <small>
                                                    평균 {candidate.average_minutes}분 ·
                                                    최대 {candidate.max_minutes}분
                                                </small>
                                            </div>

                                            <span className="confirmation-recommend-tag">
                                                {candidate.rank === 1
                                                    ? "가장 공평해요"
                                                    : `추천 ${candidate.rank}위`}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            )}

                        </section>
                    )}

                    {/* PickTogether */}
                    {usePickTogether && (
                        <section className="confirmation-section picktogether">
                            <div className="confirmation-section-heading">
                                <span className="confirmation-feature-icon">
                                    <Icon name="heart" size={21} />
                                </span>

                                <div>
                                    <h3>PickTogether</h3>
                                    <p>함께 먹을 음식과 즐길 활동</p>
                                </div>
                            </div>


                            {loading ? (
                                <div className="confirmation-placeholder">
                                    투표 결과를 불러오고 있어요.
                                </div>
                            ) : (
                                <div className="confirmation-taste-grid">
                                    <div className="confirmation-taste-group">
                                        <label htmlFor="confirmation-food">
                                            함께 먹을 음식
                                        </label>

                                        <select
                                            id="confirmation-food"
                                            value={selectedFood ?? ""}
                                            onChange={(event) =>
                                                setSelectedFood(Number(event.target.value))
                                            }
                                            disabled={foodOptions.length === 0}
                                        >
                                            {foodOptions.length === 0 && (
                                                <option value="">음식 투표 결과 없음</option>
                                            )}

                                            {foodOptions.map((option) => (
                                                <option
                                                    key={option.option_id}
                                                    value={option.option_id}
                                                >
                                                    {option.name} · {option.vote_count}표
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="confirmation-taste-group">
                                        <label htmlFor="confirmation-activity">
                                            함께 할 활동
                                        </label>

                                        <select
                                            id="confirmation-activity"
                                            value={selectedActivity ?? ""}
                                            onChange={(event) =>
                                                setSelectedActivity(Number(event.target.value))
                                            }
                                            disabled={activityOptions.length === 0}
                                        >
                                            {activityOptions.length === 0 && (
                                                <option value="">활동 투표 결과 없음</option>
                                            )}

                                            {activityOptions.map((option) => (
                                                <option
                                                    key={option.option_id}
                                                    value={option.option_id}
                                                >
                                                    {option.name} · {option.vote_count}표
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            )}

                        </section>
                    )}
                    {error && (
                        <p className="confirmation-error" role="alert">
                            {error}
                        </p>
                    )}
                    {submitError && (
                        <p className="confirmation-error" role="alert">
                            {submitError}
                        </p>
                    )}
                    {/* 확정 안내 */}
                    <div className="confirmation-notice">
                        <Icon name="check" size={19} />

                        <p>
                            약속을 확정하면 모든 참여자에게 동일한 결과가
                            표시되며, 선택 내용을 변경할 수 없어요.
                        </p>
                    </div>
                </div>

                {/* 하단 버튼 */}

                <footer className="confirmation-footer">
                    <Button
                        className="button secondary"
                        onClick={handleClose}
                        disabled={saving}
                    >
                        다시 생각하기
                    </Button>

                    <Button
                        className="button primary"
                        disabled={!canSubmit}
                        onClick={handleConfirm}
                    >
                        {saving
                            ? "약속을 확정하고 있어요..."
                            : "우리의 약속 확정하기"}

                        <Icon name="check" size={17} />
                    </Button>
                </footer>
            </section>
        </div>
    );
}
