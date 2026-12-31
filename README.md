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
  <a href="#in-a-real-google-meet-call">Google Meet</a> ·
  <a href="#on-your-wrist">Watch</a> ·
  <a href="#where-it-helps">Where it helps</a> ·
  <a href="#what-iris-5-does-here">IRIS 5</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#proof">Proof</a> ·
  <a href="#run-it-yourself">Run it</a>
</p>

Most sign language tools step in when there is **no** interpreter. As Signed is for when there **is** one. It reads the interpreter's signing with Sign-Speak's IRIS 5, hears the room, and compares the two **by meaning**. It flags a possible difference while the Deaf person can still ask. Either reading can be wrong.

## One missing word

A manager says "The team meeting moves to **Thursday** at ten." The interpreter is a few seconds behind and signs "The team meeting will be at ten." The signing is clear and complete. Nothing tells the Deaf colleague that a word is missing, so they come on the wrong day.

<img src="docs/images/one-reading.jpg" alt="Two lanes. Said aloud: Thanks for coming everyone. The team meeting moves to Thursday at ten. If you can't come, please send me an email and bring two copies of the report. Signed to you: Thank you for coming. The team meeting will be at 10:00. No Thursday. If you can't come, please send me an email, and bring two copies of the report. Below, in gold: Thursday" width="100%">

This is a real reading by IRIS 5 and speech-to-text, not a mock-up. **Gold is what was said. Blue is what was signed.** You can **Ask again**, **See it in ASL** or keep a question for later. The rest of the time the screen stays dark, because your eyes belong on the person signing.

**Why not captions?** Captions show every word, in a second language, while you should be watching the interpreter. As Signed reads the signing as well, so it can stay silent until there is something you did not get.

## For the judges

