import { useId, type ReactNode, type SVGProps } from "react";

/** The mark: two lines run together, then one of them parts. */
export function Mark({ busy, ...p }: SVGProps<SVGSVGElement> & { busy?: boolean }) {
  const id = useId();
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" {...p}>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="8" x2="0" y2="56">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".45" stopColor="#dfe4f2" />
          <stop offset=".62" stopColor="#8c94ad" />
          <stop offset="1" stopColor="#f3f5fb" />
        </linearGradient>
      </defs>
      <g stroke={`url(#${id})`} strokeWidth="7" strokeLinecap="round">
        <path className={busy ? "b1" : undefined} d="M5 27h17c10 0 11-13 21-13h16" />
        <path className={busy ? "b2" : undefined} d="M5 41h54" />
      </g>
    </svg>
  );
}

/** The mark as a sign between two texts: together when they agree, parted when they do not. */
export const Join = ({ apart }: { apart: boolean }) => (
  <svg viewBox="0 0 34 34" fill="none" role="img" aria-label={apart ? "is different from" : "matches"}>
    <g strokeWidth="4" strokeLinecap="round">
      <path stroke={apart ? "#a9b9ff" : "#eef1f8"} d={apart ? "M3 14h8c6 0 6-9 12-9h8" : "M4 13h26"} />
      <path stroke={apart ? "#ffb27a" : "#eef1f8"} d={apart ? "M3 21h8c6 0 6 9 12 9h8" : "M4 21h26"} />
    </g>
  </svg>
);

const PATHS = {
  camera: "M3 7h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H3zM16 11l5-3v8l-5-3",
  upload: "M12 16V4M7 9l5-5 5 5M4 20h16",
  mic: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  live: "M12 12h.01M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8",
  play: "M7 4l13 8-13 8z",
  check: "M4 12l5 5L20 6",
  cross: "M6 6l12 12M18 6L6 18",
  alert: "M12 4l9 16H3zM12 10v4M12 17h.01",
  hands: "M7 11V5a1.5 1.5 0 0 1 3 0v5M10 10V4a1.5 1.5 0 0 1 3 0v6M13 10V5.5a1.5 1.5 0 0 1 3 0V13M16 11a1.5 1.5 0 0 1 3 0v3a7 7 0 0 1-12.6 4L4 13.500a1.500 1.500 0 0 1 2.500-1.500L7 13",
  card: "M3 5h18v14H3zM7 10h10M7 14h6",
  save: "M12 4v12M7 11l5 5 5-5M4 20h16",
  back: "M15 5l-7 7 7 7",
  bin: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13",
  dot: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  voice: "M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11",
  edit: "M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3",
} as const;
export type IconName = keyof typeof PATHS;
export const Icon = ({ name }: { name: IconName }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);

export const Bar = ({ children }: { children?: ReactNode }) => (
  <header className="bar">
    <a className="brand" href="/" aria-label="As Signed, home">
      <Mark />
      <span className="chrome">as signed</span>
    </a>
    <nav aria-label="Main">{children}</nav>
  </header>
);

/** A short explanation signed by an avatar. It never plays by itself. */
export const InAsl = ({ clip, label }: { clip: "about" | "result" | "consent" | "points"; label: string }) => (
  <details className="asl">
    <summary className="btn quiet"><Icon name="hands" /> {label}</summary>
    <video src={`/asl/${clip}.mp4`} controls muted playsInline loop preload="none" style={{ borderRadius: 16, marginTop: 12, maxHeight: 320 }} />
    <p className="note">Signed by an avatar made with Sign-Speak, not by a person.</p>
  </details>
);
