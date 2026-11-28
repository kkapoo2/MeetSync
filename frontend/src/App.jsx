import { MeetingProvider, useMeeting } from "./state/MeetingContext.jsx";
import Header from "./components/layout/Header.jsx";
import Footer from "./components/layout/Footer.jsx";
import MeetingModal from "./components/meeting/MeetingModal.jsx";
import Toast from "./components/common/Toast.jsx";
import LandingPage from "./pages/LandingPage.jsx";
import WorkspacePage from "./pages/WorkspacePage.jsx";
import StartMeetingPage from "./pages/StartMeetingPage.jsx";

function AppContent() {
  const { view } = useMeeting();
  return (
    <div className="app">
      <Header />
      {view === "landing" ? (
        <LandingPage />
      ) : view === "start" ? (
        <StartMeetingPage />
      ) : (
        <WorkspacePage />
      )}
      <Footer />
      <MeetingModal />
      <Toast />
    </div>
  );
}
export default function App() {
  return (
    <MeetingProvider>
      <AppContent />
    </MeetingProvider>
  );
}
