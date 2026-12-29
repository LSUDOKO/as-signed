# How it works

## From a recording to a result

1. The browser records camera and microphone together, or takes a file. Browsers write WebM without its length and Sign-Speak refuses such a file, so [`src/check/webm.ts`](../src/check/webm.ts) writes the length into the header.
2. The Worker uploads it once to `POST /files` and starts two jobs with the same `file_id`: `POST /sign/translations` with IRIS 5 and `POST /audio/transcriptions`. Both return timed segments that count from the start of the same file.
3. The page asks the Worker until both jobs are done. The Worker then deletes the upload.
4. The two lists of sentences go to the comparison.
5. The result shows the lines to check first. Pressing one plays that part of the signer's own video.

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

## Live mode

1. The page asks the Worker for a session. The Worker creates a Sign-Speak client secret and keeps it in a Durable Object. The page gets only the ICE servers.
2. The page sends its SDP offer to the Worker, which forwards it with the client secret and returns the answer. Video and audio then flow from the browser to Sign-Speak over WebRTC.
3. Sign activity detection starts and stops IRIS 5, so the signer never presses anything.
4. After each new sentence, the open lines are compared. A changed number or name, or a flipped "not", is shown at once. A missing statement or condition may still be on its way, so it waits 12 seconds.
5. When the signer ends the session, the recording is read again on the recorded path, which is slower and more careful.
6. The Durable Object ends the call after 3 minutes, even if the page was closed or lost its connection.

## Limits on an open demo

The site needs no account, so the Worker counts use per day for each visitor and for everyone together ([`worker/limits.ts`](../worker/limits.ts)). It also reads the real Sign-Speak usage and opens the remaining credit a little each day, so the site stays live until judging ends ([`worker/credit.ts`](../worker/credit.ts)). It stores a hash of the day and the address, and clears it at midnight UTC. Uploads are limited to 50 MB and 3 minutes. Requests from other websites are refused.
