<p align="center">
  <img src="public/logo.svg" alt="As Signed logo: two lines run together, then one of them parts" width="112">
</p>

<h1 align="center">As Signed</h1>

<p align="center">
  <b>Know what was said in your name.</b><br>
  You sign. An interpreter speaks for you. As Signed reads both with Sign-Speak,<br>
  lines them up by meaning, and shows you the lines worth checking.
</p>

<p align="center">
  <img alt="Sign-Speak IRIS 5" src="https://img.shields.io/badge/Sign--Speak-IRIS%205%20live%20%2B%20recorded-5b78ff?style=for-the-badge&labelColor=05070d">
  <img alt="Sign-Speak APIs used" src="https://img.shields.io/badge/APIs-7%20of%20Sign--Speak-a9b9ff?style=for-the-badge&labelColor=05070d">
  <img alt="Tests" src="https://img.shields.io/badge/tests-68%20passing-ffb27a?style=for-the-badge&labelColor=05070d">
  <img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare-one%20Worker-e08345?style=for-the-badge&labelColor=05070d">
  <img alt="License MIT" src="https://img.shields.io/badge/license-MIT-8c94ad?style=for-the-badge&labelColor=05070d">
</p>

<p align="center">
  <a href="https://as-signed.adoranto737.workers.dev"><b>Open the site</b></a> ·
  <a href="https://as-signed.adoranto737.workers.dev/check?interpret"><b>Try it alone</b></a> ·
  <a href="docs/RESULTS.md">Results and misses</a> ·
  <a href="docs/HOW-IT-WORKS.md">How it works</a> ·
  <a href="docs/PRIVACY.md">Privacy</a>
</p>

<p align="center">
  <a href="https://as-signed.adoranto737.workers.dev"><img src="docs/images/banner.jpg" alt="As Signed: two glass ribbons, blue and apricot, travel together and then part" width="100%"></a>
</p>

## Important links

