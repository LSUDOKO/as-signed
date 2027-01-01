# Privacy

A conversation through an interpreter can be about health, work or the law. So the rule is: keep nothing unless the signer asks for it.

| What | Where it goes | How long |
| --- | --- | --- |
| Camera recordings and voice practice made outside live mode | Local playback in this tab until you choose **Upload for review**, including when time runs out | Discarding the clip or leaving the review releases the local playback URL |
| A video you choose or share from Android | Preview in this tab after consent. Only **Upload selected video** sends it to the service | Removing it or withdrawing consent releases the preview URL and leaves the original file alone |
| A recording you upload | From your browser through our Worker to Sign-Speak, to be read | We request deletion when both sides have been read. A backup alarm is scheduled for 15 minutes after upload, with retries on failure |
| The text read from it | Sign-Speak keeps the result of each job | 30 days, by their rules |
| Anything sent to Sign-Speak | Their [terms](https://www.sign-speak.com/legal/customer) let them keep it and use it to improve their AI | By their rules |
| The two texts, to compare them | Sarvam, or Cloudflare Workers AI if Sarvam is busy | By their own rules |
| A line you want signed by the avatar or said out loud | Sign-Speak, when you press the button | By their rules |
| Live video and sound from the camera or the one call tab you choose. A whole screen or window is refused | From your browser to Sign-Speak | Your browser also makes a local recording. After the session ends, choose **Discard recording** or **Upload for review**. Only an upload follows the first row. Discarding cannot recall what was sent live |
| Key points | Your device, in the browser's storage | Until you remove them. Only if you select **Include my saved key points** for this conversation does Sarvam or Cloudflare get them to check against what was voiced. Samples never use saved points |
| Replay, bookmarks, weak video markers and review decisions | Memory on this device, including a local copy of live alerts until you leave the review | Cleared when you leave. Opening a replay makes no new recognition request. Bookmark and interruption times stay on the device even when you upload the recording for review |
| A typed reply after a live session or during recorded review | This tab only. The app never sends this reply for speech, translation or rechecking | Closing the card without confirming discards the draft. A confirmed reply lasts until you undo, leave or change the compared line. Save replies separately if you want a copy |
| A question saved from live mode | The original alert stays in memory, including when you choose a new reading | The second reading receives the recording, which can contain the same words. The app keeps your choice local. You can save open questions and confirmed replies separately before any second upload. Reopening a question clears its reply from the review. A new reading receives no typed reply. Already saved files remain on your device |
| A line you select with **Check this line too** | Local review memory. Selection and replay make no API calls. Asking for an avatar, speaking the card or rechecking edits uses the services above | Remove the question or leave the review. Your open questions export includes any selected unresolved lines |
| A saved record, confirmed replies or open questions | A text file or the Android share sheet. Open questions can still contain sensitive words | You decide |
| A correction for Sign-Speak | Sign-Speak, only if you tick the box | By their rules |
| Counting visits for the daily limit | A hash of the day and your address | Until midnight UTC |
| Errors | Our Cloudflare log: the error text, without your address or your words | 7 days at most |
| An alert in the Android app | By default the notification shows the detail and context. With hidden words it shows a generic prompt. Hidden on a locked screen if your phone hides private content. A paired watch may show it too | Until you press "I saw it" or end the session |
| An alert on a linked watch, only if you typed its code on the live page | By default the detail and context go through our Worker to the watch app. With hidden words the Worker receives a generic cue and alert number for the watch. Anyone who knows the code can send to the watch, and only the watch can read | In the memory of our Worker, never in storage, until you press "I saw it" or end the session. The code itself ends after 4 hours |

There are no accounts, no cookies and no analytics. The Android app adds none: it opens the same site, and asks for the camera and microphone only when you start a live session or a recording.

## Consent

Nothing goes to Sign-Speak until you accept its [End User License Agreement](https://www.sign-speak.com/legal/customer) and [Privacy Policy](https://www.sign-speak.com/legal/privacy). The page asks once and remembers the answer on your device.

Sign-Speak does not allow its service for emergencies, a diagnosis, loan decisions, or talking with the police, so As Signed is not for those either.

**Hide conversation words** replaces the conversation text in linked watch alerts and Android notifications with a generic prompt before sending them. The live page can still be read by anyone looking at it. The notification can reveal that you are using As Signed and when an alert arrived. Reloading restores detailed notifications. This setting does not change live recognition or recall earlier notifications.

**Keep alerts for later** changes notifications only. Recording and live processing continue. The app withholds new alert text from the paired watch until you resume alerts. This cannot recall a notification that already arrived.

Before each conversation, confirm that everyone agreed to be recorded, including the interpreter. You can withdraw this permission before sending a recording by unchecking the box. In a live session, **End session** stops the camera and microphone or tab share. Stopping the share from the browser also ends the session. Neither action uploads the recording for a second reading.

## Samples

The sample signers are avatars and the interpreter voices are generated. No real person's signing or voice is in this project.

## Ask without recording

The [standalone cards](https://as-signed.adoranto737.workers.dev/check?cards) use no camera, microphone, speech synthesis or recognition service. Loading the page requires a connection the first time. The app keeps the current request and reply in memory and excludes them from review exports. Choose **Clear both and start over** after confirmation or discard the reply. The keyboard, screen sharing and anyone looking at the screen may still see what you type. Opening cards after a failed comparison cannot retract media already sent. A stop request does not control anyone else's recording.

## Ending a live comparison

The browser asks to cancel outstanding live comparison requests as soon as the session ends. It ignores any result that arrives after that point. Ending the session cannot recall text or media already delivered to a provider. The timing choice stays in page memory. It is independent of permission to record or upload.
