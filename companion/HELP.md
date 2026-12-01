## SFX Player

Controls [SFX Player](https://github.com/internal-events-support/sfx-player), a cue-based audio playback app for Windows: GO, cues, playlists and carts, with live feedback of what's playing.

### Setting up

1. In the app, open **Settings → Remote control** and check remote control is on.
2. If Companion runs on another computer, turn on **Allow other devices on the network** there. If you set a **Passcode**, enter it in this connection.
3. Enter the app's address and HTTP port here (8140 unless you changed it).

The connection follows the app live, so buttons and variables update as soon as anything changes.

### Actions

- **Running the show:**
  - **GO**, **Audition GO** and **GO from cue**.
  - **Panic**, which fades everything out and stops (press it again to stop at once), and **Stop everything**.
  - **Pause all**, **Resume all**, and **Pause / resume all**.
  - **Reset**.
- **The playhead:** **Move the playhead** (one cue or one sequence) and **Put the playhead on a cue**.
- **Cue: start, stop, pause…:** controls one cue by its number without moving the playhead. It can start the cue, stop it (fading out over the app's stop fade time, or again to stop at once), stop it at once, fade it out over the panic time, pause/resume, preview, audition, load or devamp it, or skip a playing playlist to its next or previous cue.
- **Cue: set main level:** in dB, either only while it plays or saved in the show.
- **Show a cue list or cart**, **Always audition**, and **Save the show**.

Anywhere a cue is asked for, you can use its number or its name. Actions also take `selected`, `playhead` (the standby cue) or `active` (every playing cue). Feedbacks take `playhead`, and the playing and paused feedbacks take `active` for any cue.

### Feedbacks

- **Something is playing** and **Something is paused**.
- **Cue is playing**, **Cue is paused** and **Cue is on standby**. Standby only applies to the cue list shown in the app.
- **Always audition is on**.
- **Cue list or cart is shown**, by name or position.
- **The show has problems** and **The show has unsaved changes**.
- **Playhead is at the end of the list**.

### Variables

- **The show:** `show` and `list`.
- **The standby cue:** `standby_number`, `standby_name`, `standby_label` and `standby_notes`.
- **What's playing:** `playing_count`, `paused`, `latest_name` and `latest_remaining`.
- **The first four playing cues, oldest first:** `playing_1_name`, `playing_1_number`, `playing_1_remaining`, `playing_1_elapsed`, and so on up to `playing_4_…`.
- **Other:** `always_audition`, `problems` and `connected`.

### Presets

- **Show control:**
  - GO, which shows the standby cue and turns blue while always audition is on.
  - Panic, Pause/resume all, Stop all, Playhead up and down, Audition GO, Always audition, and Reset.
- **Displays:** the standby cue, the last cue started with its time left, problems, and the four playing cues.
- **Cues:** buttons that start cues 1 to 24. They turn green while the cue plays, amber when it's paused, and blue when it's on standby.
