import Icon from "../../components/common/Icon.jsx";
import { useMeeting } from "../../state/MeetingContext.jsx";
export default function Toast() {
  const { toast } = useMeeting();
  return (
    toast && (
      <div className="toast" role="status">
        <Icon name="check" size={18} />
        {toast}
      </div>
    )
  );
}
