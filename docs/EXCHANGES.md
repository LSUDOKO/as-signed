# Would the listener take the same action?

[48 fictional pairs](../eval/exchanges.json) cover dates and times, amounts, negation and conditions. Each group contains six material changes and six faithful interpretations. A separate AI author wrote both sides and the intended answer without inspecting the implementation or previous tests. Each English back-translation stands in for recognized signing. The test excludes cameras, interpretation and recognition errors.

On December 31, the deployed comparison at [9cf4969](https://github.com/LSUDOKO/as-signed/tree/9cf4969) returned an answer for all 48. It flagged **13 of 24 changes**, missed 11 and raised **5 alerts on 24 faithful pairs**. A hit counts any alert on that pair. Inspect the [complete first responses](../eval/exchanges.first.json) for what each alert said. This set and the older 60-pair set have different difficulty levels.

The first pass missed a reversed appointment change and a shift from a per-person cost to a group total. Equivalent durations and amounts also caused alerts. The updated comparison checks direction, frequency, conditions, thresholds, units and who the amount applies to. It uses a second reading for ambiguous matches. The extra model call can increase latency. This set is now a development test.

Run `bun eval/exchanges.ts` offline to score the saved first pass. To send the synthetic text to your own running Worker, run `bun eval/exchanges.ts http://localhost:8787 > /tmp/exchanges.json`. That requests 48 comparisons and uses provider quota. Only the two sentences and artificial timestamps go to the comparison service. Labels and reasons stay out of the request. Model results can vary.
