import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import './PendingOrderNotice.css';

// Shown on the confirm and payment pages while a previous order request is running ('in-flight')
// or its result is unknown ('uncertain'). Payment stays blocked until the status is 'none'.
// For 'uncertain', the customer is sent to the order history (server data of the current session) and
// must tick the checkbox and press the button (two explicit actions) to order again. That only records
// the customer's own statement; it is not a server-side check.
function PendingOrderNotice({ status, onAcknowledge, historyPath }) {
  const [checked, setChecked] = useState(false);
  const checkboxId = useId();

  if (status === 'in-flight') {
    return (
      <div className="pending-order" role="status">
        <p className="pending-order__text">이전 주문을 처리하고 있습니다. 잠시만 기다려 주세요.</p>
      </div>
    );
  }

  if (status !== 'uncertain') return null;

  return (
    <div className="pending-order pending-order--uncertain" role="alert">
      <p className="pending-order__text">
        이전 주문의 접수 여부를 확인하지 못했습니다. 주문 내역에서 이전 주문이 있는지 먼저 확인해 주세요.
        주문 내역에 있다면 이미 접수된 주문이므로 다시 주문하지 마세요.
      </p>
      {historyPath && (
        <Link className="order-btn order-btn--secondary pending-order__button" to={historyPath}>
          주문 내역 확인
        </Link>
      )}

      <div className="pending-order__confirm">
        <input
          id={checkboxId}
          type="checkbox"
          checked={checked}
          onChange={(event) => setChecked(event.target.checked)}
        />
        <label htmlFor={checkboxId}>주문 내역 또는 직원을 통해 이전 주문이 접수되지 않은 것을 확인했습니다.</label>
      </div>
      <button
        type="button"
        className="order-btn order-btn--secondary pending-order__button"
        onClick={onAcknowledge}
        disabled={!checked}
      >
        확인했습니다. 다시 주문하기
      </button>
    </div>
  );
}

export default PendingOrderNotice;
