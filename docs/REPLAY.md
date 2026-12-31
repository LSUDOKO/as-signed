# What survives recognition?

The answer depends on which words reach the comparison. In the interview, the avatar script says **five** people worked for the candidate. The voice drops the number. So does IRIS. The saved alert correctly questions whether the candidate led the project, yet it cannot show the missing headcount.

Run this from the repository root with Bun. It needs no API keys, server or media downloads.

```sh
bun eval/replay.ts
```

The [runner](../eval/replay.ts) prints the counts, checks the recorded quotes and replay windows, and fails if any row differs from the [saved report](../eval/replay.result.json). To inspect a deliberate change, run `bun eval/replay.ts --write` and `git diff -- eval/replay.result.json`. Review the changed rows before accepting a new baseline.

These are three separate checks. All examples use avatars. They reuse known material, some of it used in development. The scripts describe intended meaning. No independent signer has verified the avatar's performance, and no figure estimates performance in a real conversation.

## 1. What did the five recorded comparisons highlight?

All [five scenes](../public/samples/) include the authored sign and speech scripts, IRIS and speech recognition segments, and the comparison the site displays. The original model messages were not saved. This check scores those final decisions and runs today's [replay window calculation](../src/check/review.ts) for each alert.

| Direction | Changed facts highlighted | Faithful script pairs flagged |
| --- | ---: | ---: |
| Signing into speech | 5 / 6 | 1 / 9 |
| Speech into signing | 1 / 1 | 0 / 3 |

The reference comes from comparing each original script pair, before considering what the recognizers returned. Labels were assigned retrospectively, with the examples visible. A changed fact earns credit only when the highlighted words on the source side name it in the corresponding pair. The six changed pairs contain seven targets. The remaining twelve pairs should draw no alert.

| Scene | Script reference | Saved result |
| --- | --- | --- |
| Clinic | Dose changes from fifteen to fifty. The requirement to speak with a spouse disappears. | Both highlighted |
| Home | Both scripts say six days. | False alarm. IRIS read two days. |
| Interview | Leadership becomes assistance, five reports disappear, and the start date loses its condition of a written offer. | Leadership and the condition highlighted. Five missed. IRIS also reads “proposal” for “offer”. |
| School | A denial becomes a report of a behavior problem. | Denial highlighted |
| Meeting | Thursday disappears from the signed version. | Thursday highlighted |

A script pair can span several segments. The clinic allergy and throat statements share one script entry. The meeting greeting and announcement share a speech segment. The report keeps the original scripts beside the matching highlights. The clinic video combines two takes chosen during development.

## 2. What changes when the rules receive the saved IRIS readings?

Each run uses the production [compare function](../shared/compare.ts). A local stand-in pairs every source sentence with the opposite passage and returns “same” for both model passes. This isolates what the rules can raise on their own. Speech is **typed** throughout this check.

For every one of the [24 short clips](../eval/iris-readings.json), the faithful speech text is the original avatar script. The runner also tries each of 18 single edits, one per explicit number, day or month. Each advances one unit, such as Friday to Saturday or six days to seven. Each variant runs in both directions, once with the original sign script and once with its saved IRIS reading. Only the signing input changes between these two runs.

| Direction | Signing input | Exact source fact highlighted | Alert without the target | Faithful cases flagged |
| --- | --- | ---: | ---: | ---: |
| Signing into speech | Script | 18 / 18 | 0 / 18 | 0 / 24 |
| Signing into speech | IRIS | 10 / 18 | 5 / 18 | 5 / 24 |
| Speech into signing | Script | 18 / 18 | 0 / 18 | 0 / 24 |
| Speech into signing | IRIS | 16 / 18 | 1 / 18 | 7 / 24 |

The reference is the original fact for signing into speech and the edited spoken fact for speech into signing. A small explicit list accepts equivalent forms like “fifteen” and “15”, independently of the production number parser. An unrelated or empty highlight receives no credit. The remaining changed cases produced no alert. Cases share clips, and the two directions reuse the same edits.

- In `h02`, both the edited speech and IRIS say seven days instead of six. Neither direction raises the number.
- In `w02`, the script says twelve years, the test voice says thirteen, and IRIS says two. An alert highlighting two fails the signing into speech check.
- In `h01`, the six-word amount “one thousand two hundred and one” used to trigger a difference without a source highlight. The comparison now preserves the full amount and its original spacing. This fix improved the speech into signing count from 15 to 16 exact highlights with IRIS readings on the same development examples.

## 3. What actually appeared during the live trials?

All [25 session logs](../eval/live/) count, including weak connections. These are observations from earlier builds on one looping meeting clip. The logs lack the full streaming state needed to rerun today's live comparison. The microphone track determines the reference. Only an alert titled exactly “Thursday” during a left-out session counts as pinpointing the omission.

| Batch | Sessions finding Thursday | Faithful sessions with alerts | Other alert titles across both conditions |
| --- | ---: | ---: | ---: |
| First | 3 / 4 | 1 / 3 | 11 |
| Second | 2 / 3 | 0 / 3 | 3 |
| Last | 5 / 6 | 1 / 6 | 1 |

Other titles include whole sentences even if they mention Thursday. One session can contain several alerts, and a session with a hit can also contain misses. Silence includes times when the connection prevented a judgment. See [the session notes](RESULTS.md) for changes between runs.

In the last batch, six exact alerts appeared **10.2 to 10.9 seconds after the final speech transcript** containing Thursday arrived. The runner uses the most recent preceding matching transcript and the time the browser observed each alert. That interval excludes speech recognition time and includes browser polling. The earlier loops can overlap, so the report leaves their delays unscored.
