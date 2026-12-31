# Results

Measured on 30 December 2026. Each number has limits, and they are listed with it.

## 1. Speech into signing: what was said to you

Does the screen stay quiet when an interpreter signs the same facts in ASL's own way, and speak up when a day, a number, a "not" or a condition did not arrive?

A separate AI wrote both sets as text: what was spoken, and an English reading of the signing. It never saw our code, our prompts or our other sentences. Half of each set is faithful and half has a change.

| Set | Changes raised | Faithful signing raised by mistake |
| --- | --- | --- |
| Set 1, first try (`eval/asl-blind.first.json`) | 23 of 30 | 9 of 30 |
| **Set 2, first try, after fixing what set 1 showed** (`eval/asl-blind-2.first.json`) | **24 of 30** | **2 of 30** |
| Set 1 with the final rules | 28 of 30 | 2 of 30 |
| Set 2 with the final rules ([every alert next to the change it should have found](../eval/asl-blind-2.result.json)) | 27 of 30 | 0 of 30 |

**The second row is the honest estimate.** The last two rows were run after we had seen the sentences. Each was run once, and answers can change a little from run to run.

In the last row we also read all 27 alerts by hand: each one names the change that was made. In three of them (`q16`, `q32`, `q54`) the spoken words are right and the signed line shown beside them is the wrong one.

Missed in set 2, first try:

- `q04` said "The library is extending its hours during exams. It'll stay open until eleven on Wednesday and Thursday." signed "During exams, the library will have longer hours. On Wednesday and Friday, it will close at 11."
- `q20` said "You can collect your uniform after the manager signs the form. The uniforms are stored in the basement." signed "Your uniform is in the basement. You can go and collect it."
- `q26` said "The landlord allows cats in this building. Dogs are allowed too, as long as they weigh less than thirty pounds." signed "The landlord lets tenants keep cats in the building. Tenants can also keep dogs regardless of their weight."
- `q30` said "We need the room dimensions before we can give you a quote for the carpet. You can send them by email." signed "We can give you a price for the carpet. You can email us the room measurements."
- `q34` said "You can leave your car in the visitor area overnight. You just have to display the temporary permit on the dashboard." signed "You cannot park overnight in the visitor area. The temporary permit must be visible on your dashboard."
- `q58` said "We're going to start the volunteer orientation at half past six in the evening. It should last about forty-five minutes. There'll be time for questions at the end." signed "The volunteer orientation begins at 6:30 p.m. and should take around 45 minutes. There will not be time for questions at the end."

Raised by mistake in set 2, first try:

- `q53` said "Well, the regular fare is two dollars and fifty cents each way. Children under six ride for free as long as they're with a paying adult. You can buy tickets right on the bus." signed "You can purchase tickets on the bus for $2.50 per trip. A child younger than 6 does not need a ticket payment when traveling with an adult who pays the fare."
- `q55` said "If you're planning to take the advanced sewing class, you'll need to finish the basic one first. We can waive that requirement if you show us some of your previous work. You don't need to bring your own machine." signed "You can use a sewing machine provided for the advanced class. Normally you must complete the basic class first, but we can make an exception if you show us work you have done before."

These are typed texts, so they measure the comparison alone. No interpreter has checked them.

### Live, with IRIS 5

A script opens the real page in a browser. The meeting clip is its camera and a spoken track is its microphone. Both loop, so a session starts in the middle of a conversation. It watches for 36 seconds and keeps what IRIS 5 and speech-to-text returned, the alerts and the size of the picture ([`eval/live.ts`](../eval/live.ts), [`eval/live/`](../eval/live)). These twelve ran one after another on 30 December 2026. The picture that was really sent stayed at 640 x 480 in all of them:

| Session | Frames per second | What the screen did |
| --- | --- | --- |
| Left out 1 | 30 | "Thursday" raised, 11 seconds after it was said. Nothing else. In the round before, speech-to-text heard "The team meeting moved **again**", so the day never reached the comparison |
| Left out 2 | 30 | "Thursday" raised after 11 seconds. Nothing else |
| Left out 3 | 29 | "Thursday" raised after 10 seconds. The second time it was said, 13 seconds before the end, it was **not raised**. The connection dipped at that moment, so the page most likely held back |
| Left out 4 | 30 | "Thursday" raised in both rounds, after 10 and 11 seconds. Nothing else |
| Faithful 1 | 27 | Quiet |
| Faithful 2 | 30 | Quiet |
| Faithful 3 | 12 | Quiet, but on a poor connection. It says little about the reading |
| Faithful 4 | 24, with dips to 3 | "Weak connection" for much of the time, and nothing raised |
| Left out 5 | 24, with dips to 6 | "Thursday" raised after 10 seconds. Then "Weak connection" |
| Faithful 5 | 16, with dips to 2 | **One false alarm:** "10". The connection failed while the comparison was running, so the signing had been cut short. We fixed this: the page now checks the connection again before it raises anything, and a test covers it |
| Faithful 6 | 10, with dips to 2 | "Weak connection" for most of the time, and nothing raised |
| Left out 6 | 7, with dips to 2 | "Weak connection" from the fifth second on, so "Thursday" was not judged |

