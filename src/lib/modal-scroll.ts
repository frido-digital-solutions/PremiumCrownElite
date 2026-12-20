/**
 * Shared scroll lock for dialogs and sheets.
 *
 * Several overlays can be open at the same time (a dialog with a PIN sheet on
 * top, for example). A simple saved-value restore lets the second overlay
 * restore "hidden" and leaves the page stuck after both close. A counter keeps
 * the page locked only while at least one overlay is open.
 */

let locks = 0;
let previousOverflow = "";

export function lockBodyScroll() {
  if (typeof document === "undefined") return;
  if (locks === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  locks += 1;
}

export function unlockBodyScroll() {
  if (typeof document === "undefined") return;
  locks = Math.max(0, locks - 1);
  if (locks === 0) {
    document.body.style.overflow = previousOverflow || "";
    previousOverflow = "";
  }
}
