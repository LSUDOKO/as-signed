# How it works

## From a recording to a result

1. The browser records camera and microphone together, or takes a file. Browsers write WebM without its length and Sign-Speak refuses such a file, so [`src/check/webm.ts`](../src/check/webm.ts) writes the length into the header.
2. The Worker uploads it once to `POST /files` and starts two jobs with the same `file_id`: `POST /sign/translations` with IRIS 5 and `POST /audio/transcriptions`. Both return timed segments that count from the start of the same file.
3. The page asks the Worker until both jobs are done. The Worker requests deletion once both jobs finish. It also schedules a backup deletion as soon as the upload has an ID. The alarm runs after 15 minutes and can retry a failed deletion.
4. The two lists of sentences go to the comparison.
5. The result shows the lines to check first. **Replay this moment** uses the earliest start and latest end across the matched segments with 0.6 seconds of padding. Slow motion plays at 65% speed. In practice mode only the signing carries timing for the displayed video.
6. The signer can accept or clarify a line and undo that decision. A recheck keeps decisions only for matching words, highlights, segment IDs and alert types. A full export includes the decisions. The questions-only export leaves out closed lines.

## The comparison

[`shared/compare.ts`](../shared/compare.ts) and [`shared/numbers.ts`](../shared/numbers.ts).

Interpreters wait, join sentences, change the order and rephrase. That is good interpreting. So words cannot be matched one by one, and a difference in wording means nothing.

| Step | Who does it | What it does |
| --- | --- | --- |
| Line up | Sarvam 105B, temperature 0 | Splits each signed line into statements, finds the voiced words that carry each one anywhere in the voicing, and names the difference: number, opposite, condition, thing, missing or same. A long conversation is read in groups of 12 sentences |
| Check the quotes | Code | Keeps a quote or a highlight only if those words are really in the text. A signed line the model skipped is added back |
| Settle numbers | Code | Turns "fifteen", "15mg", "$1,200", "twelve hundred", "half a", "quarter to two", "January 5th" and "Fridays" into comparable values. A signed number found nowhere in the voicing is always raised. When the numbers agree but the unit may not, such as 9 am and 9 pm, the second reading decides |
| Settle conditions | Code | Raises a signed "if", "until", "unless", "as long as" or "except" when no word in its voicing keeps it |
| Read again | Sarvam 105B | Reads each remaining raised line as someone who heard only the voice, says what that person now believes, and only then answers same or differs |

A statement the first step found nowhere stays raised without a second reading, because there are no voiced words to read. If Sarvam is busy or down, an open Llama model on Workers AI does the same work with the same rules. If that fails too, the page shows both sides and says that it could not compare them.

## Two directions

The same comparison runs both ways ([`compare(…, "to-asl")`](../shared/compare.ts)). What changes is which side is the source.

| | Said for you | Said to you |
| --- | --- | --- |
| Source | Your signing, read by IRIS 5 | The speech, heard by speech-to-text |
| Raises | Any changed or missing statement | Only a number, day, "not" or condition |
| Why | Your own words are at stake | An interpreter may rename, merge and drop, and our reading of signs slips on names. Raising those would cry wolf |
| Conditions | A lost "if" is raised by code | ASL can show a condition on the face, with no word for "if", so the second reading decides |

Speech-to-text cuts where the speaker breathes. For speech into signing the pieces are joined into whole sentences first, or half a sentence would look like something left out.

## Confirming a detail

In a recorded result, open a question or correction card. **Type a reply here** lets another person write back on the same device. The signer can ask for a change, discard the reply or accept it. It never replaces either machine reading. Saving replies includes only accepted answers. Undoing the decision removes the answer from this review. A copy you downloaded is yours to delete.

During live mode, **I’m not sure** takes a line out of the alert queue and marks it as a question. A tentative recognition warning has the same option. Check the original exchange when recording ends. You can resolve and reopen the question. An optional upload starts a new comparison while keeping the question separate. The question and its status stay local. This avoids treating a different machine reading as the signer’s decision.

## Live mode

