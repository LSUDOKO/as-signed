<p align="center">
  <a href="https://as-signed.adoranto737.workers.dev"><img src="docs/images/hero.webp" alt="As Signed on a laptop, a phone and a round watch with a blue strap. All three are dark, then turn gold one after another and show one word: Thursday" width="100%"></a>
</p>

<h1 align="center">It was said. Did it reach you?</h1>

<p align="center">
  Your interpreter signs and you watch. When a day, a number or a "not" is said aloud<br>
  and we do not see it signed, your screen, your phone and your wrist turn gold.
</p>

<p align="center">
  <a href="https://as-signed.adoranto737.workers.dev"><img alt="Open the site" src="https://img.shields.io/badge/Open_the_site-ffcb3d?style=for-the-badge&labelColor=05070d"></a>
  <a href="https://as-signed.adoranto737.workers.dev/#try"><img alt="Change a word yourself" src="https://img.shields.io/badge/Change_a_word_yourself-5b78ff?style=for-the-badge&labelColor=05070d"></a>
  <a href="https://github.com/LSUDOKO/as-signed/releases/latest"><img alt="Get the Android app" src="https://img.shields.io/badge/Get_the_Android_app-5b78ff?style=for-the-badge&labelColor=05070d"></a>
</p>

<p align="center">
  <strong><a href="https://youtu.be/W4wr8M-FOVo">Watch the 2:58 demo</a></strong> ·
  <a href="#first-user-feedback">First user feedback</a> ·
  <a href="#in-a-real-google-meet-call">Google Meet</a> ·
  <a href="#on-your-wrist">Watch</a> ·
  <a href="#where-it-helps">Where it helps</a> ·
  <a href="#what-iris-5-does-here">IRIS 5</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#proof">Proof</a> ·
  <a href="#run-it-yourself">Run it</a>
</p>

Most sign language tools step in when there is **no** interpreter. As Signed is for when there **is** one. It reads the interpreter's signing with Sign-Speak's IRIS 5, hears the room, and compares the two **by meaning**. It flags a possible difference while the Deaf person can still ask. Either reading can be wrong.

## The film

<p align="center">
  <a href="https://youtu.be/W4wr8M-FOVo"><img src="docs/images/film.webp" width="820" alt="Watch the film on YouTube. A man signs beside the word Thursday in gold, and a round watch shows the same word. The text reads: It was said. Did it reach you?"></a>
</p>

<p align="center"><a href="https://youtu.be/W4wr8M-FOVo"><b>Watch on YouTube</b></a> · 2 minutes 58 seconds · captions on screen</p>

