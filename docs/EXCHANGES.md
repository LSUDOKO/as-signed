# Would the listener take the same action?

[48 fictional pairs](../eval/exchanges.json) cover dates and times, amounts, negation and conditions. Each group contains six material changes and six faithful interpretations. A separate AI author wrote both sides and the intended answer without inspecting the implementation or previous tests. Each English back-translation stands in for recognized signing. The test excludes cameras, interpretation and recognition errors.

On December 31, the deployed comparison at [9cf4969](https://github.com/LSUDOKO/as-signed/tree/9cf4969) returned an answer for all 48. It flagged **13 of 24 changes**, missed 11 and raised **5 alerts on 24 faithful pairs**. A hit counts any alert on that pair. Inspect the [complete first responses](../eval/exchanges.first.json) for what each alert said. This set and the older 60-pair set have different difficulty levels.

The first pass missed a reversed appointment change and a shift from a per-person cost to a group total. Equivalent durations and amounts also caused alerts. The updated comparison checks direction, frequency, conditions, thresholds, units and who the amount applies to. It uses a second reading for ambiguous matches. The extra model call can increase latency. This set is now a development test.

Run `bun eval/exchanges.ts` offline to score the saved first pass. To send the synthetic text to your own running Worker, run `bun eval/exchanges.ts http://localhost:8787 > /tmp/exchanges.json`. That requests 48 comparisons and uses provider quota. Only the two sentences and artificial timestamps go to the comparison service. Labels and reasons stay out of the request. Model results can vary.

## What changed in the next build?

The December 31 public Worker ran the same 48 pairs again at [3bb345e](https://github.com/LSUDOKO/as-signed/tree/3bb345e). A second independent AI author also produced [32 new pairs](../eval/unseen.json) without access to the source or earlier examples. Those labels were held back from the implementation until the deployed version answered. Each of the four categories contains four changes and four faithful interpretations.

| Set | Version | Changes flagged | Faithful pairs flagged | Unavailable |
| --- | --- | ---: | ---: | ---: |
| [First 48](../eval/exchanges.first.json) | 9cf4969 | 13/24 | 5/24 | 0 |
| [Same 48 after tuning](../eval/exchanges.recheck.json) | 3bb345e | 22/24 | 1/24 | 0 |
| [New 32, first pass](../eval/unseen.first.json) | 3bb345e | 15/16 | 3/16 | 0 |

On the new set, the comparison missed the difference between *fewer than fifty* and *fifty or fewer*. Its false alarms involved an implied day, three packages of eight expressed as twenty-four, and an implicit pair of checks. These are small, balanced, synthetic English sets. Neither the error rates nor the changes between builds predict performance with Deaf signers.

During a separate production check we sent the saved recognition segments from the five samples through the comparison service again. The meeting missed Thursday. “Moves to Thursday” had triggered a clock conversion because the signed side contained “10:00”. A split sentence also drew a condition alert. We subsequently narrowed clock phrases, protected calendar facts, accounted for sentence breaks, added checks on inclusive thresholds and sent potential regroupings for verification. The examples above are now development material. Their historical scores remain unchanged.

Run `bun eval/exchanges.ts` to verify all three saved counts offline. A fresh run of the second set takes `bun eval/exchanges.ts http://localhost:8787 unseen > /tmp/unseen-run.json`. This uses 32 comparison requests. For evaluation of actual saved IRIS readings see [What survives recognition?](REPLAY.md).