So the left-out day was raised in **5 of 6** sessions, and the sixth had no usable connection. There was **1 false alarm** in the twelve sessions. The faithful sessions say less than we would like: only two of the six had a good connection from start to end. Sessions 5 and 6 ran after we had also limited how far back signing counts, and session 6 after the fix for the false alarm. Once, in Left out 1, speech-to-text missed the word itself. We changed the rules after watching this same clip, so this shows that the fixes work here and not how often it would be right with other people. It is one clip with one avatar on one connection from India. It does not give a rate. No real meeting has been tried.

**What the sessions before taught us.** The first seven ([`eval/live/before/`](../eval/live/before)) went badly. Four raised one to three false alarms each, one stayed quiet, and two raised nothing because hardly any reading arrived, so one of those missed "Thursday". Six of the seven ran two or more at a time on one computer, so they are not a fair test of IRIS 5. The one that ran alone showed the cause: the browser had shrunk the picture to 320 x 240 because the connection to Sign-Speak was losing data, and IRIS 5 then read sentences that nobody signed, such as "Thank you for watching this video". So we made the page measure what it really sends and say "Weak connection".

The next six ([`eval/live/second/`](../eval/live/second)) raised "Thursday" in both rounds of 2 of 3 left-out sessions, with 3 false alarms in two of them. In three sessions the picture still shrank and the page held back. That led to four changes:

1. The browser is asked to drop frames before it shrinks the picture. The hands stay readable.
2. 360 lines count as weak too.
3. A sentence that was already running in the first 3 seconds is not judged, because its signing may have been cut off. One false alarm came from that.
4. "Two copies" was signed and IRIS 5 read "a copy", in several sessions. Exactly that slip now gives one quiet line instead of a yellow screen. The price: if an interpreter really signs "a copy" for "two copies", you get the quiet line only.

Earlier the same day, five shorter sessions by hand gave: "Thursday" raised in 3 of 3 (one camera, two shared tabs), and of two faithful ones, one quiet and one false alarm, again "2 copies" read as "a copy".

**A tested idea that we dropped.** We read 15 clips a second time with `iris.5.gaze` before raising anything. It repeated the mistakes of `iris.5.glance` and took 14 to 35 seconds. So the alert shows what we read instead, and the person who watched the signing decides.

## 2. Signing into speech: what was said for you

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

## 3. IRIS 5 reading an avatar

We signed 24 sentences with a Sign-Speak avatar and read each clip with `iris.5.view`. In 14 of 24, a detail changed or was dropped, often with a confidence above 0.95.

For speech into signing, only a wrong number, day, "not" or condition turns the screen yellow. In 7 of the 24 clips the reading was wrong in a way that would have done that, although the signing was faithful.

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

## 4. Speech-to-text and one word

`asr.1` heard "penicillin" as "pen", "Ben" or "pencil" in all 18 recordings we tried, with four Sarvam voices, two Sign-Speak voices and four different hints. A drug name is exactly the kind of word that matters here, so the result screen has a "You misheard them" button as well.

## How the sample scenes were made

The signers are Sign-Speak avatars and the interpreter voices are generated with Sarvam. We wrote both scripts, including the changes. The clinic scene joins two takes of the same avatar, because one take was read wrongly in a line that was not part of the story. The readings and comparisons on the site are the real output for the files you see. "Read it live now" sends the same file through the API again, and the answer may differ.

## What has not been tested

A deaf classmate of the developer used the site for a day, and [his feedback](../README.md#first-user-feedback) is reported as one informal trial. No working interpreter has tested it. The planned study with Deaf signers and working interpreters has not run. We do not know how often it would raise a line in a real appointment, or whether a glance at the live screen is comfortable while signing. Those are the first two questions for a pilot.