| What | Link |
| --- | --- |
| **Working prototype**, no account needed | [as-signed.adoranto737.workers.dev](https://as-signed.adoranto737.workers.dev) |
| **Try it alone**: a sample signer signs, you are the interpreter | [/check?interpret](https://as-signed.adoranto737.workers.dev/check?interpret) |
| A real result, already read | [/check?sample=clinic](https://as-signed.adoranto737.workers.dev/check?sample=clinic) |
| A result where **we** were the ones who got it wrong | [/check?sample=home](https://as-signed.adoranto737.workers.dev/check?sample=home) |
| Every test sentence, with the misses | [docs/RESULTS.md](docs/RESULTS.md) |
| Architecture and the comparison, step by step | [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md) |
| What is recorded, sent, kept and deleted | [docs/PRIVACY.md](docs/PRIVACY.md) |

## In one minute

A Deaf patient signs **"I take 15 milligrams of blood thinner every morning."** The interpreter says **"fifty milligrams."** The doctor writes down fifty and nods. The patient sees the nod.

The doctor does not sign. The patient did not hear it. So nobody knows, the interpreter included.

As Signed puts both sides next to each other:

| You signed (IRIS 5) | | Voiced (speech-to-text) |
| --- | :---: | --- |
| I take **15** milligrams of blood thinners every morning. | ≠ | Every morning I take my blood thinner, **fifty milligrams**. |
| I'm allergic to peanuts. | = | I am allergic to peanuts. |
| Last time, my throat closed up. | = | Last time, my throat closed up. |
| I didn't want surgery **until I spoke with my wife**. | ≠ | And I do not want the surgery. |

That is the real output for the clinic sample. The signer is an avatar and the interpreter's voice is generated, so nobody's private words are used.

## For judges: three minutes

You do not need a camera, a Deaf signer or an interpreter.

1. Open [Try it alone](https://as-signed.adoranto737.workers.dev/check?interpret). Play the signer. If you do not know ASL, open the script.
2. Press **Record my voice** and interpret in your own words. Change one number. Or press **Fill in the script** and edit it.
3. Press **Check my voicing**. The changed line comes first. Your rewording stays quiet.
4. On that line, press **See the voiced words in ASL**. An avatar signs back what was said for you. It takes about 20 seconds.
5. Press **I signed this. Correct it**, then **Say it out loud**.
6. Open [Calling the landlord](https://as-signed.adoranto737.workers.dev/check?sample=home). There IRIS read "two days" for six. Press **You misread me**, type the right number, and the line settles.
7. On [the start screen](https://as-signed.adoranto737.workers.dev/check), press **Read it live now** under any sample to send it through the Sign-Speak API while you watch.
8. With a camera, try **Go live**. You can point it at a signing video on another screen.

## Why it matters

The person who signs is quoted in words they often have no way to hear. This is known, and it has been studied:

- Asked about judging the direction from sign to speech, a Deaf leader said: "It is however hard for me to assess that, **it's even impossible**." That study spoke with 14 Deaf leaders in 7 countries. Some read written reports afterwards to see what had been said for them. ([Haug and others, 2017](https://doi.org/10.1556/084.2017.18.1.5))
- Deaf academics describe **pausing to lipread the interpreter**, and watching whether people laugh at the right moment. ([O'Brien and others, 2023](https://doi.org/10.12807/ti.115202.2023.a02))
- Researchers call it **"the translated deaf self"**: being known mostly through someone else's voice. ([Young, Napier and Oram, 2019](https://doi.org/10.1080/13556509.2020.1734165))

Quality tools for interpreting exist, and they report to the hospital or the agency. This one reports to the person who signed.

Live captions help a little. But you cannot read captions while you sign, and you should not have to compare two languages line by line afterwards.

## What it raises, and what it never does

| It raises | It stays quiet about |
| --- | --- |
| A number, day or time that changed | Different words, politeness, style |
| A different medicine, allergy, person, place or thing | Word order, and statements voiced later |
| Yes that became no, or no that became yes | Words that mean the same |
| An "if" or "until" that got lost | Tense, and he, she or it |
| A whole statement that was not voiced | Anything it cannot compare. It says so |

It never scores an interpreter and never uses the word mistake. A raised line says **check this**, because any of three things can be true: the voicing changed, IRIS misread the signing, or speech-to-text misheard the voice. The signer has a button for each one, and their own video decides.

## Four ways to use it

<table>
<tr>
<td width="50%"><img src="docs/images/result.jpg" alt="The result screen: the signing video with a two-colour timeline, next to two lines to check"><br><b>Record or upload.</b> Lines to check come first. Both sides share one timeline.</td>
<td width="50%"><img src="docs/images/live.jpg" alt="Live mode: the edge of the screen glows apricot around the words that differ"><br><b>Go live.</b> Eyes stay on the interpreter. The edge of the screen changes only when a line needs a check.</td>
</tr>
<tr>
<td><img src="docs/images/interpret.jpg" alt="You be the interpreter: a signing avatar next to a box to record or type a voicing"><br><b>Try it alone.</b> A sample signer signs and you voice it.</td>
<td><img src="docs/images/card.jpg" alt="A full-screen correction card in large black letters with a button to say it out loud"><br><b>Correct it.</b> A card for the whole room, with a voice.</td>
</tr>
</table>

**Key points** work with all of them. Write what must be said before you go in, and each point is ticked when it has been voiced. Your own words are the source there, so a misread sign cannot get in the way.

## How Sign-Speak is used

| Sign-Speak API | What it does here |
| --- | --- |
| `POST /files`, `DELETE /files/{id}` | One upload holds the signing and the voice, so both sides share one clock. It is deleted when both have been read |
| `POST /sign/translations` with `iris.5.gaze` | Reads the signing into timed sentences. Each raised line plays its own few seconds of video |
| `POST /audio/transcriptions` with `asr.1` | Hears the interpreter in the same file |
| Realtime over WebRTC, `slr` and `asr` together | Live mode with IRIS 5 (`iris.5.view`), hands-free through sign activity detection |
| `POST /sign/generations` with `slg.3.md` | Signs the voiced English back, and made the sample signers |
| `POST /audio/speech` with `tts.1` | Says a correction out loud |
| `POST /feedback` | Sends the signer's own correction of a misread line, only if they tick the box |

Remove Sign-Speak and nothing is left: the product is the distance between what IRIS reads and what the room hears.

## Architecture

```mermaid
flowchart LR
  A[Phone or laptop<br/>camera and microphone] -->|one recording| W[Cloudflare Worker<br/>keys, daily limits]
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

1. **Line up.** The model splits the signed side into statements, finds the voiced words for each, and names what differs.
2. **Settle.** Code reads the numbers, days and months on both sides. "Twelve hundred dollars" equals "$1,200". A signed number that was never voiced is always raised, and so is a lost "if" or "until".
3. **Read again.** The model reads each remaining line as a listener who heard only the voice. A reworded line stays raised only when both readings agree.

If the comparison fails, the app shows both sides and claims nothing. More in [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md).

## What we measured

| What | Result | What it means |
| --- | --- | --- |
| Blind test, first try: changed voicings it raised | **36, 39, 38 of 40** in three runs | 40 sentence pairs written by a separate AI that never saw our code, rules or earlier sentences |
| Blind test, first try: faithful voicings raised by mistake | **4, 3, 3 of 40** | The same sentences, rephrased the way interpreters do |
| The same 40 pairs, after we fixed what they showed us | **38, 39, 39 of 40** raised, **1, 1, 1** by mistake | No longer a blind test, so read the first two rows for what to expect |
| Short avatar clips where IRIS 5 changed or dropped a detail | **14 of 24** | An avatar is not a person, so this does not say how well IRIS reads people |
| Real browsers | iPhone 17 with Safari, Galaxy S26 with Chrome, Firefox and Chrome on Linux | The site and the typed check. Recording and live mode were tested only in Chrome on Linux |
| Automated accessibility check (axe, WCAG 2.2 AA) | **0 violations** on 7 screens | Run by hand with axe-core. A machine finds only some problems |

The comparison was tested on text alone, as if both sides had been read perfectly. In a real recording, a misread sign or a misheard word comes on top.

The row about avatar clips is the most important one for the design. A confidence of 0.99 did not mean the reading was right, so the app never decides for the signer.

**No Deaf signer and no working interpreter has tested this yet.** We say so on the site too. A pilot with both comes before anything else.

## Accessibility

- The screen never relies on sound. Alerts are light, text and vibration.
- Colour is never the only cue: blue and apricot always come with the words signed and voiced.
- Short explanations are available in ASL, signed by an avatar and labelled as such.
- Plain English in short sentences, since English is a second language for many Deaf people.
- Full keyboard use, visible focus, buttons of 44 px or more, and no motion next to signing video. `prefers-reduced-motion` is respected.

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
| `bun run eval` | Scores the comparison on both sets of sentences. Needs `SARVAM_API_KEY` |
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
- Live mode ends after 3 minutes on this demo, and there are daily limits, because the site is open to everyone.
- It is not evidence for a court or a complaint. It is a reason to ask "can we check that?"

## What was made for this hackathon

All of it: the idea, the code, the design, the sample scenes and the test sentences were made between 29 and 31 December 2026. Open-source libraries: React, Vite, GSAP and three.js. Fonts: Outfit and JetBrains Mono, both under the Open Font License. The four room pictures were made with an image model for this project.

## License

[MIT](LICENSE)
