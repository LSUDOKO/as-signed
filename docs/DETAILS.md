# As Signed | Demonstration, implementation and evaluation

[Back to the project](../README.md)

## Film chapters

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

## Watch privacy

| What you want during a conversation | Choose before going live | What appears |
| --- | --- | --- |
| Read the detail at a glance | **Show the detail and context** | A word such as Thursday and its context on the linked watch or Android notification |
| Feel a cue without displaying the words | **Hide conversation words** | A generic **Check a detail** prompt. The live page still shows the words |
| Watch the interpreter without interruptions | **Keep alerts for later** | No immediate word alerts. Review them after the session. Connection warnings remain visible |

You can inspect these choices before granting camera access. Hiding words changes notification content only. Live recognition still processes the conversation.

## Phone walkthrough

## On your phone

<table>
<tr>
<td width="62%" valign="top"><img src="images/phone.jpg" alt="A phone with a notification from As Signed: Thursday. Said aloud, not seen signed: The team meeting moves to Thursday at ten" width="100%"><br><br>
Put the phone on the table and point it at the interpreter. The <a href="https://github.com/LSUDOKO/as-signed/releases/latest">Android app</a> adds what a browser tab cannot do:
<ul>
<li>It <b>buzzes and posts a notification</b> with the word and the sentence.</li>
<li>It <b>keeps the screen on</b> while a session runs.</li>
<li><b>Share a video to it</b> from the gallery or a chat, and it is checked after you agree.</li>
<li>It <b>shares the record</b> through the normal Android share sheet.</li>
</ul>
On an iPhone, open the site in Safari.</td>
<td width="38%" valign="top"><img src="images/phone-app.gif" alt="The Android app on a Pixel 10: a sample is sent to Sign-Speak, comes back with one gold line about Thursday, Ask again opens a card, then live mode starts" width="100%"><br><sub>Recorded on a real Google Pixel 10.</sub></td>
</tr>
</table>

## Use cases

## Where it helps

It works both ways. **Someone speaks and it is signed to you**, or **you sign and an interpreter speaks for you**.

<table>
<tr>
<td width="50%" valign="top"><img src="images/clinic.jpg" alt="A patient, a doctor and an interpreter at a table. A tablet on the table shows two lines to check"><br><b>At the clinic.</b> Signed: "<b>15</b> milligrams". Spoken: "<b>fifty</b> milligrams". One press shows your correction in large letters, and says it out loud. <a href="https://as-signed.adoranto737.workers.dev/check?sample=clinic">Open the sample</a></td>
<td width="50%" valign="top"><img src="images/interview.jpg" alt="Two interviewers and an interpreter behind a table with a laptop that shows two lines to check"><br><b>In a job interview.</b> Signed: "<b>I led</b> a team". Spoken: "<b>I helped out</b>". <a href="https://as-signed.adoranto737.workers.dev/check?sample=interview">Open the sample</a></td>
</tr>
<tr>
<td valign="top"><img src="images/school.jpg" alt="A teacher, an interpreter and a parent in a classroom. A tablet shows one line to check"><br><b>At school.</b> Signed: "My son <b>doesn't have</b> any behavioral problems". Spoken: "My son <b>has had</b> a behavior problem". <a href="https://as-signed.adoranto737.workers.dev/check?sample=school">Open the sample</a></td>
<td valign="top"><img src="images/landlord.jpg" alt="A landlord, an interpreter and a tenant in a kitchen with a dripping tap. A tablet shows one line to check"><br><b>With the landlord, where we were wrong.</b> The interpreter said six days, as signed, and IRIS read two. Open <b>Fix our reading</b>, choose <b>You misread me</b>, correct the number, and the line settles. <a href="https://as-signed.adoranto737.workers.dev/check?sample=home">Open the sample</a></td>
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

