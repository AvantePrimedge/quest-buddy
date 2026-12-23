# Quest Buddy (v2)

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

The first time she opens it, she makes her buddy: creature, colour, sound and name. After that she taps her energy, then sees her map of worlds.

| Part | What happens |
| --- | --- |
| **World adventure** (after school, or any time) | 10 minutes of play, a one-minute calm break, one real-life quest, then a 3-minute surprise. She can go straight to the quest. All three times are in Settings. |
| **Morning** | Recall questions on last night's chapter, the morning routine quest and her morning chores. |
| **Chores** | Her part of the family roster. |
| **Story** (evening) | Recap of her wins, "Show the family" on Sundays, then Audible. |
| **More** | Appears once the day's world quest is done: the week's track activity, the stretch quest and afternoon chores. |
| **Big quest** | Weekends, or every day when School holidays is on. |

**Games in Underwater:** Listen (guess the sound), Feed (remember an order for the anglerfish), Create (mirror drawing in light that plays notes) and Story (spin a deep-sea scene, watch it, say how it feels). Listen and Feed me get harder after three clean wins and easier after two rounds that needed help. Nothing is marked wrong.

**The buddy steps in.** After about 9 seconds of quiet in a game, or 45 seconds in a real task, the buddy offers a hint.

**Pearls and worlds.** Every session that reaches the quest or surprise earns a pearl, whether she finished or tried, on tired days too. Five pearls open the next world. Only Underwater is built; an unlocked world that isn't built yet says "Nearly ready".

Rules on every quest:

- **Her idea first.** She answers by voice before any options appear. Options show only after the thinking time, 8 seconds by default.
- **Breaks.** A break prompt appears every 15 minutes.
- **The world grows.** Each session adds a creature to her ocean, and more coral with every pearl.

After each session the adult running it fills a **2-tap grown-up check**:

- **Help needed:** On her own, Supervision only, 1 prompt, 2+ prompts, or Hands-on help.
- **Did she ask to start?**
- **Who ran it.**

That check is the NDIS evidence. The log also records how many times the buddy gave a hint in each quest, and which games she played.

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

## Adding new activities (content packs)

1. Add a file to `packs/` (copy `underwater-2.json`) and list it in `packs/index.json` and in `FILES` in `sw.js`. Sounds must exist in `js/fx.js` and pictures in `js/art.js`.
2. Record the voice: `node tools/collect_lines.mjs`, then `python tools/make_voice.py MODEL.onnx VOICES.bin`. It's free and only records new lines. The model files are on the [kokoro-onnx releases page](https://github.com/thewh1teagle/kokoro-onnx/releases).
3. Bump `VERSION` in `sw.js`.

The pack arrives on the iPad the next time it's online. It waits in **Parent view → Worlds** until a parent approves it. Quests inside a pack also need their own approval. A new world needs `ready: true` in `js/packs.js`, its own scene in `js/adventure.js`, and a pack.

Food quests: halal, no nuts, no fish, and the adult checks the labels.

## Built to grow without a rebuild

- **Natural voice.** Recorded clips in `audio/` (British, Kokoro). Lines without a clip, such as quests you write or a name she makes up, use the iPad voice. `js/voice.js` exposes `registerProvider()` for another voice service.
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
- `adventure.js`: her map, ocean, games, quest scenes and surprise
- `art.js`: every picture, drawn in code
- `fx.js`: sound effects and music, made on the iPad
- `stage.js`: the animated background
- `packs.js`: worlds, pearls and content packs
- `ui.js`
- `input.js`

When you change files, bump `VERSION` in `sw.js` so iPads pick up the update.
