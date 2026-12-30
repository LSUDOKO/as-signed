<p align="center">
  <img src="public/logo.svg" alt="As Signed logo: two lines run together, then one of them parts" width="112">
</p>

<h1 align="center">As Signed</h1>

<p align="center">
  <b>It was said. Did it reach you?</b><br>
  Your interpreter signs and you watch. When a day, a number or a "not" is spoken<br>
  and we do not see it signed, your screen turns yellow.
</p>

<p align="center">
  <img alt="Sign-Speak IRIS 5" src="https://img.shields.io/badge/Sign--Speak-IRIS%205%20live%20%2B%20recorded-1d2be8?style=for-the-badge&labelColor=0b1160">
  <img alt="Sign-Speak APIs used" src="https://img.shields.io/badge/APIs-7%20of%20Sign--Speak-1d2be8?style=for-the-badge&labelColor=0b1160">
  <img alt="Tests" src="https://img.shields.io/badge/tests-92%20passing-1d2be8?style=for-the-badge&labelColor=0b1160">
  <img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare-one%20Worker-1d2be8?style=for-the-badge&labelColor=0b1160">
  <img alt="License MIT" src="https://img.shields.io/badge/license-MIT-1d2be8?style=for-the-badge&labelColor=0b1160">
</p>

<p align="center">
  <a href="https://as-signed.adoranto737.workers.dev"><b>Open the site</b></a> ·
  <a href="https://as-signed.adoranto737.workers.dev/#try"><b>Change a word yourself</b></a> ·
  <a href="docs/RESULTS.md">Results and misses</a> ·
  <a href="docs/HOW-IT-WORKS.md">How it works</a> ·
  <a href="docs/PRIVACY.md">Privacy</a>
</p>

<p align="center">
  <a href="https://as-signed.adoranto737.workers.dev"><img src="docs/images/banner.jpg" alt="The first screen: an interpreter signs on a yellow page. It says: said aloud, we did not see it signed. Thursday." width="100%"></a>
</p>

## Important links