1. The page asks the Worker for a session. The Worker creates a Sign-Speak client secret and keeps it in a Durable Object. The page gets only the ICE servers.
2. The page sends its SDP offer to the Worker, which forwards it with the client secret and returns the answer. Video and audio then flow from the browser to Sign-Speak over WebRTC.
3. The picture comes from the camera, or from one browser tab with a call. The page refuses a whole screen or window before anything is sent. A shared tab is marked as motion, because browsers otherwise drop frames to keep it sharp.
4. **Said to you:** an interpreter hardly stops signing, so IRIS 5 runs in continuous mode and locks the signing phrase by phrase. A final phrase can drop a number that an earlier draft held, so that draft is kept too. A fixed 9 or 12 second wait disables early checks. With adaptive timing the browser normally waits nine seconds after a final speech transcript. It can try [one earlier weekday comparison](../README.md#when-can-the-alert-arrive-sooner) after five seconds when finalized signing has reached the next sentence. A draft can veto this check. An inconclusive result falls back to the usual wait. It is compared with signing from up to 25 seconds before it, so a day that was signed earlier for something else does not hide a new one. If no signing has been read at all, the page says so and raises nothing.
5. **Said for you:** sign activity detection starts and stops IRIS 5. A changed number or name, or a flipped "not", is shown at once. A missing statement may still be on its way, so it waits 12 seconds.
6. On a weak connection the browser quietly shrinks the picture, and IRIS 5 then reads things nobody signed. The page asks the browser to drop frames before it shrinks the hands, and checks the size and speed of what it really sends every 1.5 seconds. When the picture is too weak it says so, buzzes once, and raises nothing until it has been clear for 9 seconds.
7. An alert shows what was said and also what we read in the signing. One spoken sentence gives one alert, and two facts lost in it are shown together. A sentence that was already running in the first 3 seconds is not judged, because its signing may have been cut off. "Two copies" read as "a copy" is a slip we recorded again and again, so it gets one quiet line instead of a yellow screen. "What did I miss?" lists the last sentences that were said.
8. In a call, the page can move into a small window that stays on top (Document Picture-in-Picture). "Ask again" copies a polite question for the call chat. In a room it opens a card.
9. **Keep alerts for later** queues alerts without showing the words on screen or on a paired watch, or buzzing the phone. **Show alerts now** brings them back. Weak video still triggers a warning. Overlapping weak intervals are grouped so you can check what happened during the interruption.
10. **Mark this moment** saves a local timestamp. Replay includes up to 12 seconds before and 8 seconds after the tap, bounded by the recording. You can also mark a moment on a recorded result.
11. Ending the session releases capture and stops comparisons. **Review live alerts on this device** uses the local recording and the alerts already received. Replay estimates the time from the arrival of recognition events and includes extra context for lag. It cannot recover an unreported alert. Choose **Discard recording** or **Upload for review** to request a second reading. Bookmarks and weak video markers carry over locally. If that request fails, you can still replay the local recording, retry or discard it.
12. The Durable Object ends the call after 3 minutes, even if the page was closed or lost its connection.

## The Android app

[`android/`](../android) is one Java file around a WebView with the live site, so the app and the site never differ. The page finds a small object, `Phone`, with four calls ([`src/phone.ts`](../src/phone.ts)): keep the screen on, send an alert, take it back, and share a text. Only our own address can load inside the app or use these calls. A video shared from another app is handed to the page once, and nothing is uploaded before the person agrees. If the app stays in the background, Android stops the camera, and the page says so.

## The watch app

[`android/watch`](../android/watch) is one screen for Wear OS that talks to the site directly.

1. The watch asks the Worker for a code. It gets a code of six characters to show and a secret to keep. Each watch has its own small Durable Object ([`worker/watch.ts`](../worker/watch.ts)).
2. You type the code on the live page. From then on the page sends what it shows to that code: quiet, an alert, a weak connection, or null when no session runs ([`src/watch.ts`](../src/watch.ts)).
3. The watch keeps one request open. The Worker answers it when there is news, or after 15 seconds, and the watch asks again. If a network cuts the request, the watch asks once more before it says "No connection".
4. The page repeats its word every 20 seconds. If the watch does not listen, the live page says so. If the page is closed, the watch says "Not live" at once. If the laptop sleeps or loses its network, the watch says so within about a minute.

A guessed code could send a false word to a stranger's watch. It could never read anything. There are 191 million codes, and each visitor has a daily limit.

## Limits on an open demo

The site needs no account, so the Worker counts use per day for each visitor and for everyone together ([`worker/limits.ts`](../worker/limits.ts)). It also reads the real Sign-Speak usage and opens the remaining credit a little each day, so the site stays live until judging ends ([`worker/credit.ts`](../worker/credit.ts)). It stores a hash of the day and the address, and clears it at midnight UTC. Uploads are limited to 50 MB and 3 minutes. Requests from other websites are refused.
