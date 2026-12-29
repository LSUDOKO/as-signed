import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const Landing = lazy(() => import("./Landing").then((m) => ({ default: m.Landing })));
const Check = lazy(() => import("./check/Check").then((m) => ({ default: m.Check })));

// A page opened just before a deploy asks for files that are gone. Load the new page, once.
addEventListener("vite:preloadError", (e) => {
  if (sessionStorage.getItem("reloaded")) return;
  sessionStorage.setItem("reloaded", "1");
  e.preventDefault();
  location.reload();
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <a className="skip" href="#main">Skip to the content</a>
    <Suspense fallback={null}>{location.pathname.startsWith("/check") ? <Check /> : <Landing />}</Suspense>
  </StrictMode>,
);
