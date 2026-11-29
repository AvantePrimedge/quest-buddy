# Quest Buddy (v1)

A daily program and iPad app that builds her independence in daily living and her readiness for the real world. She does the quests; her buddy speaks them. The Project Brief is the source of truth. This README covers the app only.

- **Cost:** $0. It's static files on GitHub Pages and uses the iPad's built-in voice and speech-to-text.
- **Data:** everything stays on her iPad. There is no server, no account and no analytics. Exports leave the iPad only when you share them.
- **Works offline** once it's been opened.

## Set it up on her iPad (about 10 minutes)

1. Open the site in **Safari**, tap **Share → Add to Home Screen**, then open Quest Buddy from the new icon. Do all setup there, because the Home Screen app keeps its own data, separate from Safari.
2. **Start setup**: choose a parent PIN.
3. **Parent view → Quests**: read each starter quest, edit it with her OT's input, and approve it. Only approved quests reach her.
4. **Goals**: replace the placeholders with the goals you redraft with her OT and psychologist. Record a December baseline for each one.
5. **Roster**: add first names (optional) and her 2–3 OT-approved chores.
6. **Settings → Voice and microphone**: test both. For a more natural free voice, download an enhanced "English (Australia)" voice in iPad **Settings → Accessibility → Spoken Content → Voices**.
7. **Settings → 2-minute input link**: share it with support workers, teachers and therapists.
8. Back in her app, hold the 🔒 button to return to the parent view whenever you need it.

## Her day

| Touchpoint | What happens |
| --- | --- |
| Energy check-in | One tap on Great, Okay or Tired. This sets the day's load: Great runs the full day plus the stretch quest. Okay runs the full day and offers the stretch. Tired runs core steps only, with no stretch and no track activity, and no penalty. |
| Morning | Recall questions on last night's chapter, answered by voice. Then the morning routine quest and her morning chores. |
| Quest (after school) | One daily-living quest, this week's track activity and the stretch quest. Then afternoon chores. |
| Story (evening) | The buddy recaps her day's wins. On Sundays it adds a "Show the family" moment. Then it opens Audible, and she taps "I listened". |
| Big quest | Weekends, or every day when School holidays is on. |

Rules on every quest:

- **Her idea first.** She answers by voice before any options appear. Options show only after the thinking time, 8 seconds by default.
- **Breaks.** A break prompt appears every 15 minutes.
- **The world grows.** Each quest she finishes adds something to her buddy's world. A stretch attempt earns a star.

After each session the adult running it fills a **2-tap grown-up check**:

- **Help needed:** On her own, Supervision only, 1 prompt, 2+ prompts, or Hands-on help.
- **Did she ask to start?**
- **Who ran it.**

That check is the NDIS evidence.

## Input from the team (under 2 minutes, no login)

The input page runs on the person's phone. They tap their role, the type of note and a goal, then type or dictate one line and hit Send. Their phone sends you a text with a short code. Copy that text into **Parent view → Inbox** to add it. A "Quest idea" becomes a draft quest for you to finish and approve.

## Evidence and export

- **Log & export → NDIS progress report.** A printable report, which you can save as PDF. It shows, per goal:
  - the baseline;
  - weekly help-level counts;
  - results broken down by energy;
  - the supports behind the work;
  - story recall;
  - team notes;
  - "asked to start" by week.

  It counts only what was logged and makes no claims beyond that. You write the "What more funding would unlock" section yourself.
- **CSV.** Every log entry as one row.
- **Backup.** A JSON file. Do it weekly, because the iPad is the only copy. Restore it from Settings.

## Assumptions and gaps (flagged, not invented)

- **Placeholder goals.** Goals 1–3 are the brief's examples. Goal 4 is an empty slot for a memory and learning goal, which the morning recall maps to.
- **Starter quests.** Claude drafted them from the brief only, and all start as "needs approval".
  - Missing: recipes, specific chores, money amounts, and the morning routine order. Each gap is marked on its quest.
  - Movement and water quests are deliberately empty until her exercise physiologist or play physio sets them.
  - The personal safety, body and growing up, friendships, and faith and values tracks have no quests yet.
- **Rewards.** TV time, outings and pocket-money rules are open items. Chores have an optional $ amount, left blank.
- **Energy.** The check-in has three levels. The brief describes good days and hard days; "Okay" is my addition.
- **Recall questions.** If you don't write questions for tonight's chapter, the buddy asks the generic "What happened?" and "Who was in it?".
- **Voice capture.** It uses Safari speech-to-text. If that isn't available, it saves a short voice recording on the iPad instead. Recordings are never exported and are deleted after 30 days. If neither works, the helper types what she said.
- **Not yet tested on a real iPad:**
  - Speech recognition in Home Screen mode.
  - The `audible://` link that opens Audible.
  - The microphone permission prompt, which may appear each time the app is reopened.

  Run the Settings tests on day one.

## Built to grow without a rebuild

- **Natural voice.** `js/voice.js` exposes `registerProvider()`. Add a provider with the same `speak()` shape and select it in `settings.voice.provider`.
- **Generated activities.** Quests carry `source` and `status`. Claude-generated quests arrive as `status: 'draft'` and go through the same parent approval. See `js/planner.js`.
- **Siblings' own roster views.** Chores and ticks are already stored per child (`kidId`), so a per-child view is a new route over the same data.
- **Schema.** Data carries `schema: 1`. `store.js` fills in new fields when older saves load.

## Files

`index.html`, `styles.css`, `sw.js` (offline cache), `manifest.webmanifest`, `input.html` (team input page), `js/`:

- `content.js`: seed data
- `store.js`: storage
- `voice.js`
- `planner.js`: day logic
- `kid.js`: her screens
- `parent.js`
- `report.js`
- `ui.js`
- `input.js`

When you change files, bump `VERSION` in `sw.js` so iPads pick up the update.
