import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";
import { Bar, Icon, InAsl, Mark } from "./ui";

gsap.registerPlugin(ScrollTrigger);
const REPO = "https://github.com/LSUDOKO/as-signed";

const PLACES = [
  { id: "clinic", title: "At the clinic", text: "Fifteen milligrams was signed. Fifty was voiced." },
  { id: "interview", title: "Job interview", text: "“I led the team” became “I helped out”." },
  { id: "school", title: "School meeting", text: "“He does not have a behavior problem” lost its “not”." },
  { id: "home", title: "Calling the landlord", text: "The voicing was right. We misread the signing, and the signer fixed it." },
];

export function Landing() {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stop = () => {};
    let gone = false;
    import("./ribbons").then(({ ribbons }) => { if (!gone && canvas.current) stop = ribbons(canvas.current, still); }).catch(() => {});
    const mm = gsap.matchMedia(root);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(".hero-mark > svg, .hero-mark h1", { opacity: 0, y: 40, filter: "blur(18px)", duration: 1.3, stagger: 0.12, ease: "expo.out", clearProps: "filter" });
      gsap.from(".hero .lede, .hero .row, .dimline", { opacity: 0, y: 18, duration: 1, delay: 0.5, stagger: 0.1, ease: "expo.out" });
      gsap.to(".hero-mark, .hero .lede, .hero .row", { yPercent: -30, opacity: 0, ease: "none", scrollTrigger: { trigger: ".hero", start: "35% top", end: "bottom top", scrub: true } });
      gsap.utils.toArray<HTMLElement>("[data-in]").forEach((el) => gsap.from(el.children, { opacity: 0, y: 36, duration: 1, stagger: 0.09, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 82%" } }));
      // The two words that differ slide in from their own side and stop next to each other.
      gsap.timeline({ scrollTrigger: { trigger: ".moment", start: "top 65%" } })
        .from(".said.s p", { opacity: 0, x: -60, duration: 0.9, ease: "expo.out" })
        .from(".said.v p", { opacity: 0, x: 60, duration: 0.9, ease: "expo.out" }, 0.25)
        .fromTo(".said b", { borderBottom: "0px solid" }, { borderBottom: "4px solid", duration: 0.3, stagger: 0.15 }, 1);
      gsap.utils.toArray<SVGPathElement>(".lanes path").forEach((p) => {
        const n = p.getTotalLength();
        gsap.fromTo(p, { strokeDasharray: n, strokeDashoffset: n }, { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: ".lanes", start: "top 80%", end: "top 25%", scrub: 0.6 } });
      });
      gsap.utils.toArray<HTMLElement>(".place img").forEach((el) => gsap.fromTo(el, { yPercent: -5, scale: 1.12 }, { yPercent: 5, scale: 1.12, ease: "none", scrollTrigger: { trigger: el.parentElement, scrub: true } }));
    });
    const glow = (e: PointerEvent) => {
      const el = (e.target as Element).closest?.<HTMLElement>(".glass");
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--gx", `${e.clientX - r.left}px`);
      el.style.setProperty("--gy", `${e.clientY - r.top}px`);
    };
    addEventListener("pointermove", glow, { passive: true });
    return () => { gone = true; stop(); mm.revert(); removeEventListener("pointermove", glow); };
  }, []);

  return (
    <div ref={root}>
      <Bar>
        <a href="#how">How it works</a>
        <a href="#results">Results</a>
        <a href={REPO}>GitHub</a>
        <a className="btn main" href="/check">Open the app</a>
      </Bar>
      <main id="main">
        <section className="hero">
          <canvas ref={canvas} aria-hidden="true" />
          <div className="hero-mark">
            <span className="rule" style={{ top: 0 }} /><span className="rule" style={{ bottom: 0 }} />
            <span className="rule v" style={{ left: 0 }} /><span className="rule v" style={{ right: 0 }} />
            <span className="dimline data">what you signed / what they heard</span>
            <Mark />
            <h1 className="chrome">as signed</h1>
          </div>
          <p className="lede">You sign. An interpreter speaks for you. Know what was said in your name.</p>
          <div className="row">
            <a className="btn main" href="/check?interpret">Try it alone</a>
            <a className="btn" href="/check?sample=clinic">See a real result</a>
            <InAsl clip="about" label="Watch this in ASL" />
          </div>
        </section>

        <section className="section">
          <div className="moment">
            <figure>
              <video src="/samples/clinic.mp4" poster="/samples/clinic.webp" controls muted playsInline preload="none" aria-label="An avatar signs about medicine at a clinic" />
              <figcaption>An avatar made with Sign-Speak, not a person.</figcaption>
            </figure>
            <div>
              <div className="said s"><span className="data">signed</span><p>I take <b>15 milligrams</b> of blood thinner every morning.</p></div>
              <div className="said v"><span className="data">voiced</span><p>Every morning I take my blood thinner, <b>fifty milligrams</b>.</p></div>
              <p className="dim" style={{ paddingTop: 20, maxWidth: "54ch" }}>The doctor writes down fifty. The patient sees the doctor nod. The doctor does not sign, the patient did not hear it, and nobody knows.</p>
            </div>
          </div>
        </section>

        <section className="section">
          <header data-in><h2>You are quoted in words you did not hear</h2></header>
          <div className="quotes" data-in>
            <div><strong>“It's even impossible”</strong><p>A Deaf leader, asked about judging how an interpreter voices them. The study spoke with 14 Deaf leaders in 7 countries.</p><a href="https://doi.org/10.1556/084.2017.18.1.5">Haug and others, 2017</a></div>
            <div><strong>They pause to lipread their interpreter</strong><p>Deaf academics describe doing this in the middle of their own talks, to check what is being said for them.</p><a href="https://doi.org/10.12807/ti.115202.2023.a02">O'Brien and others, 2023</a></div>
            <div><strong>“The translated deaf self”</strong><p>Researchers gave a name to being known mostly through someone else's voice.</p><a href="https://doi.org/10.1080/13556509.2020.1734165">Young, Napier and Oram, 2019</a></div>
          </div>
        </section>

        <section className="section" id="how">
          <header data-in><h2>Two sides, one clock, compared by meaning</h2></header>
          <ol className="lanes">
            <svg viewBox="0 0 1200 76" preserveAspectRatio="none" aria-hidden="true">
              <path stroke="#5b78ff" d="M0 26H780C850 26 850 8 920 8H1200" /><path stroke="#ffb27a" d="M0 44H780C850 44 850 66 920 66H1200" />
            </svg>
            <li><h3>IRIS 5 reads the signing</h3><p>Each sentence keeps its place in your video.</p></li>
            <li><h3>Speech-to-text hears the voice</h3><p>The same recording, so both sides share one clock.</p></li>
            <li><h3>Statements are lined up</h3><p>Interpreters wait, reorder and rephrase. That is good interpreting, so it is never raised.</p></li>
            <li><h3>You decide</h3><p>Watch your own clip, see the voiced words signed back to you, then correct it or let it go.</p></li>
          </ol>
        </section>

        <section className="section">
          <div className="split" data-in>
            <div className="glass">
              <h3>What it raises</h3>
              <ul>{["A number, day or time that changed", "A different medicine, person, place or thing", "Yes that became no, or no that became yes", "An “if” or “until” that got lost", "A whole statement that was not voiced"].map((t) => <li key={t} className="c-voiced"><Icon name="alert" /><span style={{ color: "var(--chrome)" }}>{t}</span></li>)}</ul>
            </div>
            <div className="glass">
              <h3>What it never does</h3>
              <ul>{["Give an interpreter a score", "Call a line a mistake. It says “check this”", "Raise style, word order, tense, he or she", "Decide for you. Our reading can be the wrong one"].map((t) => <li key={t} className="dim"><Icon name="cross" /><span style={{ color: "var(--chrome)" }}>{t}</span></li>)}</ul>
            </div>
          </div>
        </section>

        <section className="section">
          <header data-in><h2>Open a real result</h2><p>Four conversations, read by the Sign-Speak API. The signers are avatars and the interpreter's voice is generated.</p></header>
          <div className="places">
            {PLACES.map((p) => (
              <a key={p.id} className="place" href={`/check?sample=${p.id}`}><img src={`/art/${p.id}.webp`} alt="" loading="lazy" /><div><h3>{p.title}</h3><p>{p.text}</p></div></a>
            ))}
          </div>
        </section>

        <section className="section" id="results">
          <header data-in><h2>What we measured, with the misses</h2></header>
          <table className="facts">
            <tbody>
              <tr><th scope="row">Blind test, first try: changed voicings it raised</th><td>36 of 40</td><td>On text pairs from a separate AI that never saw our rules. The next two runs raised 39 and 38. One it missed: “unless it means moving” voiced as “even if I have to relocate”.</td></tr>
              <tr><th scope="row">Blind test, first try: faithful voicings it raised by mistake</th><td>4 of 40</td><td>One was “quarter to two” for 1:45. We fixed what the test showed. In three later runs on the same pairs it raised 38, 39 and 39, and one faithful line each time, but that is no longer a blind test.</td></tr>
              <tr><th scope="row">Short avatar clips where IRIS 5 changed or dropped a detail</th><td>14 of 24</td><td>It read “two years” for twelve and “Wednesday” for Friday. An avatar is not a person, so this does not tell you how well it reads people. It is why you decide, not the app.</td></tr>
            </tbody>
          </table>
          <p className="note" style={{ marginTop: 22 }}>No Deaf signer or working interpreter has tested this yet. That comes first after the hackathon. <a href={`${REPO}/blob/main/docs/RESULTS.md`}>Every sentence and result</a></p>
        </section>

        <section className="section end">
          <h2>It is your name. Read the transcript.</h2>
          <div className="row"><a className="btn main" href="/check">Open the app</a><a className="btn" href={REPO}>Read the code</a></div>
        </section>
      </main>
      <footer><span>As Signed. Built for the Sign-Speak IRIS 5 Hackathon.</span><span>Recordings are read, then the upload is deleted.</span></footer>
    </div>
  );
}
