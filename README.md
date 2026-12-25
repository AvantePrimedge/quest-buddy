# Quest Buddy (v3)

A daily program and iPad app that builds a child's independence in daily living. She does the quests; a recorded voice guides her. This README covers the app only. Anything about a particular child belongs on the iPad or in private notes, never in this public repo.

- **Cost:** $0. It's static files on GitHub Pages and uses the iPad's built-in voice and speech-to-text.
- **Data:** everything stays on her iPad. There is no server, no account and no analytics. Exports leave the iPad only when you share them.
- **Works offline** once it's been opened.

## Set it up on her iPad (about 10 minutes)

1. Open the site in **Safari**, tap **Share → Add to Home Screen**, then open Quest Buddy from the new icon. Do all setup there, because the Home Screen app keeps its own data, separate from Safari.
2. **Start setup**: choose a parent PIN.
3. **Parent view → Quests**: read each starter quest, edit it with a therapist's input if you have one, and approve it. Only approved quests reach her.
4. **Goals**: replace the placeholders with your own. Her first two weeks in the app become the starting point by themselves.
5. **Roster**: add first names (optional) and her 2–3 chores.
6. **Settings → Voice and microphone**: test both. For a more natural free voice, download an enhanced "English (Australia)" voice in iPad **Settings → Accessibility → Spoken Content → Voices**.
7. **Settings → 2-minute input link**: share it with support workers, teachers and therapists.
8. **Today → Try a session yourself**: go through a morning or an after-school sitting as she will. It runs on a copy, so nothing goes in her log. Tap **End trial** when you're done.
9. Back in her app, hold the 🔒 button to return to the parent view whenever you need it.

## Her day

The first time she opens it, she styles and names two girls: herself and her sister. Hair or headscarf, colours, skin tone and a name for each. The names stay on the iPad. The two explore every world together: she leads, and her sister asks. After that each day has two sittings, and she carries on where she stopped.

| Part | What happens |
| --- | --- |
| **Opening** (first time each day) | What day is it? What's the date? What's the weather? What will you need? She answers out loud first. Choices appear after some thinking time, and a miss gets a clue. |
| **Before school** (about 15 minutes) | The opening, this week's topic, one idea, the energy check, about 7 minutes of games, then getting ready. |
| **After school** (about 35 minutes) | What does she remember? The idea again, 10 minutes of play, a calm break, one real-life quest (about 12 minutes), a second break, then a 5-minute surprise. She can go straight to the quest. All times are in Settings, and the day can be set back to one sitting. |
| **Morning** | Recall questions on last night's chapter, the morning routine quest and her morning chores. |
| **Chores** | Her part of the family roster. |
| **Story** (evening) | Recap of her wins, "Show the family" on Sundays, then Audible. |
| **More** | Appears once the day's world quest is done: the week's track activity, the stretch quest and afternoon chores. |
| **Weekends and holidays** | The same two sittings at any time of day. On Saturday and Sunday the big quest takes the quest spot once one is approved, and a Write button opens the pages to print. |
| **Weekend and holiday mode** (a parent switches it on, or sets it for every weekend) | One long sitting instead of two. She plays in 30-minute blocks, with a short calm rest halfway. Then the voice asks her to get up and move (five gentle moves, on by default, for her therapists to review; parents can untick or reword them), and the app locks for a 15-minute break away from the screen. Closing the app doesn't skip it. Games have more rounds, two stories play back to back, and the big quest comes every day. A day limit (3 hours of use by default) ends the day; a parent can add 30 minutes. Tired days use 20-minute blocks. All times are in Settings. |

**A world a week.** The week's topic is a world, with five ideas, one a day. All seven are on, each with two topics (`packs/index.json` lists what's on). A world needs a parent's approval before she can enter it. Parents choose the order in the learning plan. *My topics* shows her what she has explored, with no scores. The week's life-skill track takes every second day's quest when a quest for it is approved. It isn't announced to her.

**Say it, then write it.** Three pages per topic. She answers out loud, a grown-up checks the words, and the page prints them large for her to copy. Tired days drop to tracing. There are five levels: trace, copy, copy and add (where she starts), key words, on her own. An OT can advise which fits.

**Games:** Listen (guess the sound), Feed or Pack (remember an order), Create (mirror drawing in light that plays notes, following a colour pattern), Story (a 3-minute story from the world, told by the voice, with five questions along the way; a miss replays the part with the answer) and Explore (new facts, recall, and true-or-not rounds). Listen and Feed get harder after three clean wins and easier after two rounds that needed help. Nothing is marked wrong.

**The app steps in.** After about 9 seconds of quiet in a game, or 45 seconds in a real task, the app offers a hint. The app is an aid: its hints are counted apart and never as prompts.

