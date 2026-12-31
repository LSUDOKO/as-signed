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
