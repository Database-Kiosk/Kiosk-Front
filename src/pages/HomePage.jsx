import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchTable } from '../api/tableApi.js';
import './HomePage.css';

// Main page (/): customer order entry (table number) and admin login entry.
// The table number is checked with the server (GET /api/tables/:tableId) before moving to /order?table=N.
// QR / direct URL access to /order?table=N does not go through this page and is unchanged.

// fetchTable has no timeout of its own: the check is cancelled after this time.
const TABLE_CHECK_TIMEOUT_MS = 10000;

// Same rule as OrderLayout: digits only, no leading zero, so one table number has exactly one URL.
function parseTableNumber(value) {
  if (value === '') return { error: '테이블 번호를 입력해 주세요.' };
  const tableId = Number(value);
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(tableId)) {
    return { error: '테이블 번호는 0으로 시작하지 않는 숫자로 입력해 주세요. (예: 3)' };
  }
  return { tableId };
}

// Message for a failed table check.
function tableCheckErrorMessage(error, tableId, timedOut) {
  if (timedOut) return '응답 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요.';
  if (error.status === 404 || error.status === 400) {
    return `${tableId}번 테이블을 찾을 수 없습니다. 번호를 확인하거나 직원에게 문의해 주세요.`;
  }
  if (error.status || error.unexpectedResponse) {
    return '서버 오류로 테이블을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.';
  }
  return '서버에 연결할 수 없습니다. 네트워크 상태를 확인한 뒤 다시 시도해 주세요.';
}

function HomePage() {
  const navigate = useNavigate();
  const [tableInput, setTableInput] = useState('');
  const [error, setError] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const inputRef = useRef(null);
  // The table check in progress: { controller, timer, timedOut }, or null.
  const pendingRef = useRef(null);

  // Leaving the page cancels the check in progress and its timer.
  useEffect(() => () => {
    const pending = pendingRef.current;
    if (!pending) return;
    clearTimeout(pending.timer);
    pending.controller.abort();
    pendingRef.current = null;
  }, []);

  const handleChange = (event) => {
    if (pendingRef.current) return; // the number cannot change while it is being checked
    setTableInput(event.target.value);
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (pendingRef.current) return; // already checking

    const { tableId, error: inputError } = parseTableNumber(tableInput.trim());
    if (inputError) {
      setError(inputError);
      inputRef.current?.focus();
      return;
    }

    const controller = new AbortController();
    const pending = { controller, timer: null, timedOut: false };
    pending.timer = setTimeout(() => {
      pending.timedOut = true;
      controller.abort();
    }, TABLE_CHECK_TIMEOUT_MS);
    pendingRef.current = pending;
    setIsChecking(true);
    setError('');

    try {
      const table = await fetchTable(tableId, { signal: controller.signal });
      if (table?.table_id !== tableId) {
        // Unexpected response body: treated as a server error (same as useTable).
        const unexpected = new Error('Unexpected table response');
        unexpected.unexpectedResponse = true;
        throw unexpected;
      }
      clearTimeout(pending.timer);
      pendingRef.current = null;
      navigate(`/order?table=${tableId}`);
    } catch (checkError) {
      clearTimeout(pending.timer);
      // Cancelled because the page was left: nothing to show.
      if (controller.signal.aborted && !pending.timedOut) return;
      pendingRef.current = null;
      setIsChecking(false);
      setError(tableCheckErrorMessage(checkError, tableId, pending.timedOut));
      inputRef.current?.focus();
    }
  };

  return (
    <main className="home">
      <div className="home__inner">
        <header className="home__header">
          <div className="home__brand">
            <span className="home__logo" aria-hidden="true">K</span>
            Kiosk
          </div>
          <h1 className="home__title">테이블에서 바로 주문하세요</h1>
          <p className="home__description">
            테이블 번호를 입력하면 메뉴를 고르고 주문과 결제까지 한 번에 진행할 수 있습니다.
          </p>
        </header>

        <div className="home__grid">
          <section className="home-card home-card--order" aria-labelledby="home-order-title">
            <h2 id="home-order-title" className="home-card__title">고객 주문</h2>
            <p className="home-card__text">앉으신 자리의 테이블 번호를 입력해 주세요.</p>

            <form className="home-form" onSubmit={handleSubmit} noValidate aria-busy={isChecking}>
              <div className="home-field">
                <label className="home-field__label" htmlFor="home-table-number">테이블 번호</label>
                <input
                  ref={inputRef}
                  id="home-table-number"
                  className="home-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="예: 3"
                  value={tableInput}
                  onChange={handleChange}
                  readOnly={isChecking}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'home-table-number-error' : undefined}
                />
                {error && (
                  <p id="home-table-number-error" className="home-field__error" role="alert">{error}</p>
                )}
              </div>

              <button type="submit" className="home-btn home-btn--primary" disabled={isChecking}>
                {isChecking ? '테이블 확인 중…' : '주문 시작하기'}
              </button>
            </form>
          </section>

          <section className="home-card home-card--admin" aria-labelledby="home-admin-title">
            <h2 id="home-admin-title" className="home-card__title">관리자</h2>
            <p className="home-card__text">주문 현황, 테이블, 메뉴, 매출을 관리합니다.</p>
            <Link to="/admin/login" className="home-btn home-btn--secondary">관리자 로그인</Link>
          </section>
        </div>
      </div>
    </main>
  );
}

export default HomePage;