**Challenge.** Every activity has its own level, listed in `js/levels.js`. She starts at level 2 (writing at 3). A level goes up after 3 clean goes and down after 2 that needed help. Tired days sit one step lower and move nothing. Help still comes within about 10 seconds at every level. Parents see, change or lock each level under **Challenge**.

**No finish line.** Explore gives her facts she hasn't met first, then brings them back as questions, longest ago first. Pearls keep counting, finds return with a second fact, and topics come back once there are no new ones. The app can't invent facts by itself: new learning arrives as packs, and **Worlds** shows how many facts she has left.

**Everyday topics.** A parent adds something coming up in real life in a few lines, recorded in their own voice if they like. It plays after the week's topic on the days they pick. The words and recordings stay on the iPad, and recordings are not in the backup file.

**Experiments.** Each world can hold a science experiment, done with a grown-up. It shows as a button in that world once a parent approves it, and never replaces the day's quest.

**Pearls and worlds.** Each day she does her quest (finishing or trying) she opens a chest: one pearl and one find. The map shows her pearls, what five of them open, and whether today's pearl is still waiting. *My finds* shows what she has found in each world and what is still to find. A parent can open any world at any time, or preview it on a copy where nothing is saved. One pearl a day, whether she finished or tried, on tired days too. If she only did the morning, the pearl is waiting next time. A world opens in its own week, or sooner with five pearls from the world before it. An open world without an approved pack says "Nearly ready".

Rules on every quest:

- **Her idea first.** She answers by voice before any options appear. Options show only after the thinking time, 8 seconds by default.
- **Breaks.** A break prompt appears every 15 minutes.
- **The world grows.** Each session adds a find to that world, and every pearl adds to its scenery.

After each session the adult running it fills a **2-tap grown-up check**:

- **Help from a person:** On her own, Supervision only, 1 prompt, 2+ prompts, or Hands-on help.
- **Did she ask to start?**
- **Who ran it.**

That check is what the progress report counts. The log also records how many hints the app gave (`app_hints_not_prompts` in the CSV) in each quest, and which games she played.

## Input from the team (under 2 minutes, no login)

The input page runs on the person's phone. They tap their role, the type of note and a goal, then type or dictate one line and hit Send. Their phone sends you a text with a short code. Copy that text into **Parent view → Inbox** to add it. A "Quest idea" becomes a draft quest for you to finish and approve.

## Weather

