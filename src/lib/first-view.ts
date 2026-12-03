export const RINGS_SEEN_KEY = "krudex-rings-seen";

/** True exactly once per device for a key (and records it). Storage can be blocked, in which case the answer is no. */
export function claimFirstView(
  key: string,
  getStorage: () => Pick<Storage, "getItem" | "setItem"> = () => localStorage,
): boolean {
  try {
    const storage = getStorage();
    if (storage.getItem(key)) return false;
    storage.setItem(key, "1");
    return true;
  } catch {
    return false;
  }
}

/** Adds a class that starts a one-shot animation and removes it once that animation ends or is cancelled, so a hidden-then-shown page (Activity) does not replay it. */
export function classWhileAnimating(
  el: { classList: Pick<DOMTokenList, "add" | "remove">; addEventListener: (type: string, listener: () => void, options: { once: boolean }) => void },
  className: string,
) {
  el.classList.add(className);
  const done = () => el.classList.remove(className);
  el.addEventListener("animationend", done, { once: true });
  el.addEventListener("animationcancel", done, { once: true });
}
