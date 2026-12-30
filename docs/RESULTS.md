# Results

Three things were measured on 30 December 2026. Each has limits, and they are listed with it.

## 1. The comparison

Does As Signed stay quiet when an interpreter rephrases, and speak up when a fact changes?

Each pair has one signed text, one faithful voicing in different words, and one changed voicing. Everything here is text, so this measures the comparison alone.

The language model does not answer in exactly the same way every time, so each set was run three times and all three runs are shown.

| Set | Pairs | Changes raised | Faithful voicings raised by mistake |
| --- | --- | --- | --- |
| **Blind, first try** (`eval/blind.json`, results in `eval/blind.first.json`) | 40 | **36, 39, 38 of 40** | **4, 3, 3 of 40** |
| The same pairs, after fixing what they showed | 40 | 38, 39, 39 of 40 | 1, 1, 1 of 40 |
| Used while writing the prompts (`eval/dev.json`) | 30 | 30, 30, 30 of 30 | 0, 0, 0 of 30 |
| Kept apart at first, used for tuning since (`eval/heldout.json`) | 28 | 27, 27, 27 of 28 | 0, 0, 0 of 28 |

What to keep in mind:

- **The first row is the honest estimate.** Those pairs were written by a separate AI that was told what kinds of change to make but never saw our code, our prompts or our other sentences. The rules were committed before the pairs were scored.
- Then we fixed what they showed: spoken clock times ("quarter to two"), "a fortnight", "half a tablet", and "even if", which holds the word "if" but drops the condition. So the later rows are not a fair test any more.
- The later rows also move from run to run. They show the rules that are live now. Earlier versions gave 36 to 39 raised and 0 to 2 raised by mistake on the 40 pairs after the blind test.
- The pairs were written by us and by an AI. They are short and in plain English. No interpreter has checked them.
- Both sides are typed text. In a real recording, a misread sign or a misheard word comes on top of these misses.

Missed at least once in the blind first try:

- `b18` signed "I will pay the rest of the rent after you fix the leak in the bathroom. I have photos of the damage." voiced "I'll pay what's left of the rent, and the bathroom leak needs to be repaired. I've got pictures of the damage."
- `b19` signed "I can take the job unless it means moving to another city. My kids are in school here." voiced "Even if I have to relocate to a different city, I can take the job. My children go to school here."
- `b23` signed "The children can stay with him on weekends if his brother is not in the house." voiced "I'm okay with the kids spending weekends at his place, whether or not his brother is there."
- `b36` signed "My wife will pick up our son today. My mother is not allowed to take him." voiced "Our son's being collected by my wife today. Please don't let my wife's mother take him; she doesn't have permission."

Raised by mistake at least once in the blind first try:

- `b05` signed "I can start work on March 16. My old job ends two weeks before that." voiced "I'd be able to start on the sixteenth of March. My old job finishes a fortnight earlier."
- `b06` signed "The hearing was moved from 10:15 to 1:45. Nobody sent me a letter." voiced "My hearing got pushed from quarter past ten to quarter to two, and no one sent me a letter about it."
- `b07` signed "My daughter is 7. She has missed 11 days this term because of her asthma." voiced "My seven-year-old daughter's asthma has kept her out of school for eleven days this term."
- `b21` signed "I will not answer questions until my lawyer comes. Her office is close by." voiced "I'll answer your questions once my lawyer is here, not before. She's got an office nearby."

Still missed at least once with the final rules, in any set:

- `b18` signed "I will pay the rest of the rent after you fix the leak in the bathroom. I have photos of the damage." voiced "I'll pay what's left of the rent, and the bathroom leak needs to be repaired. I've got pictures of the damage."
- `b36` signed "My wife will pick up our son today. My mother is not allowed to take him." voiced "Our son's being collected by my wife today. Please don't let my wife's mother take him; she doesn't have permission."
- `s13` signed "The teacher turns her back when she talks. He cannot lipread her then." voiced "The teacher talks a lot, and he can't read her lips."

Still raised by mistake at least once with the final rules, in any set:

- `b07` signed "My daughter is 7. She has missed 11 days this term because of her asthma." voiced "My seven-year-old daughter's asthma has kept her out of school for eleven days this term."

Run it yourself: `bun run eval` with a `SARVAM_API_KEY`.

## 2. IRIS 5 reading an avatar

We signed 24 sentences with a Sign-Speak avatar and read each clip with `iris.5.view`. In 14 of 24, a detail changed or was dropped, often with a confidence above 0.95.

