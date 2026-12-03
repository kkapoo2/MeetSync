import { useRef, useState } from "react";
import Button from "../common/Button.jsx";
import Icon from "../common/Icon.jsx";
import Logo from "../common/Logo.jsx";
import { useMeeting } from "../../state/MeetingContext.jsx";
import { meetingRequest } from "../../utils/meetingApi.js";

export default function Header() {
  const {
    meetingSession,
    setMeetingSession,
    setCode,
    setView,
    openStart,
    mobileMenu,
    setMobileMenu,
    notify,
    group,
  } = useMeeting();

  const deleteDialog = useRef(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const canDeleteMeeting = Boolean(meetingSession?.id && meetingSession?.token);

  function openDeleteDialog() {
    setDeleteError("");
    deleteDialog.current.showModal();
  }

  async function deleteMeeting() {
    if (!canDeleteMeeting || deleting) return;

    setDeleteError("");
    setDeleting(true);

    try {
      await meetingRequest(`/meetings/${meetingSession.id}`, {
        method: "DELETE",
        token: meetingSession.token,
      });

      const url = new URL(window.location.href);
      url.searchParams.delete("invite");
      window.history.replaceState(window.history.state, "", url);

      deleteDialog.current.close();
      setMeetingSession(null);
      setCode("");
      setView("landing");
      notify("모임을 삭제했어요.");
    } catch (error) {
      setDeleteError(error.message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <header className="site-header">
      <div className="nav-shell">
        <button
          className="logo-button"
          onClick={() => {
            setView("landing");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          aria-label="MeetSync 홈"
        >
          <Logo />
        </button>

        <nav className={mobileMenu ? "nav-links mobile-open" : "nav-links"}>
          <a
            href="#features"
            onClick={() => {
              setView("landing");
              setMobileMenu(false);
            }}
          >
            서비스 소개
          </a>

          <a
            href="#how-it-works"
            onClick={() => {
              setView("landing");
              setMobileMenu(false);
            }}
          >
            이용 방법
          </a>
        </nav>

        <div className="nav-actions">
          <button className="join-button" onClick={() => openStart("join")}>
            초대 코드로 참여
          </button>

          {canDeleteMeeting ? (
            <Button
              className="button primary nav-cta"
              onClick={openDeleteDialog}
              aria-haspopup="dialog"
            >
              모임 삭제하기
            </Button>
          ) : (
            <Button
              className="button primary nav-cta"
              onClick={() => openStart("create")}
            >
              모임 만들기
            </Button>
          )}

          <button
            className="mobile-menu"
            aria-label="메뉴 열기"
            onClick={() => setMobileMenu(!mobileMenu)}
          >
            <Icon name="menu" />
          </button>
        </div>
      </div>

      <dialog
        ref={deleteDialog}
        className="modal delete-meeting-dialog"
        aria-labelledby="delete-meeting-title"
        aria-describedby="delete-meeting-description"
        onCancel={(event) => {
          if (deleting) event.preventDefault();
        }}
      >
        <span className="feature-icon delete-meeting-icon" aria-hidden="true">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" />
          </svg>
        </span>

        <h2 id="delete-meeting-title">모임을 삭제할까요?</h2>
        <p id="delete-meeting-description">
          <strong>{group}</strong> 모임과 등록된 정보가 삭제돼요.
          삭제하면 복구할 수 없어요.
        </p>

        {deleteError && (
          <p className="delete-meeting-error" role="alert">
            {deleteError}
          </p>
        )}

        <div className="delete-meeting-actions">
          <Button
            className="secondary"
            autoFocus
            disabled={deleting}
            onClick={() => deleteDialog.current.close()}
          >
            취소
          </Button>

          <Button
            className="delete-meeting-confirm"
            disabled={deleting}
            onClick={deleteMeeting}
          >
            {deleting ? "삭제 중…" : "모임 삭제"}
          </Button>
        </div>
      </dialog>
    </header>
  );
}