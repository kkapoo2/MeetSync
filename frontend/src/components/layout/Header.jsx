import Button from "../common/Button.jsx";
import Icon from "../../components/common/Icon.jsx";
import { useMeeting } from "../../state/MeetingContext.jsx";
import Logo from "../common/Logo.jsx";
export default function Header() {
  const { setView, openStart, mobileMenu, setMobileMenu } = useMeeting();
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
          <Button className="button primary nav-cta" onClick={() => openStart("create")}>
            모임 만들기 <Icon name="arrow" size={15} />
          </Button>
          <button
            className="mobile-menu"
            aria-label="메뉴 열기"
            onClick={() => setMobileMenu(!mobileMenu)}
          >
            <Icon name="menu" />
          </button>
        </div>
      </div>
    </header>
  );
}
