import TextInput from "../common/TextInput.jsx";
import Button from "../common/Button.jsx";
import Icon from "../../components/common/Icon.jsx";
import { useMeeting } from "../../state/MeetingContext.jsx";
export default function MeetingModal({ inviteQrSrc = "" }) {
  const { modal, setModal, group, setGroup, code, setCode, notify, openDemo, copy, meetingSession, } = useMeeting();
  return (
    modal && (
      <div className="modal-backdrop" onClick={() => setModal(null)}>
        <section
          className="modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          onClick={(e) => e.stopPropagation()}
        >
          <button className="close-button" aria-label="닫기" onClick={() => setModal(null)}>
            <Icon name="close" />
          </button>
          <span className="feature-icon purple">
            <Icon
              name={modal === "complete" ? "check" : modal === "join" ? "users" : "calendar"}
              size={27}
            />
          </span>
          <h2 id="modal-title">
            {modal === "create"
              ? "어떤 만남을 준비하고 있나요?"
              : modal === "join"
                ? "친구들이 기다리고 있어요."
                : "우리만의 약속 공간이 생겼어요!"}
          </h2>
          <p>
            {modal === "create"
              ? "이름 하나로 시작하는, 우리 모두의 즐거운 약속."
              : modal === "join"
                ? "친구에게 받은 6자리 초대 코드를 입력해 주세요."
                : "링크를 공유하고 친구들과 함께 약속을 완성해요."}
          </p>
          {modal === "create" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setModal("complete");
              }}
            >
              <label className="form-label" htmlFor="group-name">
                모임 이름
              </label>
              <TextInput
                id="group-name"
                className="form-input"
                placeholder="예: 오랜만에 우리 만나요"
                value={group}
                onChange={(e) => setGroup(e.target.value)}
                required
                maxLength={32}
                autoFocus
              />
              <span className="input-hint">우리 모임을 표현하는 이름을 지어주세요.</span>
              <Button className="button primary" type="submit">
                모임 만들기 <Icon name="arrow" size={17} />
              </Button>
              <span className="modal-footnote">회원가입 없이, 지금 바로 시작해요.</span>
            </form>
          ) : modal === "join" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (code.toUpperCase() === "MEET24") {
                  setModal(null);
                  openDemo();
                  notify("모임에 참여했어요. 반가워요!");
                } else notify("체험용 초대 코드 MEET24를 입력해 주세요.");
              }}
            >
              <label className="form-label" htmlFor="invite-code">
                초대 코드
              </label>
              <TextInput
                id="invite-code"
                className="form-input code-input"
                placeholder="MEET24"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                required
                minLength={6}
                maxLength={6}
                autoFocus
              />
              <span className="input-hint">체험용 초대 코드: MEET24</span>
              <Button className="button primary" type="submit">
                모임 참여하기 <Icon name="arrow" size={17} />
              </Button>
            </form>
          ) : (
            <>
              <div className="invite-code-box">
                <span>우리 모임 초대 코드</span>
                <strong>{meetingSession?.inviteCode ?? "MEET24"}</strong>
                <button onClick={copy} aria-label="초대 링크 복사">
                  <Icon name="copy" size={19} />
                </button>
              </div>
              <div className="qr-placeholder">
                <div className="invite-qr-slot">
                  {inviteQrSrc ? (
                    <img src={inviteQrSrc} alt="모임 참여용 초대 QR 코드" />
                  ) : (
                    <div className="invite-qr-empty" aria-label="초대 QR 이미지가 들어갈 공간">
                      <Icon name="link" size={24} />
                      <span>QR 코드 영역</span>
                    </div>
                  )}
                </div>
                <div className="invite-qr-description">
                  <strong>QR 코드로 참여해요</strong>
                  <span>
                    {inviteQrSrc
                      ? "카메라로 스캔하면 바로 모임에 참여할 수 있어요."
                      : "초대 QR 이미지가 표시될 공간이에요."}
                  </span>
                </div>
              </div>
              <Button className="button secondary" onClick={copy}>
                <Icon name="link" size={17} /> 초대 링크 복사
              </Button>
              <Button
                className="button primary"
                onClick={() => {
                  setModal(null);
                  openDemo();
                }}
              >
                우리 모임으로 가기 <Icon name="arrow" size={17} />
              </Button>
            </>
          )}
        </section>
      </div>
    )
  );
}