A parent picks the nearest area in Settings. Once a day the iPad asks [Open-Meteo](https://open-meteo.com/) for that area's forecast: free for non-commercial use, no account or key, data under CC BY 4.0. The request holds only the area's rounded position. With no area or no internet, she looks outside and says what she sees.

## Parent view

Behind the PIN on her iPad: **Learning plan** (this week and the next four, ideas heard, answers to rate, topic editor), **Print**, **Usage** (minutes, sittings, quests, plus a weekly summary to send to a phone), **Challenge** (levels), **Everyday** (their own topics), **Worlds** (preview and open worlds, version, what changed, new packs). Nothing is sent by itself and nothing is stored online.

## Evidence and export

- **Log & export → NDIS progress report.** A printable report, which you can save as PDF. It shows, per goal:
  - her starting point (her first two weeks in the app, with the real dates) and what came after it;
  - weekly help-level counts;
  - results broken down by energy;
  - the supports behind the work;
  - story recall;
  - team notes;
  - "asked to start" by week.

  It counts only what was logged and makes no claims beyond that. You write the "What more funding would unlock" section yourself.
- **CSV.** Every log entry as one row.
- **Backup.** A file locked with a password you choose (AES-256-GCM, key from PBKDF2-SHA-256 with 600,000 rounds, in `js/backup.js`). Do it weekly, because the iPad is the only copy. The password is typed once; after that a backup is one tap. **A forgotten password can't be reset, and the backup can't be opened without it.** Restore from Settings. Older backups without a password still open. The parent PIN isn't in the file, and restoring keeps the PIN already on the iPad.

The report and the CSV are made to share, so they aren't locked.

## Parent PIN

Five wrong PINs start a pause: 1 minute, then 5, then 15 after each further miss (`js/lock.js`). It survives a reload, always ends by itself, and is forgotten after a day. The parent view locks as soon as you go back to her app, and after 10 minutes without changing screens. The PIN keeps a child or a passer-by out of the parent view. It doesn't encrypt what's on the iPad, so set an iPad passcode as well.

## Assumptions and gaps (flagged, not invented)

- **Placeholder goals.** Goals 1–3 are examples. Goal 4 is an empty slot for a memory and learning goal, which the morning recall maps to.
- **Starter quests.** Claude drafted them, and all start as "needs approval".
  - Missing: recipes, specific chores, money amounts, and the morning routine order. Each gap is marked on its quest.
  - Movement and water quests are deliberately empty until an exercise physiologist or physio sets them.
  - The safety, body and growing up, friendships, and faith and values quests are drafts in `packs/life-skills-1.json`. They aren't tied to a world, so the file isn't in `packs/index.json`. Growing up, friendships and "My body rules" stay unapproved until a psychologist has reviewed them. Quests can carry `cover` (the name she sees), and a step can `wait` for a grown-up.
- **Rewards.** TV time, outings and pocket-money rules are open items. Chores have an optional $ amount, left blank.
- **Energy.** The check-in has three levels: great, okay and tired.
- **Recall questions.** If you don't write questions for tonight's chapter, the app asks the generic "What happened?" and "Who was in it?".
- **Voice capture.** It uses Safari speech-to-text. If that isn't available, it saves a short voice recording on the iPad instead. Recordings are never exported and are deleted after 30 days. If neither works, the helper types what she said.
- **Not yet tested on a real iPad:**
  - Speech recognition in Home Screen mode.
  - The `audible://` link that opens Audible.
  - The microphone permission prompt, which may appear each time the app is reopened.

  Run the Settings tests on day one.

## Adding new activities (content packs)

1. Add a file to `packs/` (copy `underwater-2.json`) and list it in `packs/index.json` and in `FILES` in `sw.js`. Sounds must exist in `js/fx.js`, and pictures in `js/art.js` or `art/pics/`.
2. Record the voice: `node tools/collect_lines.mjs`, then `python tools/make_voice.py`. It uses Google Text-to-Speech (voice Leda), sends only new lines, and stays inside the free 1 million characters a month. The key never goes in this repo. Quests listed in `voice/hold.json` are not recorded.
3. Bump `VERSION` in `sw.js`. If you redraw a picture that already exists, bump `ART` too.

The pack arrives on the iPad the next time it's online. It waits in **Parent view → Worlds** until a parent approves it. Quests inside a pack also need their own approval. A new world needs an entry in `PLACES` and a background in `js/adventure.js`, and a pack with a `topic` (five ideas, an open question and four pictures).

Food quests follow the family's food rules (halal, no nuts, no fish), and the adult checks the labels.

## Built to grow without a rebuild

- **Natural voice.** Recorded clips in `audio/` (Australian, Google Chirp 3 HD, Leda). Lines without a clip, such as quests you write or a name she makes up, use the iPad voice. `js/voice.js` exposes `registerProvider()` for another voice service.
- **Generated activities.** Quests carry `source` and `status`. Claude-generated quests arrive as `status: 'draft'` and go through the same parent approval. See `js/planner.js`.
- **Siblings' own roster views.** Chores and ticks are already stored per child (`kidId`), so a per-child view is a new route over the same data.
- **Schema.** Data carries `schema: 1`. `store.js` fills in new fields when older saves load.

## Pictures

`art/` holds small image files rendered ahead of time with Blender (`pip install bpy`), from the scripts in `tools/art3d/`. Grey areas are coloured on the iPad with a matching mask, so one picture covers every colour she picks. The girls' heads, hair and clothes start from MakeHuman's CC0 assets. No photos of real people are used.

## Files

`index.html`, `styles.css`, `sw.js` (offline cache), `manifest.webmanifest`, `input.html` (team input page), `js/`:

- `content.js`: seed data
- `store.js`: storage
- `voice.js`
- `planner.js`: day logic
- `kid.js`: her screens
- `parent.js`
- `report.js`
- `lock.js`: the pause after wrong PINs
- `backup.js`: password-locked backups and restoring them
- `adventure.js`: her map, ocean, games, quest scenes and surprise
- `art.js`: pictures drawn in code, and the way in to the rendered ones
- `girls.js`, `pictures.js`: the two girls, rendered pictures and world scenes, coloured on the iPad
- `start.js`: her starting point and what came after
- `fx.js`: sound effects and music, made on the iPad
- `stage.js`: the animated background
- `today.js`: the day, date and weather opening
- `weather.js`, `places.js`: the forecast and the list of areas
- `plan.js`: weekly topic, ideas, usage and the weekly summary, as plain data
- `topics.js`: topic screens, My topics and the writing pages
- `sheets.js`: draws the A4 pages and the PDF
- `parentplan.js`: learning plan, print, usage and updates
- `levels.js`: every activity's levels
- `everyday.js`, `record.js`: everyday topics and lines in a parent's voice
- `preview.js`: a parent looks at one world on a copy (a whole trial sitting is in `store.js`)
- `art-worlds.js`: pictures and backdrops for the five land worlds, as outline data
- `packs.js`: worlds, pearls and content packs
- `ui.js`
- `input.js`

When you change files, bump `VERSION` in `sw.js` so iPads pick up the update.