| What | Link |
| --- | --- |
| **Working prototype**, no account needed | [as-signed.adoranto737.workers.dev](https://as-signed.adoranto737.workers.dev) |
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

That is the real output for the scene on the first screen. The screen goes yellow with one word, **Thursday**, and two buttons: **Ask again** and **See it in ASL**. The rest of the time it stays blue and quiet, because eyes belong on the person signing. The signer is an avatar and the voice is generated.

**The other half works too.** When you sign and the interpreter speaks, As Signed shows what was said in your name: "I take 15 milligrams" that reached the doctor as "fifty milligrams".

### Why not just captions?

Captions show every word, in a second language, while you should be watching the interpreter. You cannot do both. As Signed reads the signing as well, so it can stay silent until there is something you did not get.

## For judges: three minutes

You do not need a camera, a Deaf signer or an interpreter.

1. Open [the site](https://as-signed.adoranto737.workers.dev) and wait eight seconds. Press **See it in ASL**, then **Ask again**.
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

## Ways to use it

<table>
<tr>
<td width="50%"><img src="docs/images/float.jpg" alt="A small yellow window over a video call: said aloud, we did not see it signed, Thursday"><br><b>In a video call.</b> Share one browser tab. A small window floats over Google Meet, Zoom or Teams. Nothing to install. (Illustration)</td>
<td width="50%"><img src="docs/images/result.jpg" alt="The result screen: the signing video with a timeline of both sides, next to one yellow line to check"><br><b>Record or upload.</b> Lines to check come first. Both sides share one timeline.</td>
</tr>
<tr>
<td><img src="docs/images/try.jpg" alt="Four spoken lines that can be edited next to the fixed signing, with yellow results below"><br><b>Change a word.</b> Edit what was said and compare again.</td>
<td><img src="docs/images/interpret.jpg" alt="You be the interpreter: a signing avatar next to a box to record or type a voicing"><br><b>Try the other half.</b> An avatar signs and you voice it.</td>
</tr>
</table>

In a room, point a phone or laptop at the interpreter instead. **Key points** help when you are the one signing: write what must be said before you go in, and each point is ticked when it has been voiced.

## How Sign-Speak is used

| Sign-Speak API | What it does here |
| --- | --- |
| `POST /files`, `DELETE /files/{id}` | One upload holds the signing and the voice, so both sides share one clock. It is deleted when both have been read |
| `POST /sign/translations` with `iris.5.gaze` | Reads the signing into timed sentences. Each raised line plays its own few seconds of video |
| `POST /audio/transcriptions` with `asr.1` | Hears the speech in the same file |
| Realtime over WebRTC, `slr` and `asr` together | Live mode with `iris.5.glance`. An interpreter hardly stops signing, so that side uses continuous recognition. A Deaf person signs in turns, so that side uses sign activity detection |
| `POST /sign/generations` with `slg.3.md` | "See it in ASL": signs the spoken words for you. It also made the sample signers |
| `POST /audio/speech` with `tts.1` | Says a correction out loud |
| `POST /feedback` | Sends the signer's own correction of a misread line, only if they tick the box |

Remove Sign-Speak and nothing is left: the product is the distance between what IRIS reads and what the room hears.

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
2. **Settle.** Code reads the numbers, days and months on both sides. "Twelve hundred dollars" equals "$1,200", and "half past six" equals "6:30". A number that never arrived is always raised.
3. **Read again.** The model reads each remaining line as someone who got only the other side. A reworded line stays raised only when both readings agree.

If the comparison fails, the app shows both sides and claims nothing. More in [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md).

## What we measured

| What | Result | What it means |
| --- | --- | --- |
| Said to you, unseen test: changes it raised | **24 of 30** | Text pairs written by a separate AI that never saw our code or rules |
| Said to you, unseen test: faithful signing raised by mistake | **2 of 30** | An earlier unseen set gave 9 of 30, with 23 of 30 raised. We fixed the cause and then used this new set |
| Said for you, unseen test: changes it raised | **36, 39, 38 of 40** | Three runs, first try |
| Said for you, unseen test: faithful voicings raised by mistake | **4, 3, 3 of 40** | The same run |
| Live IRIS 5, camera and shared tab | The left-out day was raised in 3 of 3 sessions, about 10 seconds after it was said. Of 2 faithful sessions, one stayed quiet and **one gave a false alarm** | IRIS 5 read "two copies" as "a copy". Five short runs with avatar clips, too few for a rate |
| Short avatar clips where IRIS 5 misread a number or day badly enough to raise it | **7 of 24** | An avatar is not a person, so this does not say how well IRIS reads people |
| Real browsers | iPhone 16 with Safari: the first screen. Chrome on Linux: everything, live mode included | Live mode on a phone, and a real Google Meet, Zoom or Teams call, are not tested yet |
| Automated accessibility check (axe, WCAG 2.2 AA) | **0 real violations** on 11 screens | One contrast report was the layer behind the text. A machine finds only some problems |

The comparison was tested on text alone, as if both sides had been read perfectly. In a real recording, a misread sign or a misheard word comes on top.

The row about avatar clips is the most important one for the design. A confidence of 0.99 did not mean the reading was right. So the yellow screen shows what was said, which you can use either way, and it never says what the interpreter did.

**No Deaf signer and no working interpreter has tested this yet.** We say so on the site too. A pilot with both comes before anything else.

## Accessibility

- The screen never relies on sound. Alerts are light, text and vibration.
- Colour is never the only cue: yellow always comes with the sentence that explains it.
- Short explanations are available in ASL, signed by an avatar and labelled as such.
- Plain English in short sentences, since English is a second language for many Deaf people.
- Full keyboard use, visible focus, buttons of 44 px or more, and no motion next to signing video while it plays. With `prefers-reduced-motion` nothing plays by itself.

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
| `bun run check` | Types, tests and build, the same as CI |
| `bun eval/asl.ts` | Scores speech into signing on the unseen set. Needs `SARVAM_API_KEY` |
| `bun run eval` | Scores signing into speech. Needs `SARVAM_API_KEY` |
| `bunx wrangler deploy` | Deploys. Set the two keys with `wrangler secret put` first |

## What is in the repo

| Path | What is there |
| --- | --- |
| [`shared/`](shared) | The comparison, the number reader and the types. No browser or server code |
| [`worker/`](worker) | The Cloudflare Worker: Sign-Speak client, daily limits, live sessions |
| [`src/`](src) | The site and the app, in React |
| [`eval/`](eval) | Test sentences, the script that scores them, and the results |
| [`test/`](test) | Unit tests |
| [`docs/`](docs) | How it works, results, privacy |

## Honest limits

- IRIS 5 and speech-to-text both get words wrong, including numbers and medicine names. `asr.1` never wrote "penicillin" correctly in the recordings we tried.
- Small changes of shade, such as "sick" for "dizzy", can pass without being raised.
- The comparison is in English. ASL carries meaning in space and on the face that an English sentence can lose.
- Speech into signing raises only days, numbers, "not" and conditions. A person or place that was not signed is listed, not raised, because our reading of signs slips there most.
- In a call, IRIS needs to see one signer. Pin the interpreter so they fill the tab.
- Live mode ends after 3 minutes on this demo, and there are daily limits, because the site is open to everyone.
- It is not evidence for a court or a complaint. It is a reason to ask "can we check that?"

## What was made for this hackathon

All of it: the idea, the code, the design, the sample scenes and the test sentences were made between 29 and 31 December 2026. Open-source libraries: React, Vite and GSAP. Font: Outfit, under the Open Font License.

## License

[MIT](LICENSE)