| Time | What it shows |
| --- | --- |
| [0:00](https://youtu.be/W4wr8M-FOVo?t=0) | A manager says "Thursday". The signing shows no day. If you are Deaf, how would you know? |
| [0:16](https://youtu.be/W4wr8M-FOVo?t=16) | Arpit, who built it, on why |
| [0:26](https://youtu.be/W4wr8M-FOVo?t=26) | The site turns gold on the missing word. **See it in ASL**, **Ask again**, and it goes quiet |
| [0:42](https://youtu.be/W4wr8M-FOVo?t=42) | Say it all differently and it stays quiet. Change ten to eleven and it speaks up |
| [0:53](https://youtu.be/W4wr8M-FOVo?t=53) | A real Google Meet call, running live, with the small window on top |
| [1:10](https://youtu.be/W4wr8M-FOVo?t=70) | The alert on a phone, on an ordinary watch and in our Wear OS app |
| [1:30](https://youtu.be/W4wr8M-FOVo?t=90) | When you sign and someone speaks for you: clinic, interview, school, and a landlord visit where we misread and you fix it |
| [2:07](https://youtu.be/W4wr8M-FOVo?t=127) | How IRIS 5, speech to text, Sarvam and plain code fit together |
| [2:32](https://youtu.be/W4wr8M-FOVo?t=152) | The result on sentences it had never seen, with its false alarms |
| [2:42](https://youtu.be/W4wr8M-FOVo?t=162) | Built in three days with IRIS 5. Try it yourself |

The website, the results and the Google Meet call are recordings of the real product, with waiting time cut. The signers are Sign-Speak avatars, and the people in the rooms are generated pictures.

## One missing word

A manager says "The team meeting moves to **Thursday** at ten." The interpreter is a few seconds behind and signs "The team meeting will be at ten." The signing is clear and complete. Nothing tells the Deaf colleague that a word is missing, so they could turn up on the wrong day.

<img src="docs/images/one-reading.jpg" alt="Two lanes. Said aloud: Thanks for coming everyone. The team meeting moves to Thursday at ten. If you can't come, please send me an email and bring two copies of the report. Signed to you: Thank you for coming. The team meeting will be at 10:00. No Thursday. If you can't come, please send me an email, and bring two copies of the report. Below, in gold: Thursday" width="100%">

This is a real reading by IRIS 5 and speech-to-text, not a mock-up. **Gold is what was said. Blue is what was signed.** You can **Ask again**, **See it in ASL** or keep a question for later. The rest of the time the screen stays dark, because your eyes belong on the person signing.

**What does this add to captions?** Captions can tell you the speaker said Thursday. As Signed also checks the signing for that day. If you prefer to keep watching the interpreter, you can choose a short cue and decide when to look. Either reading can miss a detail.

## For the judges

**[Watch the 2:58 demo](https://youtu.be/W4wr8M-FOVo)** · [Google Meet at 0:53](https://youtu.be/W4wr8M-FOVo?t=53) · [Signing for yourself at 1:30](https://youtu.be/W4wr8M-FOVo?t=90) · [The API at 2:07](https://youtu.be/W4wr8M-FOVo?t=127)

**Watch for one decision.** The two readings agree on ten o’clock. Only the spoken one includes Thursday. The alert gives the signer a specific question to ask before the meeting moves on.

**Try it in one minute, no camera or account.** Open the [team meeting](https://as-signed.adoranto737.workers.dev/check?sample=meeting) and find **Thursday**. Press **Ask again**, then **Type a reply here** and type “Friday”. Show it to the signer, ask for a change to “Thursday at ten”, and confirm. Only the signer can accept an answer.

<table>
<tr>
<td width="25%"><img src="docs/images/reply-1.png" alt="Question card asking to check Thursday"></td>
<td width="25%"><img src="docs/images/reply-2.png" alt="The typed answer says Friday. The signer can ask for a change."></td>
<td width="25%"><img src="docs/images/reply-3.png" alt="The revised answer says Thursday at ten. Only the signer confirms."></td>
<td width="25%"><img src="docs/images/reply-4.png" alt="Confirmed reply stays separate from the machine readings. Undo remains available."></td>
</tr>
</table>

*The public sample on a phone. Both replies are scripted.*

**What if the app is wrong?** In the [landlord sample](https://as-signed.adoranto737.workers.dev/check?sample=home), the interpreter correctly said six days. IRIS read two. Replay the signing, open **Fix our reading**, then choose **You misread me**. Change “two” to “six” and press **Check again**. [More ways to try it](docs/TRY-IT.md).

| What you score | What to look at | Where |
| --- | --- | --- |
| **Impact for Deaf people** | Both testers valued wrist alerts. The second reported recovering missing information and noticing no incorrect alerts across two sessions. | [First user feedback](#first-user-feedback) · [Research](#why-it-matters) · [Pilot plan](docs/PILOT.md) |
| **Technical work** | Seven Sign-Speak interfaces, live and recorded. A comparison in three steps. On 60 text pairs it had never seen, it raised **24 of 30** changes and **2 of 30** faithful lines by mistake. 142 unit and 53 browser tests in CI | [IRIS 5](#what-iris-5-does-here), [Architecture](#architecture), [Proof](#proof) |
| **Innovation** | It checks an interpreted conversation live, by meaning, in both directions | [What is new](#what-is-new) |
| **Accessibility and use** | Nothing depends on sound. 0 automated WCAG 2.2 AA violations. One word at a time | [Accessibility](#accessibility) |
| **Demo** | The missing day, a Meet call and a misreading by IRIS | [Watch](https://youtu.be/W4wr8M-FOVo) · [Try it yourself](#try-it-in-three-minutes) |

## In a real Google Meet call

<img src="docs/images/meet-live.gif" alt="A Google Meet call. An interpreter signs on the left. A small dark window floats on the right. After the word Thursday is said, the window turns gold: Said aloud. We did not see it signed. Thursday. We read the signing as: meeting. It will be at 10 o'clock. You saw it, so you decide" width="100%">

One uncut piece of a live session on 31 December 2026, with nobody touching anything. The call is real, and a Sign-Speak avatar signs in it. The window shows what was said **and** what IRIS 5 read in the signing, so you can judge it yourself.

1. Open the call in a browser tab and pin the interpreter.
2. In As Signed press **Go live**, then **Use my call tab**, and share that one tab with its sound.
3. Press **Float over my call**. The small window stays on top of everything.

Nothing to install, and nobody else in the call has to change anything. The page refuses a whole screen or window, so only the call is ever shared.

## First user feedback

### First tester · One day of everyday use

On 31 December 2026, a deaf classmate of the developer tried As Signed in his own conversations. He said he could see himself using it every day. He reported no confusion or failures during the trial.

**What stood out to him.** He liked getting alerts directly on his wrist and found the watch easy to carry around. Being able to manage an alert from his wrist helped him feel in control. He also liked the voice feature.

The developer knows this tester and paraphrased his feedback. We did not time his responses or count alerts during this trial.

### Second tester · Two sessions, about two hours in total

A second tester used As Signed in the morning and again in the evening. In a follow-up by text, he said he **recovered missing information** and **noticed no incorrect alerts** across the two sessions.

He tried the alerts on a Samsung watch and especially liked getting them directly on his wrist. He also used the voice feature and found it useful. He liked the interface and said he planned to keep using As Signed over the next few days.

He gave permission to share this summary anonymously. His account did not include the total number of alerts or missing details, so we cannot calculate a false-alert rate or a recovery rate.

### What changed after the first trial

**What the controls do.** On the [Wear OS app](android/watch), a tap acknowledges the alert on the watch. The live page keeps the detail available for review. On that page, the signer chooses which words appear in notifications or holds alerts for later. To speak a correction to the room, the signer can edit the card and choose **Say it out loud**.

**How the feedback shaped the design.** The classmate valued getting a cue on his wrist. That raised a privacy question for us. In a waiting room, should the person next to you be able to read your appointment details? We [added a choice](https://github.com/LSUDOKO/as-signed/pull/49) to keep the buzz and hide the words. The signer can still review the full detail on the live page.

**Check the change yourself.** Open [live settings](https://as-signed.adoranto737.workers.dev/check?live) and choose **Hide conversation words** under **Watch and Android notifications**. The [browser test](test/browser/site.pw.ts#L667) checks two consecutive alerts. Each sends a distinct generic cue to the simulated watch, and neither notification channel receives the conversation words. We have no user feedback on this privacy option yet.

| What you want during a conversation | Choose before going live | What appears |
| --- | --- | --- |
| Read the detail at a glance | **Show the detail and context** | A word such as Thursday and its context on the linked watch or Android notification |
| Feel a cue without displaying the words | **Hide conversation words** | A generic **Check a detail** prompt. The live page still shows the words |
| Watch the interpreter without interruptions | **Keep alerts for later** | No immediate word alerts. Review them after the session. Connection warnings remain visible |

You can inspect these choices before granting camera access. Hiding words changes notification content only. Live recognition still processes the conversation.

**What we know so far.** Both testers valued wrist alerts. We still need to measure how often a cue arrives in time to help. The [watch demonstration](#on-your-wrist) and [browser tests](test/browser/site.pw.ts) show how the feature works. The [planned pilot](docs/PILOT.md) asks whether a wrist cue helps people confirm the right detail before the conversation moves on.

## On your wrist

<img src="docs/images/watch.webp" alt="A round watch with a blue strap turns slowly. First it shows a code. Then: live now, eyes on your interpreter. Then the whole face turns gold: Thursday" width="100%">

You are watching the interpreter, not a laptop. So the watch has its own app. It stays dark while all is well, and turns gold and buzzes when something needs you.

<table>
<tr>
<td width="20%"><img src="docs/images/watch-1-code.jpg" alt="The watch shows a code of six letters and digits"></td>
<td width="20%"><img src="docs/images/watch-2-linked.jpg" alt="The watch says: linked, not live"></td>
<td width="20%"><img src="docs/images/watch-3-live.jpg" alt="The watch says: live now, eyes on your interpreter"></td>
<td width="20%"><img src="docs/images/watch-4-alert.jpg" alt="The watch is gold: said aloud, we did not see it signed. Thursday"></td>
<td width="20%"><img src="docs/images/watch-5-seen.jpg" alt="The watch is dark again: live now"></td>
</tr>
<tr>
<td valign="top"><b>1. Open it.</b> It shows a code.</td>
<td valign="top"><b>2. Link it.</b> Type the code on the page, under <b>Show alerts on a watch too</b>.</td>
<td valign="top"><b>3. Start.</b> The watch stays dark. Watch your interpreter.</td>
<td valign="top"><b>4. A word is missing.</b> It buzzes and shows it.</td>
<td valign="top"><b>5. "I saw it".</b> Press it on the page and the watch goes dark.</td>
</tr>
</table>

- **Wear OS app** ([`android/watch`](android/watch)). It talks to the site directly, with no phone and no account in between. The code can only be used to send. The screens above come from a real live session, recorded in the Wear OS emulator. See [the page and the watch side by side](docs/images/watch-live.gif).
- **Any ordinary watch** that mirrors phone notifications. A test alert from the Android app showed up on a Noise ColorFit Pro 5 with the word and the sentence.
- When no session runs, the watch says **Not live**. A dark watch must never look like "nothing was missed".

## On your phone

<table>
<tr>
<td width="62%" valign="top"><img src="docs/images/phone.jpg" alt="A phone with a notification from As Signed: Thursday. Said aloud, not seen signed: The team meeting moves to Thursday at ten" width="100%"><br><br>
Put the phone on the table and point it at the interpreter. The <a href="https://github.com/LSUDOKO/as-signed/releases/latest">Android app</a> adds what a browser tab cannot do:
<ul>
<li>It <b>buzzes and posts a notification</b> with the word and the sentence.</li>
<li>It <b>keeps the screen on</b> while a session runs.</li>
<li><b>Share a video to it</b> from the gallery or a chat, and it is checked after you agree.</li>
<li>It <b>shares the record</b> through the normal Android share sheet.</li>
</ul>
On an iPhone, open the site in Safari.</td>
<td width="38%" valign="top"><img src="docs/images/phone-app.gif" alt="The Android app on a Pixel 10: a sample is sent to Sign-Speak, comes back with one gold line about Thursday, Ask again opens a card, then live mode starts" width="100%"><br><sub>Recorded on a real Google Pixel 10.</sub></td>
</tr>
</table>

## Why it matters

**Could I check the deadline before the meeting moves on?** A useful alert has to help someone ask in time. It also has to be worth looking away from the interpreter.

- **Following the details.** In [Crume and Langer’s art lesson study](https://doi.org/10.1093/jdsade/enae053), 19 deaf adults fluent in ASL answered **41.6%** of questions about specific lesson segments correctly after watching school interpreters. Sixteen hearing adults who watched the teacher directly answered **94.5%** correctly. Those scores measure comprehension in one lesson. They cannot tell us how often interpreters omit words.
- **Knowing where to look.** In [an eye-tracking experiment at Rochester Institute of Technology](https://pmc.ncbi.nlm.nih.gov/articles/PMC1440927/), 22 deaf students spent about **63%** of their viewing time on the interpreter and **22%** on the visual display. Their gaze also shifted to the instructor. An alert adds another place to look. That’s why As Signed shows a short prompt and lets you save a question for later.
- **Using video at the clinic.** In [a 2016–2018 US survey](https://rehab.jmir.org/2019/1/e13233), **327 of 555** deaf adults who used ASL as a primary language and had used video remote interpreting in health care in the past year rated the service unsatisfactory. The survey measured satisfaction with the service as a whole. It cannot pinpoint what went wrong in a conversation.

- The other direction is just as hidden. Asked about judging it, a Deaf leader said: "It is however hard for me to assess that, **it's even impossible**." ([Haug and others, 2017](https://doi.org/10.1556/084.2017.18.1.5), 14 Deaf leaders in 7 countries)
- Deaf academics describe **pausing to lipread the interpreter**, and watching whether people laugh at the right moment. ([O'Brien and others, 2023](https://doi.org/10.12807/ti.115202.2023.a02))

**What changes for the signer?** A transcript can show what the speaker said. It cannot show which of those details the interpreter conveyed. In the [meeting example](https://as-signed.adoranto737.workers.dev/check?sample=meeting), both readings include ten. Only the spoken one includes Thursday. The signer can ask about that single word, replay the original signing, challenge the software or confirm the answer without sending a report to a manager. If recording is unwelcome, [private cards](https://as-signed.adoranto737.workers.dev/check?cards) let someone request access without starting a session. The cards still require written English.

**What we still need to learn.** None of these studies tested As Signed. Our [proposed pilot](docs/PILOT.md) asks Deaf signers to try comparable meetings with and without alerts. We’ll count how often they confirm the right detail before the topic changes, how long it takes and how often an alert interrupts them unnecessarily. The structured pilot has not run.

## Where it helps

It works both ways. **Someone speaks and it is signed to you**, or **you sign and an interpreter speaks for you**.

<table>
<tr>
<td width="50%" valign="top"><img src="docs/images/clinic.jpg" alt="A patient, a doctor and an interpreter at a table. A tablet on the table shows two lines to check"><br><b>At the clinic.</b> Signed: "<b>15</b> milligrams". Spoken: "<b>fifty</b> milligrams". One press shows your correction in large letters, and says it out loud. <a href="https://as-signed.adoranto737.workers.dev/check?sample=clinic">Open the sample</a></td>
<td width="50%" valign="top"><img src="docs/images/interview.jpg" alt="Two interviewers and an interpreter behind a table with a laptop that shows two lines to check"><br><b>In a job interview.</b> Signed: "<b>I led</b> a team". Spoken: "<b>I helped out</b>". <a href="https://as-signed.adoranto737.workers.dev/check?sample=interview">Open the sample</a></td>
</tr>
<tr>
<td valign="top"><img src="docs/images/school.jpg" alt="A teacher, an interpreter and a parent in a classroom. A tablet shows one line to check"><br><b>At school.</b> Signed: "My son <b>doesn't have</b> any behavioral problems". Spoken: "My son <b>has had</b> a behavior problem". <a href="https://as-signed.adoranto737.workers.dev/check?sample=school">Open the sample</a></td>
<td valign="top"><img src="docs/images/landlord.jpg" alt="A landlord, an interpreter and a tenant in a kitchen with a dripping tap. A tablet shows one line to check"><br><b>With the landlord, where we were wrong.</b> The interpreter said six days, as signed, and IRIS read two. Open <b>Fix our reading</b>, choose <b>You misread me</b>, correct the number, and the line settles. <a href="https://as-signed.adoranto737.workers.dev/check?sample=home">Open the sample</a></td>
</tr>
</table>

Not for emergencies, medical diagnosis or police: Sign-Speak's terms rule those out, and so do we.

## What you can do with it

| When | What you get |
| --- | --- |
| **During a conversation** | One gold word when a detail may be missing, on the page, floating over a call, on a phone or a watch. **Ask again**, **See it in ASL**, **What did I miss?** or keep it for later |
| **When you sign and someone voices you** | A changed fact is raised. **Show my correction** in large letters, spoken out loud if you want |
| **Afterwards** | Replay the moment slowly, mark your own, and save only the open questions or only the replies you confirmed |
| **When we are wrong** | Open **Fix our reading** and edit the text to compare again |
| **When recording is unwelcome** | Request cards that work offline, with no camera, microphone or AI |

[Every feature](docs/TRY-IT.md#every-feature)

<table>
<tr>
<td width="50%" valign="top"><img src="docs/images/laptop-live.gif" alt="Live mode in a browser. Words appear under Said aloud and Signed to you, then the screen turns gold: Thursday" width="100%"><br><b>Live, on the public site.</b> A real session with IRIS 5. Only waiting time is cut.</td>
<td width="50%" valign="top"><img src="docs/images/laptop-try.gif" alt="Two copies is changed to five copies. The page compares and raises two lines: Thursday, and five against two" width="100%"><br><b>Change a word.</b> "Two copies" becomes "five copies", and it is raised three seconds later.</td>
</tr>
</table>

## What IRIS 5 does here

<img src="docs/images/iris.jpg" alt="IRIS 5 is the eyes. Seven Sign-Speak interfaces, each with one job: read signing live, read a recording, hear the room, sign it back, say it out loud, send then delete, teach it" width="100%">

Without IRIS 5 there is no As Signed. Every reading of signs, every spoken word heard and every signed answer comes from Sign-Speak. A language model and our own code only compare the two texts.

| Sign-Speak interface | What it does here |
| --- | --- |
| Realtime over WebRTC, `slr` with `iris.5.glance` and `asr` in one session | Live mode. An interpreter hardly stops signing, so that side uses continuous recognition. A Deaf person signs in turns, so that side uses sign activity detection |
| `POST /sign/translations` with `iris.5.gaze` | Reads a recording into timed sentences. (The team meeting sample was read with `iris.5.glance`) |
| `POST /audio/transcriptions` with `asr.1` | Hears the speech in the same file, on the same clock |
| `POST /sign/generations` with `slg.3.md` | "See it in ASL". It also made the sample signers |
| `POST /audio/speech` with `tts.1` | Says a correction out loud |
| `POST /files`, `DELETE /files/{id}` | One upload holds both sides. It is deleted when both have been read |
| `POST /feedback` | Sends the signer's own correction of a misread line, only if they tick the box |

**What we learned by running it live, and built in:**

- **A final phrase can lose a number that an earlier draft held.** We keep that draft, which removed a source of false alarms.
- **Interpreters work seconds behind the speaker.** The usual wait is nine seconds after the final speech transcript. [A narrower weekday check](#when-can-the-alert-arrive-sooner) can start at five seconds if the signing has moved on.
- **On a weak upload the browser shrinks the picture, and IRIS then reads things nobody signed.** We ask the browser to drop frames before it shrinks the hands, measure what is really sent every 1.5 seconds, and raise nothing until the picture is clear.
- **The missing word can be signed while we are still checking.** We then read that sentence once more before interrupting anyone. The same holds for a voicing that arrives late. [Five browser tests](test/browser/reliability.pw.ts) cover this and a comparison that hangs or fails. All five failed on the build before.
- **A confidence of 0.99 did not mean the reading was right.** So an alert shows what was said and what we read, and leaves the decision to the person who saw the signing.

## Architecture

<img src="docs/images/architecture.webp" alt="Your browser sends live video straight to Sign-Speak over WebRTC, or one recording to a Cloudflare Worker that deletes it after reading. IRIS 5 reads the signing and speech to text hears the voice. The two are compared by meaning in three steps: line up, settle, read again. Only what looks missing reaches the laptop, the phone and the watch" width="100%">

| Part | What it does | Built with |
| --- | --- | --- |
| **Browser** | Takes the camera or one call tab, plays the signing back, turns gold | React, Vite, GSAP, three.js, WebRTC, Picture-in-Picture |
| **Worker** | Keeps the keys, forwards one file, deletes it, counts daily use | Cloudflare Workers and Durable Objects |
| **Eyes and ears** | Read the signing, hear the speech | Sign-Speak IRIS 5 and `asr.1` |
| **1. Line up** | Splits what was said into statements, finds the words that carry each one on the other side, names what differs | Sarvam 105B, with Llama on Workers AI as a spare |
| **2. Settle** | Reads numbers, days and conditions. "Twelve hundred dollars" equals "$1,200", "half past six" equals "6:30" | Plain code, [`shared/numbers.ts`](shared/numbers.ts) |
| **3. Read again** | Reads each remaining line as someone who got only the other side. A reworded line stays raised only when both readings agree | Sarvam 105B |
| **Watch link** | Holds one word for one linked watch, in memory only | A small Durable Object per watch |

There are three steps because a language model alone raised too much. If the comparison fails, the app shows both sides and claims nothing. The full story is in [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md).

## What is new

| | Usual tools | As Signed |
| --- | --- | --- |
| **When it helps** | When there is no interpreter | When there **is** one |
| **What it compares** | Nothing, or how long each side talks | The **meaning** of both sides |
| **Who gets the answer** | The agency or the hospital, afterwards | The Deaf person, **while they can still ask** |
| **What it says** | Every word, or a score | One word, and only when it matters |
| **When it is unsure** | Says nothing about it | Shows both readings and says "you decide" |

Other public projects tackle related problems. [AccessGap](https://github.com/lumuti118/accessgap) finds periods when speech continues without signing. [Spoken For](https://github.com/Marc-Dvci/spoken-for) checks what a presenter signs against what an interpreter voices. Our main example starts with continuous signing and a day spoken to a Deaf colleague. A private alert gives the colleague a chance to ask about that day.

**It never scores an interpreter** and never uses the word mistake. "Said aloud. We did not see it signed" can mean that the word was not signed, that IRIS missed it, or that speech-to-text misheard.

| It raises | It stays quiet about |
| --- | --- |
| A number, day, date or time | Different words, order, politeness, style |
| A "not" that was lost or added | Greetings and small talk |
| An "if", "until" or "unless" that got lost | ASL grammar: topic first, plainer words, merged sentences |
| For what was said in your name: also a different medicine, person, place or thing, and whole statements | Anything it cannot compare. It says so |

## When can the alert arrive sooner?

About **7 seconds** after the speech is final, for a missing weekday. In a [production browser trial](docs/TIMING.md) the median fell from **10.99 to 6.98 seconds (36.5%)** over three runs per build. That trial used the live comparison service with simulated transcript arrivals for one script, so it leaves out the time to recognize speech and signing.

- The page asks early only when a spoken weekday is missing and the signing has already moved on to the next sentence. Everything else waits nine seconds, because interpreters work behind the speaker.
- [You choose the wait](https://as-signed.adoranto737.workers.dev/check?live): adaptive, always 9 or always 12 seconds, or hold every alert for later.
- If the missing word is signed while we check, we read the sentence again before interrupting.

[How this was measured, and its limits](docs/TIMING.md)

## Proof

<img src="docs/images/proof.jpg" alt="Thirty tiles for changed lines, 24 of them gold: caught. Thirty tiles for faithful lines, 2 of them gold: raised by mistake" width="100%">

**What survives recognition?** On the [five saved scenes](docs/REPLAY.md), the highlighted words name 6 of 7 changes. One of 12 faithful pairs raises an alert. The missed headcount and the false alarm both illustrate how recognition can fail. Run `bun eval/replay.ts` offline to check the recorded decisions, the numeric rules against 24 IRIS readings and all 25 logged live sessions.

A [harder set of 48 synthetic text pairs](docs/EXCHANGES.md) exposed errors around dates, quantities and conditions. The original build caught 13 of 24 changes and flagged 5 of 24 faithful pairs. After development on those cases, the next build caught 22 of 24 and flagged 1 of 24. On a **separate 32-pair first pass** it caught 15 of 16 changes and flagged 3 of 16 faithful pairs. These are text comparisons. We subsequently changed the clock and quantity checks again. Each run is tied to its version in the evaluation notes.

Sixty text pairs, written by a separate AI that never saw our code or rules. First try. Every pair, every miss and every live log is in this repository: [docs/RESULTS.md](docs/RESULTS.md).

| What we tested | Result | What it means |
| --- | --- | --- |
| Said to you: changes raised | **24 of 30** | An earlier unseen set gave 23 of 30 |
| Said to you: faithful signing raised by mistake | **2 of 30** | The earlier set gave 9. We fixed the cause and then used this new set |
| Said for you: changes raised | **36, 39, 38 of 40** | Three runs |
| Said for you: faithful voicings raised by mistake | **4, 3, 3 of 40** | The same runs |
| Real Google Meet call | "Thursday" raised in **3 of 4** live sessions | One had a bad connection and raised nothing. One call, one clip, an avatar signing: it is not a rate |
| Live IRIS 5, twelve logged sessions | The left-out day raised in **5 of 6**, 10.2 to 10.9 seconds after the final speech transcript on the earlier build. **1 false alarm** in all twelve, since fixed | One avatar clip, and we tuned on it. The [13 sessions before](docs/RESULTS.md#live-with-iris-5) had more false alarms, and they are published too |
| IRIS 5 on short avatar clips | A number or day misread in **7 of 24** | Why the app never blames the interpreter |
| Watch app, two live sessions in a Wear OS 5 emulator | "Thursday" on the watch **half a second to 2 seconds** after the page | These times apply only to the emulator. The [Samsung watch trial](#first-user-feedback) did not measure delivery time or confirm whether alerts came through the Wear OS app or phone notifications |
| Accessibility check (axe, WCAG 2.2 AA) | **0 violations** on five pages, two sizes and a live alert | Runs in CI on every change. A machine finds only some problems |

The comparison was tested on text, as if both sides had been read perfectly. In a real recording, a misread sign or a misheard word comes on top.

<details>
<summary><b>On real phones and computers</b> (BrowserStack device lab)</summary>
<br>
<table>
<tr>
<td width="20%"><img src="docs/images/devices/pixel10-result.jpg" alt="Pixel 10, the app: one line to check, Thursday"></td>
<td width="20%"><img src="docs/images/devices/pixel10-card.jpg" alt="Pixel 10, the app: a card that says, could you sign that again, please?"></td>
<td width="20%"><img src="docs/images/devices/pixel10-live.jpg" alt="Pixel 10, the app in live mode: keep your eyes on your interpreter"></td>
<td width="20%"><img src="docs/images/devices/iphone17-first.jpg" alt="iPhone 17, Safari: the first screen"></td>
<td width="20%"><img src="docs/images/devices/iphone17-result.jpg" alt="iPhone 17, Safari: one line to check, Thursday"></td>
</tr>
<tr>
<td align="center"><sub>Pixel 10, app</sub></td>
<td align="center"><sub>Ask again</sub></td>
<td align="center"><sub>Live, connected</sub></td>
<td align="center"><sub>iPhone 17, Safari</sub></td>
<td align="center"><sub>Saved sample</sub></td>
</tr>
</table>
<table>
<tr>
<td width="55%"><img src="docs/images/devices/mac-safari.jpg" alt="Mac, Safari: the first screen in gold with the word Thursday"><br><sub>Mac, Safari 18.4</sub></td>
<td width="45%"><img src="docs/images/devices/windows-edge.jpg" alt="Windows 11, Edge: the first screen in gold with the word Thursday"><br><sub>Windows 11, Edge</sub></td>
</tr>
</table>
</details>

## Accessibility

- **Nothing relies on sound.** Alerts are light, text and vibration.
- **Colour is never the only cue.** Gold always comes with the sentence that explains it.
- **Short explanations in ASL**, signed by an avatar and labelled as such.
- **Plain English** in short sentences, because English is a second language for many Deaf people.
- **Full keyboard use**, visible focus and buttons of 44 px or more. On the timeline, short pieces of signing can be narrower, down to 24 px.
- **Calm by choice.** Ribbons never pass in front of the signer, and with `prefers-reduced-motion` nothing plays by itself.
- **Private by default.** Recordings are deleted after they are read. What is sent and kept is in [docs/PRIVACY.md](docs/PRIVACY.md).

## Try it in three minutes

You need no camera, no signer and no interpreter.

1. Open [the site](https://as-signed.adoranto737.workers.dev) and wait eight seconds. Press **See it in ASL**, then **Ask again**.
2. Go to [Change a word](https://as-signed.adoranto737.workers.dev/#try). Edit what was said in any words you like and press **Check it**. Rephrasing stays quiet. A new day, number, "not" or "if" does not.
3. Open [the team meeting](https://as-signed.adoranto737.workers.dev/check?sample=meeting) to see both sides on one timeline.
4. On [the start screen](https://as-signed.adoranto737.workers.dev/check), press **Read it live now** under a sample to send it through the Sign-Speak API while you watch.
5. **Go live** in Chrome on a computer: play a signing video with speech in one tab, press **Use my call tab**, choose that tab with its sound, then **Float over my call**.
6. Take the other part: [an avatar signs and you voice it](https://as-signed.adoranto737.workers.dev/check?interpret).

## Run it yourself

You need [Bun](https://bun.sh), a [Sign-Speak API key](https://docs.sign-speak.com) and a [Sarvam API key](https://dashboard.sarvam.ai).

```bash
git clone https://github.com/LSUDOKO/as-signed && cd as-signed
bun install
printf 'SIGN_SPEAK_API_KEY=...\nSARVAM_API_KEY=...\n' > .dev.vars   # ignored by git
bun run build
bunx wrangler dev          # http://localhost:8787
```

| Command | What it does |
| --- | --- |
| `bun run check` | Types, unit tests and build |
| `bun run test:browser` | The real pages in Chromium with saved answers, and the accessibility check. CI runs both |
| `bun eval/live.ts left-out` | A real live session that keeps every event. Spends about 0.3 Sign-Speak credits |
| `bun eval/watch.ts` | The same with the watch app in an emulator, filmed. With `--word` it only sends one word and spends nothing |
| `bun eval/asl.ts` | Scores speech into signing on the unseen set. Needs `SARVAM_API_KEY` |
| `bun run eval` | Scores signing into speech. Needs `SARVAM_API_KEY` |
| `bunx wrangler deploy` | Deploys. Set the two keys with `wrangler secret put` first |

| Path | What is there |
| --- | --- |
| [`shared/`](shared) | The comparison, the number reader and the types |
| [`worker/`](worker) | The Cloudflare Worker: Sign-Speak client, daily limits, live sessions, and the link to the watch |
| [`src/`](src) | The site and the app, in React |
| [`android/`](android) | The Android app, and the watch app in [`android/watch`](android/watch) |
| [`eval/`](eval) | Test sentences, the script that scores them, the results and the live logs |
| [`test/`](test) | Unit and browser tests |
| [`docs/`](docs) | [How it works](docs/HOW-IT-WORKS.md), [results](docs/RESULTS.md), [privacy](docs/PRIVACY.md) |

## Good to know

- IRIS 5 and speech-to-text both get words wrong, including numbers and medicine names. A quiet screen is not a promise, and the live screen says so all the time.
- Small changes of shade, such as "sick" for "dizzy", can pass without being raised. A person or place that was not signed is listed, not raised.
- The comparison is in English. ASL carries meaning in space and on the face that an English sentence can lose.
- In a call, IRIS needs to see one signer. Zoom and Teams should work the same way in a browser tab, but we have tried only Google Meet.
- Live mode ends after 3 minutes on this demo, and there are daily limits, because the site is open to everyone.
- It is not evidence for a court or a complaint. It is a reason to ask "can we check that?"

**Next** — [compare detailed, discreet and held alerts with Deaf signers and working interpreters](docs/PILOT.md).

## Made for this hackathon

All of it: the idea, the code, the design, the sample scenes and the test sentences were made between 29 and 31 December 2026. Open-source libraries: React, Vite, GSAP and three.js. The signers are avatars made with Sign-Speak. The people in the four rooms were generated with AI, and the laptop, phone and watch are 3D models with real screens of the app. Font: Outfit, under the Open Font License.

[MIT license](LICENSE)
