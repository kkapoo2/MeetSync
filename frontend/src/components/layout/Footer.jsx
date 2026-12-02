import Icon from "../../components/common/Icon.jsx";
import { useMeeting } from "../../state/MeetingContext.jsx";
import Logo from "../common/Logo.jsx";
export default function Footer() {
  const { setView } = useMeeting();
  return (
    <footer className="site-footer section-shell">
      <div>
        <button
          className="logo-button"
          onClick={() => {
            setView("landing");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          <Logo />
        </button>
        <span>약속 잡기의 모든 것을 한 번에.</span>
      </div>
      <p>© 2026 MeetSync. Made for better together.</p>
      <a href="mailto:hello@meetsync.example">
        문의하기 <Icon name="arrow" size={13} />
      </a>
    </footer>
  );
}
