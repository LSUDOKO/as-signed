import { lazy, StrictMode, Suspense, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { Terms } from "./ui";

/** A page opened during a deploy asks for files that are gone or not there yet. Say so, and load it again a few times. */
const part = (load: () => Promise<ComponentType>) =>
  lazy(async () => {
    try {
      const Part = await load();
      sessionStorage.removeItem("reloads");
      return { default: Part };
    } catch {
      const n = Number(sessionStorage.getItem("reloads"));
      if (n < 5) {
        sessionStorage.setItem("reloads", String(n + 1));
        setTimeout(() => location.reload(), 2000);
      }
      return { default: () => <main id="main" className="app"><h1 role="status">{n < 5 ? "Loading the page" : "The page did not load. Check your internet, then reload."}</h1></main> };
    }
  });
const Landing = part(() => import("./Landing").then((m) => m.Landing));
const Check = part(() => import("./check/Check").then((m) => m.Check));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <a className="skip" href="#main">Skip to the content</a>
    <Terms />
    <Suspense fallback={null}>{location.pathname.startsWith("/check") ? <Check /> : <Landing />}</Suspense>
  </StrictMode>,
);