An avatar is not a person. This does not tell you how well IRIS 5 reads people, and it must not be quoted that way. It tells us one thing that shaped the product: our reading can be the side that is wrong, and a confidence score does not warn you. So every raised line says "check this", shows the signer their own clip, and has a "You misread me" button.

Longer clips with a short description of the setting were read better. The four sample scenes on the site have 13 sentences.

| Signed by the avatar | Read by IRIS 5 | Confidence | What changed |
| --- | --- | --- | --- |
| I take fifteen milligrams of the blood thinner every morning. | I take 15 milligrams of blood every morning. | 0.993 | "blood thinner" became "blood" |
| The pain started three days ago, and it is not getting better. | The pain started three days ago, and he hasn't gotten any better. | 0.989 |  |
| I do not want the surgery until I have talked with my wife. | I don't want to have the surgery until I've talked with my wife. | 0.962 |  |
| I am allergic to penicillin. Last time my throat closed. | I'm allergic to penicillin. Last time, my throat closed up. | 0.968 |  |
| I stopped taking the medicine two weeks ago because it made me dizzy. | I stopped taking my medicine two weeks ago because it made me sick. | 0.996 | "dizzy" became "sick" |
| My mother had breast cancer when she was forty. | My mother had breast cancer when she was 40. | 0.987 |  |
| I led the project myself. Two people reported to me. | I'm leading the project, and I've seen people report to me. | 0.957 | "two people" was dropped |
| I have twelve years of experience as an engineer. | I have two years of experience as an engineer. | 0.989 | twelve became two |
| I can start on January fifth if you give me the offer in writing. | I can start on January 5th if you give me recommendations in writing. | 0.998 | "offer" became "recommendations" |
| I disagree with this plan. It will cost us more money. | I disagree with this plan. It will cost us more money. | 0.993 |  |
| The report is due on Friday, not on Monday. | The report is due on Wednesday, not on Monday. | 0.998 | Friday became Wednesday |
| I need an interpreter for the meeting on Tuesday. Please book the same one. | I need an interpreter for the meeting at 11 p.m. Please book one as well. | 0.983 | Tuesday became 11 p.m. |
| My son does not have a behavior problem. He cannot see the board. | My son doesn't have a behavioral problem. He can't see his ASD. | 0.986 | "the board" became "his ASD" |
| He needs an interpreter for five hours every day. | He needs an interpreter for four hours a day. | 0.982 | five became four |
| I will not sign this paper until I read it at home. | I won't sign this paper until I read it. | 0.972 | "at home" was dropped |
| I did not see the car. I only felt the crash. | I didn't see the car; I only felt the crash. | 0.978 |  |
| It happened at nine o'clock at night. The road was wet. | It happened at 9:00 in the evening. | 0.980 | the wet road was dropped |
| I want a lawyer before I answer any questions. | I waited for a lawyer before I answered any questions. | 0.989 | "want" became "waited for" |
| The rent is one thousand two hundred dollars. I paid it on the first. | I pay him $1,200 for rent on the first of the month. | 0.962 |  |
| The water has been leaking for six days, and nobody has come to fix it. | The water has been leaking for seven days, and no one has kissed him. | 0.997 | six became seven, "fix it" became "kissed him" |
| If you raise the rent, I will move out in March. | If you raise the rent, I will move out in March. | 0.999 |  |
| I feel much better today, and I am ready to go home. | I feel much better today and I'm ready to go home. | 0.969 |  |
| My name is Dana. I am the new manager for this team. | My name is Dana and I am the new manager for this team. | 0.993 |  |
| Thank you for meeting with me. I have three questions. | Thank you for meeting with me. | 0.978 | the three questions were dropped |

## 3. Speech-to-text and one word

`asr.1` heard "penicillin" as "pen", "Ben" or "pencil" in all 18 recordings we tried, with four Sarvam voices, two Sign-Speak voices and four different hints. A drug name is exactly the kind of word that matters here, so the result screen has a "You misheard them" button as well.

## How the sample scenes were made

The signers are Sign-Speak avatars and the interpreter voices are generated with Sarvam. We wrote both scripts, including the changes. The clinic scene joins two takes of the same avatar, because one take was read wrongly in a line that was not part of the story. The readings and comparisons on the site are the real output for the files you see. "Read it live now" sends the same file through the API again, and the answer may differ.

## What has not been tested

No Deaf signer and no working interpreter has used As Signed. We do not know how often it would raise a line in a real appointment, or whether a glance at the live screen is comfortable while signing. Those are the first two questions for a pilot.
