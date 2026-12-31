# How long before the signer sees Thursday?

On December 31, 2026, we ran three consecutive browser trials against each deployed version, first [version 38](https://github.com/LSUDOKO/as-signed/tree/2300d69), then [version 39](https://github.com/LSUDOKO/as-signed/tree/6b41ad6). All six displayed Thursday. The median time to observe the visible alert fell from **10.991 to 6.977 seconds**, a difference of **4.014 seconds (36.5%)** in this scenario.

## What the clock measured

The production page and comparison endpoint were real. Chromium used fake media devices and a simulated live channel. No camera footage went to Sign-Speak. The test clock started immediately before injecting the final spoken transcript. Playwright recorded the first comparison request, response and first observation of a visible Thursday heading. Its wait can add some delay. The units below are milliseconds from the same starting event.

| Build | Trial | Request | Response | Visible alert |
| --- | ---: | ---: | ---: | ---: |
| 38 | 1 | 9308 | 11023 | 11499 |
| 38 | 2 | 9411 | 10966 | 10991 |
| 38 | 3 | 9306 | 10058 | 10499 |
| 39 | 1 | 5049 | 7533 | 8007 |
| 39 | 2 | 5053 | 6577 | 6977 |
| 39 | 3 | 5161 | 6832 | 6970 |

The first spoken sentence was “The team meeting moves to Thursday at ten.” After 2.05 seconds we sent “If you can't come, please send me an email.” After another 2.6 seconds we supplied two finalized signed readings, “The team meeting will be at 10:00.” and “If you can't come, please send me an email.” The number matched and the interpreter had reached the email request. Those are the signals that permit the earlier comparison.

Only one script was repeated, in a fixed order. The server load varied. An interpreter might still sign the day later. A [browser test](../test/browser/site.pw.ts) injects Thursday while a comparison runs to check that the early interruption is suppressed. See [the offline replay](../eval/timing.ts) for other arrival patterns. We have not measured the new end-to-end delay with live human signing or the effect on a participant's ability to intervene.

## Do deadlines survive comparison?

We sent the two previous misses in the [development recheck](../eval/exchanges.recheck.json) to the version 39 comparison endpoint using the [original synthetic pairs](../eval/exchanges.json). Each was followed by a control using the identical spoken text on both sides. Both changes triggered a number alert and both controls returned “same”.

| Case | Why it matters |
| --- | --- |
| day_time-31 | Returning keys after five misses a deadline of five. |
| conditions-47 | Free delivery on orders over $50 excludes a $50 order. “$50 or more” includes it. |

These four targeted checks use known cases. The previous 48-pair and 32-pair results remain historical. This test cannot establish a new accuracy rate for unseen exchanges or sign recognition.

## What if the answer is already out of date?

A comparison takes a second or more, and the interpreter keeps signing. Reviewing the ordinary nine-second path turned up four ways it could go wrong. Each has a [browser test](../test/browser/reliability.pw.ts) that failed on the build of #48 and passes now.

| What happens during the check | Before | Now |
| --- | --- | --- |
| The missing day is signed | The alert interrupted anyway | The sentence is read once more with the new signing. If the second reading still disagrees, the alert appears. There is never a third |
| A late voicing arrives (you sign, an interpreter speaks) | "Not voiced" was raised | The same single second reading |
| The comparison never answers | Every later alert was silently blocked, and nothing on the screen said so | Given up after 20 seconds, said on the screen and tried again |
| The comparison keeps failing | One request every second. Nine in ten seconds in the test | Tried again after 1, 2, 4, 8 and then every 15 seconds |

In a live session the server also gives the first language model six seconds before it turns to the spare, instead of forty.

A second reading adds the time of one more comparison to that alert. It happens only when the very fact that looked missing turned up during the check. These tests simulate media, recognition and the comparison. They show what the page does with a late or lost answer. They do not show how often that happens in a real conversation.
