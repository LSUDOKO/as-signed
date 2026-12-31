<p align="center">
  <img src="public/logo.svg" alt="As Signed logo: a gold line and a blue line run together, then the gold one parts" width="112">
</p>

<h1 align="center">As Signed</h1>

<p align="center">
  <b>It was said. Did it reach you?</b><br>
  Your interpreter signs and you watch. When a day, a number or a "not" is spoken<br>
  and we do not see it signed, your screen turns yellow. On a computer, over a video call, or on a phone.
</p>

<p align="center">
  <img alt="Sign-Speak IRIS 5" src="https://img.shields.io/badge/Sign--Speak-IRIS%205%20live%20%2B%20recorded-5b78ff?style=for-the-badge&labelColor=05070d">
  <img alt="Sign-Speak APIs used" src="https://img.shields.io/badge/APIs-7%20of%20Sign--Speak-5b78ff?style=for-the-badge&labelColor=05070d">
  <img alt="Tests" src="https://img.shields.io/badge/tests-102%20unit%20%2B%2020%20browser-5b78ff?style=for-the-badge&labelColor=05070d">
  <img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare-one%20Worker-5b78ff?style=for-the-badge&labelColor=05070d">
  <img alt="License MIT" src="https://img.shields.io/badge/license-MIT-5b78ff?style=for-the-badge&labelColor=05070d">
</p>

<p align="center">
  <a href="https://as-signed.adoranto737.workers.dev"><b>Open the site</b></a> ·
  <a href="https://as-signed.adoranto737.workers.dev/#try"><b>Change a word yourself</b></a> ·
  <a href="https://github.com/LSUDOKO/as-signed/releases/latest"><b>Android app</b></a> ·
  <a href="docs/RESULTS.md">Results and misses</a> ·
  <a href="docs/HOW-IT-WORKS.md">How it works</a> ·
  <a href="docs/PRIVACY.md">Privacy</a>
</p>

<p align="center">
  <a href="https://as-signed.adoranto737.workers.dev"><img src="docs/images/banner.jpg" alt="The first screen: an interpreter signs between a gold and a blue glass ribbon. The page is gold and says: said aloud, we did not see it signed. Thursday." width="100%"></a>
</p>

**The idea:** most sign language tools step in when there is no interpreter. As Signed is for when there **is** one. It reads the interpreter's signing with IRIS 5, hears the room, compares the two **by meaning**, and speaks up only when a fact went missing. The Deaf person learns it while they can still ask.

**It is measured, and the misses are published.** On 60 unseen sentences it raised **24 of 30** missing facts and **2 of 30** faithful ones by mistake, on the first try. The logs of the live sessions with IRIS 5 are in the repository, bad ones included. [All results](docs/RESULTS.md)

**It works today** in a room through the camera, over a browser tab that you share, on a recording, and as an Android app that buzzes. No account, no camera and no signer needed to try it.

## See it running

Screen recordings of the real thing. Nothing is sped up. Only waiting time is cut.

**On a laptop, live.** The page listens, IRIS 5 reads the signing, and the screen turns yellow because "Thursday" was said and we did not see it signed.

<img src="docs/images/laptop-live.gif" alt="Live mode in a browser. The screen is dark while words appear under Said aloud and Signed to you. Then it turns yellow and says: Thursday" width="100%">

<sub>A real session with IRIS 5 on the public site. The signer is an avatar clip played in as the camera, and the voice is generated.</sub>

<table>
<tr>
<td width="32%" valign="top"><img src="docs/images/phone-app.gif" alt="The Android app: a sample is sent to Sign-Speak, comes back with one yellow line about Thursday, Ask again opens a card, then live mode starts" width="100%"></td>
<td valign="top"><b>The Android app on a real Google Pixel 10.</b> It sends the sample to Sign-Speak, shows the one line to check, opens the card for <b>Ask again</b>, and then goes live with the phone's own camera.<br><br><img src="docs/images/laptop-try.gif" alt="Two copies is changed to five copies. The page compares and raises two lines: Thursday, and five against two" width="100%"><br><b>Change a word.</b> "Two copies" becomes "five copies". The answer comes from the real comparison, in three seconds here.</td>
</tr>
</table>

**On real devices.** Screenshots from phones and computers in the BrowserStack device lab, not mockups:

<table>
<tr>
<td width="20%"><img src="docs/images/devices/pixel10-result.jpg" alt="Pixel 10, the app: one line to check, Thursday"></td>
<td width="20%"><img src="docs/images/devices/pixel10-card.jpg" alt="Pixel 10, the app: a card that says, could you sign that again, please? I did not see this part: Thursday"></td>
<td width="20%"><img src="docs/images/devices/pixel10-live.jpg" alt="Pixel 10, the app in live mode: keep your eyes on your interpreter"></td>
<td width="20%"><img src="docs/images/devices/iphone17-first.jpg" alt="iPhone 17, Safari: the first screen"></td>
<td width="20%"><img src="docs/images/devices/iphone17-result.jpg" alt="iPhone 17, Safari: one line to check, Thursday"></td>
</tr>
<tr>
<td align="center"><sub>Pixel 10, app<br>read for real</sub></td>
<td align="center"><sub>Pixel 10, app<br>Ask again</sub></td>
<td align="center"><sub>Pixel 10, app<br>live, connected</sub></td>
<td align="center"><sub>iPhone 17, Safari<br>first screen</sub></td>
<td align="center"><sub>iPhone 17, Safari<br>saved sample</sub></td>
</tr>
</table>
<table>
<tr>
<td width="55%"><img src="docs/images/devices/mac-safari.jpg" alt="Mac, Safari: the first screen in yellow with the word Thursday"></td>
<td width="45%"><img src="docs/images/devices/windows-edge.jpg" alt="Windows 11, Edge: the first screen in yellow with the word Thursday"></td>
</tr>
<tr>
<td align="center"><sub>Mac, Safari 18.4: the replay on the first screen</sub></td>
<td align="center"><sub>Windows 11, Edge: the replay on the first screen</sub></td>
</tr>
</table>

The lab phone had nobody signing in front of it, so its live screen stays empty. A live alert on a phone and its buzz still have to be tested with people.

## On your wrist, step by step

You watch the interpreter, so you may not look at the laptop or the phone. The watch app turns gold and buzzes when something needs you.

<img src="docs/images/watch-live.gif" alt="A web page and a round watch side by side. The page is in live mode. It turns yellow with the word Thursday, and the watch turns gold with the same word" width="100%">

<sub>One real live session with IRIS 5 on the public site, both screens recorded in the same run and shown with their own timing. The watch is a Wear OS emulator, not a watch on a wrist. The signer is an avatar clip played in as the camera, and the voice is generated. Waiting time is cut.</sub>

<table>
<tr>
<td width="20%"><img src="docs/images/watch/1-code.png" alt="Watch: open As Signed, press Go live, and type a code of six letters and digits"></td>
<td width="20%"><img src="docs/images/watch/2-linked.png" alt="Watch: linked, not live"></td>
<td width="20%"><img src="docs/images/watch/3-live.png" alt="Watch: live now, eyes on your interpreter"></td>
<td width="20%"><img src="docs/images/watch/4-alert.png" alt="Watch, all gold: said aloud, we did not see it signed. Thursday"></td>
<td width="20%"><img src="docs/images/watch/5-seen.png" alt="Watch: dark again, live now"></td>
</tr>
<tr>
<td valign="top"><b>1. Open the watch app.</b> It shows a code.</td>
<td valign="top"><b>2. Link it.</b> On the site, press <b>Go live</b>, open <b>Show alerts on a watch too</b> and type the code.</td>
<td valign="top"><b>3. Start.</b> The watch stays dark. Watch your interpreter.</td>
<td valign="top"><b>4. A word was said and we did not see it signed.</b> The watch buzzes and shows it.</td>
<td valign="top"><b>5. Press "I saw it"</b> on the page, and the watch goes dark. A tap on the watch clears only the watch.</td>
</tr>
</table>

What happens behind it:

```mermaid
flowchart TD
  A[Interpreter and speaker] -->|live video and sound| B[Sign-Speak<br/>IRIS 5 and speech-to-text]
  B -->|two texts| C[Live page<br/>on laptop or phone]
  C -->|compare by meaning| D{Said, but<br/>not seen signed?}
  D -->|no| E[Everything stays dark]
  D -->|yes| F[The page turns yellow]
  F -->|word and sentence| G[Our Worker<br/>in memory only]
  G -->|the watch is already waiting| H[The watch buzzes<br/>and turns gold]
```

- The watch talks to the site itself over the internet. It needs no phone and no account.
- The code can only be used to send. Reading needs a long secret that only the watch and our server have. The code ends after 4 hours.
- When no session runs, the watch says **Not live**, also within about a minute if the laptop sleeps or loses its network. A dark watch must not look like "nothing was missed".

