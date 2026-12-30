/** What the Android app adds. In a browser this is undefined, and the page works without it. */
type Phone = {
  /** Keeps the screen on, and lets alerts through. */
  live(on: boolean): void;
  /** Buzzes and shows a notification, which a paired watch can show too. */
  alert(title: string, text: string): void;
  quiet(): void;
  share(text: string): void;
};
export const phone = (window as { Phone?: Phone }).Phone;

/** Keeps the screen on while `on` is true. A sleeping phone would end the session in the middle of a meeting. */
export function stayAwake(): () => void {
  phone?.live(true);
  let lock: WakeLockSentinel | undefined;
  let done = false;
  // The browser drops the lock whenever the page is hidden, so it is taken again.
  const take = () => {
    if (document.visibilityState === "visible") void navigator.wakeLock?.request("screen").then((l) => { if (done) void l.release(); else lock = l; }, () => {});
  };
  take();
  document.addEventListener("visibilitychange", take);
  return () => {
    done = true;
    document.removeEventListener("visibilitychange", take);
    void lock?.release();
    phone?.live(false);
  };
}