**[Watch the 2:58 demo](https://youtu.be/W4wr8M-FOVo)** · [Google Meet at 0:53](https://youtu.be/W4wr8M-FOVo?t=53) · [Signing for yourself at 1:30](https://youtu.be/W4wr8M-FOVo?t=90) · [The API at 2:07](https://youtu.be/W4wr8M-FOVo?t=127)

**[Ask without recording](https://as-signed.adoranto737.workers.dev/check?cards).** If someone declines recording or the microphone misses a side, you can still ask for access. Choose **Request an interpreter** or **Write the details**, edit the request and show the screen. Let someone type back, ask for a change, then confirm or discard. Clear both sides when done. Once loaded, the cards work offline. They use written English and cannot arrange interpreting services. The [proposed pilot](docs/PILOT.md) tests whether this works for signers who prefer ASL. The structured pilot has not run.

**Follow up without uploading the recording.** If you prefer to watch the interpreter without interruptions, select **Keep alerts for later** before going live. After **End session**, open the review on your device. Choose **Keep as a question** on a held alert, then **Show my question**. Let the other person type back. You decide whether to ask for a change or confirm. Save just the unanswered questions or just the replies you confirmed. You can discard the recording without sending it for another reading. Live recognition already used the service.

**Try a line the AI did not flag.** In the [meeting](https://as-signed.adoranto737.workers.dev/check?sample=meeting), mark the Thursday alert as seen. On the greeting, choose **Check this line too**. Replay the original, ask for a reply or correct a reading. **Save open questions only** now includes the greeting and leaves out the meeting day. Choosing a line makes no API request. It stays labeled as your question, even if neither recognition system reported a problem.

**Check the day together.** Open the [team meeting](https://as-signed.adoranto737.workers.dev/check?sample=meeting). Choose **Ask again** and **Type a reply here**. Try “Friday”, then **Show reply to signer**. Ask for a change to “Thursday at ten”. Only **I confirm this reply** accepts the typed answer. **Save confirmed replies only** leaves out the transcript. No account, camera or network request to a recognition service is needed.

<table>
<tr>
<td width="25%"><img src="docs/images/reply-1.png" alt="Question card asking to check Thursday"></td>
<td width="25%"><img src="docs/images/reply-2.png" alt="The typed answer says Friday. The signer can ask for a change."></td>
<td width="25%"><img src="docs/images/reply-3.png" alt="The revised answer says Thursday at ten. Only the signer confirms."></td>
<td width="25%"><img src="docs/images/reply-4.png" alt="Confirmed reply stays separate from the machine readings. Undo remains available."></td>
</tr>
</table>

*Mobile browser walkthrough of the public sample. Both replies are scripted to illustrate a correction.*

**Try the review controls in a minute.** Open the [job interview](https://as-signed.adoranto737.workers.dev/check?sample=interview). Try **Mark this moment** under the video and **Replay bookmark 1**. You can revisit a detail even when the software missed it. Close the replay. Choose **Replay this moment**, turn on slow motion and compare “I led” with “I helped out”. Close the replay. Open the correction card, edit it and close it. Both lines still need your decision. Select **We cleared it up** on the first one, then **Save open questions only**. The file asks about the written proposal and leaves out the rest of the conversation. These steps use saved readings and require no API credit, camera or account.


| What you score | What to look at | Where |
| --- | --- | --- |
| **Impact for Deaf people** | One informal tester singled out the watch for everyday use. The signer chooses what appears on the wrist and when to interrupt. | [First user feedback](#first-user-feedback) · [Research](#why-it-matters) · [Pilot plan](docs/PILOT.md) |
| **Technical work** | Seven Sign-Speak interfaces, live and recorded. A comparison in three steps. 142 unit and 53 browser tests in CI | [IRIS 5](#what-iris-5-does-here), [Architecture](#architecture) |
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

A friend of the developer tried As Signed and said they could see themselves using it day to day. What stood out was getting an alert directly on the watch. They also said they felt able to control the app in use. This is the developer’s paraphrase of one informal trial.

**What we changed.** That feedback made us look more closely at what a wrist alert should reveal. In a busy room, a nearby person might see a name or appointment time on the watch. We kept the option to see the detail immediately and added a way to feel the cue while keeping conversation words off the watch and Android notification. We have no feedback on the new option yet.

| What you want during a conversation | Choose before going live | What appears |
| --- | --- | --- |
| Read the detail at a glance | **Show the detail and context** | A word such as Thursday and its context on the linked watch or Android notification |
| Feel a cue without displaying the words | **Hide conversation words** | A generic **Check a detail** prompt. The live page still shows the words |
| Watch the interpreter without interruptions | **Keep alerts for later** | No immediate word alerts. Review them after the session. Connection warnings remain visible |

[Open live settings](https://as-signed.adoranto737.workers.dev/check?live) to compare the choices before granting camera access. Hiding words changes notification content only. Live recognition still processes the conversation.

**What we know so far.** One person described a benefit they expect in everyday use. We have no daily usage counts or timed task results from that trial. The [watch demonstration](#on-your-wrist) and [browser tests](test/browser/site.pw.ts) show how the feature works. The [planned pilot](docs/PILOT.md) asks whether a wrist cue helps people confirm the right detail before the conversation moves on.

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
<td valign="top"><img src="docs/images/landlord.jpg" alt="A landlord, an interpreter and a tenant in a kitchen with a dripping tap. A tablet shows one line to check"><br><b>With the landlord, where we were wrong.</b> The interpreter said six days, as signed, and IRIS read two. Press <b>You misread me</b>, fix it, and the line settles. <a href="https://as-signed.adoranto737.workers.dev/check?sample=home">Open the sample</a></td>
</tr>
</table>

Not for emergencies, medical diagnosis or police: Sign-Speak's terms rule those out, and so do we.

## Everything it can do

| Feature | What you get |
| --- | --- |
| **Go live** | Camera or one shared call tab. Choose **Keep alerts for later** to focus on the interpreter. Live recognition continues and connection warnings remain visible |
| **I’m not sure** | Keep an alert as your question. Reopen it even if a fresh comparison is silent |
| **Type a reply here** | After a live session or in recorded review, let someone write back on the same screen. Ask for a change, discard it or confirm and save just their reply |
| **Mark this moment** | Bookmark an exchange yourself. Replay it after the session alongside any alerts and weak video intervals, even if the comparison missed the exchange |
| **Float over my call** | A small window on top of the call |
| **See it in ASL** | An avatar signs the spoken line for you |
| **Ask again** | A polite question for the call chat, or a large card in a room. It blames nobody |
| **What did I miss?** | The last things that were said, raised or not. An avatar can sign any of them |
| **Record or upload** | Both sides on one timeline. Press a line, and your own video plays that moment |
| **Show my correction** | During a live voicing alert, edit a large card and optionally ask Sign-Speak to read it out loud |
| **Review live alerts on this device** | After ending a session, revisit alerts and replay the local video without another upload. Discard it or explicitly upload it for a second reading |
| **Replay this moment** | See the original signing at normal or reduced speed alongside both readings |
| **Save open questions only** | Mark what you saw or clarified, undo decisions and save just the details that still need an answer |
| **Correct it, out loud** | Your correction in large letters, spoken to the room |
| **You misread me** | Fix our reading and compare again. The line settles if we were the ones who were wrong |
| **Key points** | Write what must be said before you go in. Each one is ticked when it was voiced |
| **You be the interpreter** | An avatar signs and you voice it, so you can test it alone |
| **Change a word** | Edit what was said and compare for real, with no camera |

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

**[Choose how long to wait](https://as-signed.adoranto737.workers.dev/check?live)** before turning on the camera. If the interpreter needs to finish a thought before signing the day, an early interruption could make it harder to follow. Under **Time for the interpreter to catch up**, choose a fixed wait of 9 or 12 seconds to turn off early checks. You can also keep alerts for later to avoid a flash or vibration. These choices stay in the open page. Comparing takes additional time.

The adaptive setting remains the default. The measurements below apply to that setting.

**[Production browser trial](docs/TIMING.md) · 10.99 to 6.98 seconds.** Median time from the final speech transcript to seeing Thursday fell by **4.01 seconds (36.5%)** in three runs per build. We used the live comparison service and simulated transcript arrivals for one script. The test excludes the time to recognize speech and signing.

The earlier build waited nine seconds for the interpreter and polled once per second. It could still be waiting after the interpreter had signed the next sentence. The browser now checks every quarter second. It can send a comparison after five seconds if a spoken weekday is missing, the number in that sentence is already in the finalized signing and a word from the next sentence follows it. The server must agree on the weekday. A day that arrives while the request runs cancels the early alert. Weak video still blocks alerts. Other cases keep the full wait.

| Evidence | What happened | What it measures |
| --- | --- | --- |
| [Original IRIS sessions](docs/REPLAY.md) | 10.2–10.9 seconds to six weekday alerts | Time from final speech recognition to the screen on the older build |
| [Offline replay](eval/timing.ts) | Five opportunities at 5.0–7.6 seconds across three of four omission sessions with no weak samples. None in three faithful sessions | Earliest eligible request, excluding server time. Five sessions with weak samples excluded. The faithful script did not say Thursday |
| [Browser regression tests](test/browser/site.pw.ts) | 5.43 seconds to a visible alert in one simulated run. A late draft containing Thursday suppressed the alert in a second test | Browser behavior with simulated recognition and a saved comparison. Real network and interpreter delays vary |

Run `bun eval/timing.ts` to reproduce the scheduling estimate. The logs retain only the last three phrases per update, so the replay approximates final segments by text. Earlier checks can cost one extra comparison per eligible sentence and may interrupt someone who signs the day later. We still need fresh live trials across signers and speaking speeds.

**What if the words change but the numbers match?** The [comparison tests](test/compare.test.ts) now cover “by six on Monday” versus “after six on Monday” and “over $30” versus “$30 or more”. The same number can change a deadline or who qualifies. The deployed service caught both [previously missed examples](docs/TIMING.md#do-deadlines-survive-comparison) and stayed quiet on both identical controls. These rules operate on transcripts. They cannot recover a word missed by both recognizers.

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
| Watch app, two live sessions in a Wear OS 5 emulator | "Thursday" on the watch **half a second to 2 seconds** after the page | An emulator cannot show the buzz. A real Wear OS watch comes next |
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