**Tested on a Wear OS 5 emulator only.** We have not tried it on a real watch, so nobody has felt the buzz yet. Build it from [`android/watch`](android/watch), or let GitHub [film it again](.github/workflows/watch.yml).

## Important links

| What | Link |
| --- | --- |
| **Working prototype**, no account needed | [as-signed.adoranto737.workers.dev](https://as-signed.adoranto737.workers.dev) |
| **Android app** (APK, Android 10 or newer) | [Latest release](https://github.com/LSUDOKO/as-signed/releases/latest) |
| **Change a word** and compare for real, no camera needed | [/#try](https://as-signed.adoranto737.workers.dev/#try) |
| What was said **to** you: the team meeting, already read | [/check?sample=meeting](https://as-signed.adoranto737.workers.dev/check?sample=meeting) |
| What was said **for** you: the clinic, already read | [/check?sample=clinic](https://as-signed.adoranto737.workers.dev/check?sample=clinic) |
| You be the interpreter: an avatar signs, you voice it | [/check?interpret](https://as-signed.adoranto737.workers.dev/check?interpret) |
| A result where **we** were the ones who got it wrong | [/check?sample=home](https://as-signed.adoranto737.workers.dev/check?sample=home) |
| Every test sentence, with the misses | [docs/RESULTS.md](docs/RESULTS.md) |
| Architecture and the comparison, step by step | [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md) |
| What is recorded, sent, kept and deleted | [docs/PRIVACY.md](docs/PRIVACY.md) |

## In one minute

A manager says: **"The team meeting moves to Thursday at ten."** The interpreter is a few seconds behind, and signs: **"The team meeting will be at ten."**

The Deaf colleague watches the interpreter. The signing is clear and complete. Nothing on the screen or in the room says that a word is missing. They come on the wrong day.

As Signed listens to the room and reads the signing at the same time:

| Said aloud (speech-to-text) | | Signed to you (IRIS 5) |
| --- | :---: | --- |
| Thanks for coming everyone. | = | Thank you for coming. |
| The team meeting moves to **Thursday** at ten. | ≠ | The team meeting will be at 10:00. |
| If you can't come, please send me an email and bring two copies of the report. | = | If you can't come, please send me an email, and bring two copies of the report. |

That is the real output for the scene on the first screen. The screen goes yellow with one word, **Thursday**, and two buttons: **Ask again** and **See it in ASL**. The rest of the time it stays dark and quiet, because eyes belong on the person signing. The signer is an avatar and the voice is generated.

<p align="center"><img src="docs/images/hero.jpg" alt="The same page while nothing is wrong: dark, with the words as signed in chrome and the interpreter between them" width="100%"></p>

The look carries the meaning. **Blue is what was signed. Gold is what was said.** Two ribbons run together, and when something is said and not signed, the gold one parts.

**The other half works too.** When you sign and the interpreter speaks, As Signed shows what was said in your name: "I take 15 milligrams" that reached the doctor as "fifty milligrams".

### Why not just captions?

Captions show every word, in a second language, while you should be watching the interpreter. You cannot do both. As Signed reads the signing as well, so it can stay silent until there is something you did not get.

## For judges: three minutes

You do not need a camera, a Deaf signer or an interpreter.

1. Open [the site](https://as-signed.adoranto737.workers.dev) and wait eight seconds. Press **See it in ASL**, then **Ask again**. This part is a replay of a saved, real reading.
2. Scroll to [Change a word](https://as-signed.adoranto737.workers.dev/#try). Edit what was said in any words you like and press **Check it**. Rephrasing stays quiet. A new day, number, "not" or "if" does not.
3. Open [the team meeting](https://as-signed.adoranto737.workers.dev/check?sample=meeting) to see both sides on one timeline.
4. On [the start screen](https://as-signed.adoranto737.workers.dev/check), press **Read it live now** under a sample to send it through the Sign-Speak API while you watch.
5. **Go live**, in Chrome on a computer: play a signing video with speech in one tab, press **Use my call tab**, choose that tab with its audio, then **Float over my call**.
6. For the other half, open [Calling the landlord](https://as-signed.adoranto737.workers.dev/check?sample=home). There IRIS read "two days" for six. Press **You misread me** and type the right number.

## Why it matters

- In a 2024 study, 19 deaf adults watched the same ten-minute art lesson through working school interpreters and answered **41.6%** of the questions correctly. 16 hearing adults who listened to the teacher answered **94.5%**. Through a top interpreter who knew the lesson, the deaf adults judged it 94.3% clear and complete, so loss is not fate. One of them said: **"I shouldn't have to assume or guess."** ([Crume and Langer, 2024](https://doi.org/10.1093/jdsade/enae053)) It is one lesson and small groups, so read it as a sign of the problem and not as a rate for all interpreting.
- The other direction is just as hidden. Asked about judging it, a Deaf leader said: "It is however hard for me to assess that, **it's even impossible**." ([Haug and others, 2017](https://doi.org/10.1556/084.2017.18.1.5), 14 Deaf leaders in 7 countries)
- Deaf academics describe **pausing to lipread the interpreter**, and watching whether people laugh at the right moment. ([O'Brien and others, 2023](https://doi.org/10.12807/ti.115202.2023.a02))

Quality tools for interpreting exist, and they report to the hospital or the agency. This one reports to the Deaf person, while there is still time to ask.

## What it raises, and what it never does

| It raises | It stays quiet about |
| --- | --- |
| A number, day, date or time | Different words, order, politeness, style |
| A "not" that was lost or added | Greetings and small talk |
| An "if", "until" or "unless" that got lost | ASL grammar: topic first, plainer words, merged sentences |
| For what was said in your name: also a different medicine, person, place or thing, and whole statements | Anything it cannot compare. It says so |

It never scores an interpreter and never uses the word mistake. It says **"Said aloud. We did not see it signed"**, because any of three things can be true: the word was not signed, IRIS missed it, or speech-to-text misheard. The Deaf person decides, and "Ask again" blames nobody.

## Where it helps

<img src="docs/images/places.jpg" alt="Four scenes: in class, at work, in a job interview, with the landlord" width="100%">

| Place | What was said | How |
| --- | --- | --- |
| In class | "The exam is on Tuesday, chapters four to six." | A phone pointed at the interpreter, or the recorded lecture in the evening |
| At work | "The team meeting moves to Thursday." | In the room, or floating over the call |
| In a job interview | You signed "I led the project." Did they hear "I helped out"? | Key points, ticked when they were voiced |
| With the landlord | "The rent goes up in March." | A date to act on |

Not for emergencies, medical diagnosis or police: Sign-Speak's terms rule those out, and so do we.

## Ways to use it

<table>
<tr>
<td width="50%"><img src="docs/images/float.jpg" alt="A small yellow window over a video call: said aloud, we did not see it signed, Thursday"><br><b>In a video call.</b> Share one browser tab. A small window floats over Google Meet, Zoom or Teams. Nothing to install. (Illustration. A real call has not been tested yet)</td>
<td width="50%"><img src="docs/images/result.jpg" alt="The result screen: the signing video with a timeline of both sides, next to one yellow line to check"><br><b>Record or upload.</b> Lines to check come first. Both sides share one timeline.</td>
</tr>
<tr>
<td><img src="docs/images/try.jpg" alt="Four spoken lines that can be edited next to the fixed signing, with yellow results below"><br><b>Change a word.</b> Edit what was said and compare again.</td>
<td><img src="docs/images/interpret.jpg" alt="You be the interpreter: a signing avatar next to a box to record or type a voicing"><br><b>Try the other half.</b> An avatar signs and you voice it.</td>
</tr>
<tr>
<td colspan="2"><img src="docs/images/phone.jpg" alt="A phone on a stand and a watch, both gold, with the word Thursday"><br><b>On the table.</b> The phone buzzes and turns gold. (Illustration with a real screen of the app)</td>
</tr>
</table>

During a live session, **What did I miss?** lists the last things that were said. An avatar can sign any of them.

In a room, point a phone or laptop at the interpreter instead. **Key points** help when you are the one signing: write what must be said before you go in, and each point is ticked when it has been voiced.

## The Android app

Install the APK from the [latest release](https://github.com/LSUDOKO/as-signed/releases/latest). Android asks you to allow installs from your browser, because the app is not in the Play Store. The code is in [`android/`](android).

It opens the same site, and adds what a browser tab cannot do:

- **It buzzes on the table and posts a notification** with the word and the sentence. Android can pass notifications on to a paired watch, which we have not tested. The [watch app](#on-your-wrist-step-by-step) does not need this.
- **It keeps the screen on** while a session runs.
- **Share a video to it** from the gallery or a chat, and it is checked after you agree.
- **It shares the record** through the normal Android share sheet.

Version 1.0 was tested on a real Pixel 10 with Android 16 ([recording](#see-it-running)). That test found two faults, both fixed: the keyboard covered half of the "Ask again" card, and a grey play icon stood where the camera picture belongs.

On an iPhone, open the site in Safari.

## How Sign-Speak is used

| Sign-Speak API | What it does here |
| --- | --- |
| `POST /files`, `DELETE /files/{id}` | One upload holds the signing and the voice, so both sides share one clock. It is deleted when both have been read |
| `POST /sign/translations` with `iris.5.gaze` | Reads a recording into timed sentences. Each raised line plays its own few seconds of video. (The team meeting sample was read with `iris.5.glance`, the model that live mode uses) |
| `POST /audio/transcriptions` with `asr.1` | Hears the speech in the same file |
| Realtime over WebRTC, `slr` and `asr` together | Live mode with `iris.5.glance`. An interpreter hardly stops signing, so that side uses continuous recognition. A Deaf person signs in turns, so that side uses sign activity detection |
| `POST /sign/generations` with `slg.3.md` | "See it in ASL": signs the spoken words for you. It also made the sample signers |
| `POST /audio/speech` with `tts.1` | Says a correction out loud |
| `POST /feedback` | Sends the signer's own correction of a misread line, only if they tick the box |

Every reading of signs, every spoken word heard and every signed answer comes from Sign-Speak. A language model and our own code only compare the two texts.

## Architecture

```mermaid
flowchart LR
  A[Camera and microphone,<br/>or one call tab] -->|one recording| W[Cloudflare Worker<br/>keys, daily limits]
  W -->|same file| I[IRIS 5<br/>reads the signing]
  W -->|same file| S[Speech-to-text<br/>hears the voice]
  I --> C[Compare by meaning]
  S --> C
  C -->|line up, name differences| L[Sarvam 105B]
  C -->|settle numbers and conditions| R[Plain code]
  C --> U[Lines to check first]
  U -->|sign it back, say it out loud| W
  A <-->|live video, WebRTC| I
```

The comparison has three steps, because a language model alone raised too much:

1. **Line up.** The model splits the source side into statements, finds the words that carry each one on the other side, and names what differs.
2. **Settle.** Code reads the numbers, days and months on both sides. "Twelve hundred dollars" equals "$1,200", and "half past six" equals "6:30". A spoken number that is nowhere in the signing we read is raised, unless the second look finds it said another way.
3. **Read again.** The model reads each remaining line as someone who got only the other side. A reworded line stays raised only when both readings agree.

A quiet screen is not a promise: the unseen test missed 6 of 30 changes. The live screen says so all the time, and "What did I miss?" shows the last spoken sentences whether they were raised or not. If the comparison fails, the app shows both sides and claims nothing. A live alert also shows what we read in the signing, because the person watching saw it and can judge better than we can. More in [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md).

## What we measured

| What | Result | What it means |
| --- | --- | --- |
| Said to you, unseen test: changes it raised | **24 of 30** | Text pairs written by a separate AI that never saw our code or rules |
| Said to you, unseen test: faithful signing raised by mistake | **2 of 30** | An earlier unseen set gave 9 of 30, with 23 of 30 raised. We fixed the cause and then used this new set |
| Said for you, unseen test: changes it raised | **36, 39, 38 of 40** | Three runs, first try |
| Said for you, unseen test: faithful voicings raised by mistake | **4, 3, 3 of 40** | The same run |
| Live IRIS 5, twelve recorded sessions, logs in the repository | The left-out day was raised in **5 of 6** sessions, 10 to 11 seconds after it was said. The sixth had no usable connection, and the page said so. **1 false alarm** in all twelve, when the connection failed in the middle of a comparison. That is fixed, with a test | One avatar clip, and we fixed the rules on that same clip, so this is not a rate. Only two of the six faithful sessions had a good connection all the time. The [13 sessions before](docs/RESULTS.md#live-with-iris-5) had more false alarms, and they are published too |
| Short avatar clips where IRIS 5 misread a number or day badly enough to raise it | **7 of 24** | An avatar is not a person, so this does not say how well IRIS reads people |
| Real browsers and phones | The first screen with its yellow alert: iPhone 17 (Safari), Mac (Safari 18.4), Windows 11 (Edge). The first screen and the live start page: Pixel 9 (Chrome). The Android app 1.0 on a Pixel 10 (Android 16): a sample read by Sign-Speak, "Ask again", and live mode with its own camera, connected to IRIS 5. Everything: Chrome on Linux | The lab phone had nobody signing in front of it. A live alert on a phone, a real Wear OS watch, and a Zoom or Teams call are not tested yet |
| A real Google Meet call | 31 December 2026: four live sessions, with a signing avatar as the second person in the call. "Thursday" was raised in **three of four**. The fourth had a bad connection and raised nothing | One call, one clip and an avatar. It is not a rate, and it is not an interpreter |
| An ordinary watch | A test alert from the Android app reached a Noise ColorFit Pro 5 as a normal phone notification, with the word and the sentence | We sent the alert by hand. It did not come from a live session |
| The watch app Two real live sessions with a Wear OS 5 emulator. Both raised "Thursday" on the page and on the watch, about 2 seconds and half a second after the page. In the first, the watch wrongly said "No connection" for 4 seconds just before. The app now asks once more before it says so, and the server answers sooner. The second session, which is the recording above, was clean, but one clean session does not prove the fix | Two sessions show that it works. They are not a rate, and an emulator cannot show the buzz |
| Automated accessibility check (axe, WCAG 2.2 AA) | **0 violations**: five pages at phone and computer size, the gold first screen and a live alert | Runs in CI on every change ([`test/browser`](test/browser)). A machine finds only some problems, and it cannot judge text over a gradient |

The comparison was tested on text alone, as if both sides had been read perfectly. In a real recording, a misread sign or a misheard word comes on top.

The row about avatar clips is the most important one for the design. A confidence of 0.99 did not mean the reading was right. So the yellow screen shows what was said, which you can use either way, and it never says what the interpreter did.

**No Deaf signer and no working interpreter has tested this yet.** We say so on the site too. A pilot with both comes before anything else.

## What else exists

We read the public entries and tools we could find. These are the closest, and they do something different:

- [AccessGap](https://github.com/lumuti118/accessgap) finds stretches of a recording where speech goes on and nobody signs, for the people who produce it. As Signed compares the **meaning** of both sides, **live**, for the Deaf person.
- Extensions that translate signing in a video call help when there is **no** interpreter. As Signed is for when there is one.
- Interpreting quality tools report to an agency, afterwards.

## Accessibility

- The screen never relies on sound. Alerts are light, text and vibration.
- Colour is never the only cue: yellow always comes with the sentence that explains it.
- Short explanations are available in ASL, signed by an avatar and labelled as such.
- Plain English in short sentences, since English is a second language for many Deaf people.
- Full keyboard use, visible focus and buttons of 44 px or more. On the timeline, short pieces of signing can be narrower, down to 24 px. Ribbons never pass in front of the signer. With `prefers-reduced-motion` nothing plays by itself.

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

## What is in the repo

| Path | What is there |
| --- | --- |
| [`shared/`](shared) | The comparison, the number reader and the types. No browser or server code |
| [`worker/`](worker) | The Cloudflare Worker: Sign-Speak client, daily limits, live sessions, and the link to the watch |
| [`src/`](src) | The site and the app, in React |
| [`android/`](android) | The Android app, and the watch app in [`android/watch`](android/watch) |
| [`eval/`](eval) | Test sentences, the script that scores them, and the results |
| [`test/`](test) | Unit and browser tests |
| [`docs/`](docs) | How it works, results, privacy |

## Honest limits

- IRIS 5 and speech-to-text both get words wrong, including numbers and medicine names. `asr.1` never wrote "penicillin" correctly in the recordings we tried.
- Small changes of shade, such as "sick" for "dizzy", can pass without being raised.
- The comparison is in English. ASL carries meaning in space and on the face that an English sentence can lose.
- Speech into signing raises only days, numbers, "not" and conditions. A person or place that was not signed is listed, not raised, because our reading of signs slips there most.
- In a call, IRIS needs to see one signer. Pin the interpreter so they fill the tab.
- Live mode ends after 3 minutes on this demo, and there are daily limits, because the site is open to everyone.
- Live mode needs a steady upload. On a weak connection the browser shrinks the picture and IRIS reads nonsense, so the page says "Weak connection" and raises nothing until it is clear.
- It is not evidence for a court or a complaint. It is a reason to ask "can we check that?"

## What was made for this hackathon

All of it: the idea, the code, the design, the sample scenes and the test sentences were made between 29 and 31 December 2026. Open-source libraries: React, Vite, GSAP and three.js. The four place pictures and the phone picture were generated with AI. Font: Outfit, under the Open Font License.

## License

[MIT](LICENSE)