[Every feature](TRY-IT.md#every-feature)

<table>
<tr>
<td width="50%" valign="top"><img src="images/laptop-live.gif" alt="Live mode in a browser. Words appear under Said aloud and Signed to you, then the screen turns gold: Thursday" width="100%"><br><b>Live, on the public site.</b> A real session with IRIS 5. Only waiting time is cut.</td>
<td width="50%" valign="top"><img src="images/laptop-try.gif" alt="Two copies is changed to five copies. The page compares and raises two lines: Thursday, and five against two" width="100%"><br><b>Change a word.</b> "Two copies" becomes "five copies", and it is raised three seconds later.</td>
</tr>
</table>

## API and live safeguards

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
- **Interpreters work seconds behind the speaker.** The usual wait is nine seconds after the final speech transcript. [A narrower weekday check](../README.md#when-can-the-alert-arrive-sooner) can start at five seconds if the signing has moved on.
- **On a weak upload the browser shrinks the picture, and IRIS then reads things nobody signed.** We ask the browser to drop frames before it shrinks the hands, measure what is really sent every 1.5 seconds, and raise nothing until the picture is clear.
- **The missing word can be signed while we are still checking.** We then read that sentence once more before interrupting anyone. The same holds for a voicing that arrives late. [Five browser tests](../test/browser/reliability.pw.ts) cover this and a comparison that hangs or fails. All five failed on the build before.
- **A confidence of 0.99 did not mean the reading was right.** So an alert shows what was said and what we read, and leaves the decision to the person who saw the signing.

## Comparison and limits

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

## Results and device tests

| What we tested | Result | What it means |
| --- | --- | --- |
| Said to you: changes raised | **24 of 30** | An earlier unseen set gave 23 of 30 |
| Said to you: faithful signing raised by mistake | **2 of 30** | The earlier set gave 9. We fixed the cause and then used this new set |
| Said for you: changes raised | **36, 39, 38 of 40** | Three runs |
| Said for you: faithful voicings raised by mistake | **4, 3, 3 of 40** | The same runs |
| Real Google Meet call | "Thursday" raised in **3 of 4** live sessions | One had a bad connection and raised nothing. One call, one clip, an avatar signing: it is not a rate |
| Live IRIS 5, twelve logged sessions | The left-out day raised in **5 of 6**, 10.2 to 10.9 seconds after the final speech transcript on the earlier build. **1 false alarm** in all twelve, since fixed | One avatar clip, and we tuned on it. The [13 sessions before](RESULTS.md#live-with-iris-5) had more false alarms, and they are published too |
| IRIS 5 on short avatar clips | A number or day misread in **7 of 24** | Why the app never blames the interpreter |
| Watch app, two live sessions in a Wear OS 5 emulator | "Thursday" on the watch **half a second to 2 seconds** after the page | These times apply only to the emulator. The [Samsung watch trial](../README.md#first-user-feedback) did not measure delivery time or confirm whether alerts came through the Wear OS app or phone notifications |
| Accessibility check (axe, WCAG 2.2 AA) | **0 violations** on five pages, two sizes and a live alert | Runs in CI on every change. A machine finds only some problems |

The comparison was tested on text, as if both sides had been read perfectly. In a real recording, a misread sign or a misheard word comes on top.

<details>
<summary><b>On real phones and computers</b> (BrowserStack device lab)</summary>
<br>
<table>
<tr>
<td width="20%"><img src="images/devices/pixel10-result.jpg" alt="Pixel 10, the app: one line to check, Thursday"></td>
<td width="20%"><img src="images/devices/pixel10-card.jpg" alt="Pixel 10, the app: a card that says, could you sign that again, please?"></td>
<td width="20%"><img src="images/devices/pixel10-live.jpg" alt="Pixel 10, the app in live mode: keep your eyes on your interpreter"></td>
<td width="20%"><img src="images/devices/iphone17-first.jpg" alt="iPhone 17, Safari: the first screen"></td>
<td width="20%"><img src="images/devices/iphone17-result.jpg" alt="iPhone 17, Safari: one line to check, Thursday"></td>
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
<td width="55%"><img src="images/devices/mac-safari.jpg" alt="Mac, Safari: the first screen in gold with the word Thursday"><br><sub>Mac, Safari 18.4</sub></td>
<td width="45%"><img src="images/devices/windows-edge.jpg" alt="Windows 11, Edge: the first screen in gold with the word Thursday"><br><sub>Windows 11, Edge</sub></td>
</tr>
</table>
</details>

## Commands and directories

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
| [`shared/`](../shared) | The comparison, the number reader and the types |
| [`worker/`](../worker) | The Cloudflare Worker: Sign-Speak client, daily limits, live sessions, and the link to the watch |
| [`src/`](../src) | The site and the app, in React |
| [`android/`](../android) | The Android app, and the watch app in [`android/watch`](../android/watch) |
| [`eval/`](../eval) | Test sentences, the script that scores them, the results and the live logs |
| [`test/`](../test) | Unit and browser tests |
| [`docs/`](../docs) | [How it works](HOW-IT-WORKS.md), [results](RESULTS.md), [privacy](PRIVACY.md) |
