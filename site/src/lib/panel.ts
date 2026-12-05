/**
 * Opens a full-screen <dialog> with a history entry of its own, so the phone's
 * back button or gesture closes the panel instead of leaving the page.
 */
export function openPanel(dialog: HTMLDialogElement): void {
  if (dialog.open) return;
  dialog.showModal();
  history.pushState({ panel: true }, "");
  const onPop = () => dialog.close();
  window.addEventListener("popstate", onPop, { once: true });
  dialog.addEventListener(
    "close",
    () => {
      window.removeEventListener("popstate", onPop);
      // Closed with Esc or a button: drop the entry this panel added.
      if (history.state?.panel) history.back();
    },
    { once: true },
  );
}
