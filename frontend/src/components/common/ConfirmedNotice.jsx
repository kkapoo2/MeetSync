import Icon from "./Icon.jsx";
import "../../styles/confirmed-notice.css";

export default function ConfirmedNotice() {
    return (
        <div className="confirmed-notice" role="status">
            <span className="confirmed-notice-icon">
                <Icon name="check" size={22} />
            </span>

            <div>
                <strong>우리의 약속이 확정되었어요!</strong>

                <p>
                    확정된 약속은 변경할 수 없어요.
                    함께 모은 선택 결과를 확인해 보세요.
                </p>
            </div>
        </div>
    );
}
