import { useEffect } from 'react';
import { fetchTableOrders } from '../api/orderApi.js';
import { loadCart } from './useCart.js';
import { acknowledgePendingOrder, getPendingOrderStatus } from './usePendingOrder.js';

// Ties this device's customer data for a table (cart + "unconfirmed order" marker) to the table session
// it belongs to, so the next customer does not see the previous customer's data.
//
// sessionStorage "kiosk-session-table-{tableId}" = { session_id } (the bound session):
// - set from the order response (201 includes session_id), and
// - set to the current session when an unconfirmed order exists but no session is bound yet
//   (if that order was saved, it belongs to the session that is open now).
// On entering a customer page the current session (GET /api/tables/:tableId/orders → session_id) is read:
// - bound session ≠ current session (ended by "이용 완료", or replaced) → previous customer's data:
//   the cart items present when the check started are removed (items added while it ran stay),
//   the marker is cleared and the binding removed.
// - nothing bound (before the first order) → the cart is kept as it is.
// Limit: a cart of a customer who never ordered on this device has no session and is not cleared.

const STORAGE_KEY_PREFIX = 'kiosk-session-table-';
const storageKey = (tableId) => `${STORAGE_KEY_PREFIX}${tableId}`;

export function getBoundSession(tableId) {
  try {
    const value = JSON.parse(window.sessionStorage.getItem(storageKey(tableId)) ?? 'null');
    return Number.isInteger(value?.session_id) && value.session_id > 0 ? value.session_id : null;
  } catch {
    return null;
  }
}

export function bindSession(tableId, sessionId) {
  if (!Number.isInteger(sessionId) || sessionId <= 0) return;
  try {
    window.sessionStorage.setItem(storageKey(tableId), JSON.stringify({ session_id: sessionId }));
  } catch {
    // Not writable: the data simply stays unbound (same as before this feature).
  }
}

function unbindSession(tableId) {
  try {
    window.sessionStorage.removeItem(storageKey(tableId));
  } catch {
    // ignore
  }
}

/**
 * Checks the table session whenever the customer opens a page (tableId / pathname change).
 * @param {number|null} tableId confirmed table number, or null to skip
 * @param {string} pathname current path (a new page → check again)
 * @param {(snapshot: { key: string, quantity: number }[]) => void} removeSnapshot removes those cart quantities
 */
export function useTableSessionSync(tableId, pathname, removeSnapshot) {
  useEffect(() => {
    if (tableId === null) return undefined;
    const controller = new AbortController();
    const boundAtStart = getBoundSession(tableId);
    // The cart as it was when the check started (saved by useCart before this effect runs).
    const cartAtStart = loadCart(tableId).map(({ key, quantity }) => ({ key, quantity }));

    fetchTableOrders(tableId, { signal: controller.signal })
      .then((history) => {
        // An order finished meanwhile (binding changed) or one is being sent: decide on the next page.
        if (getBoundSession(tableId) !== boundAtStart) return;
        if (getPendingOrderStatus(tableId) === 'in-flight') return;
        const current = Number.isInteger(history?.session_id) ? history.session_id : null;

        if (boundAtStart !== null && current !== boundAtStart) {
          removeSnapshot(cartAtStart);
          acknowledgePendingOrder(tableId);
          unbindSession(tableId);
        } else if (boundAtStart === null && current !== null && getPendingOrderStatus(tableId) === 'uncertain') {
          bindSession(tableId, current);
        }
      })
      .catch(() => {
        // No answer: keep everything (never clear data on an unknown state).
      });

    return () => controller.abort();
  }, [tableId, pathname, removeSnapshot]);
}
