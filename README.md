# StudyQuest

A study tracker for iPhone, made as a web app (PWA): study timer with an optional
pomodoro mode, streaks, a daily goal ring, a heatmap, stats per course, XP and levels.

All data is stored on the phone itself (localStorage). Nothing is sent anywhere.

## Put it online with GitHub Pages

1. On github.com, click **New repository**. Name it, for example, `study-tracker`.
   Make it **Public** and click **Create repository**.
2. On the empty repo page, click **uploading an existing file**.
   Drag in everything from this folder, **including the `icons` folder**, then click
   **Commit changes**.
3. Go to **Settings → Pages**. Under *Build and deployment*, choose
   **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
4. Wait 1–2 minutes. Your app is at `https://YOUR-USERNAME.github.io/study-tracker/`.

Using git instead:

```bash
cd studyquest
git init
git add .
git commit -m "StudyQuest v1"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/study-tracker.git
git push -u origin main
```

## Install it on the iPhone

1. Open the link in **Safari**.
2. Tap **Share**, then **Add to Home Screen**, then **Add**.
3. From now on, open it **only from the Home Screen icon**.

Important: the Home Screen app has its own storage, separate from Safari.
Sessions you log in a Safari tab won't appear in the installed app.

## Updating the app

1. Change the files and upload them again (or `git push`).
2. In `sw.js`, raise the version in `CACHE` (for example `studyquest-1.0.1`),
   and change `APP_VERSION` in `app.js` to match.
3. On the iPhone, close the app fully and open it again. If you still see the
   old version, do this a second time.

## Backups

Settings → Backup → **Export backup** saves a `.json` file (for example to Files or iCloud Drive).
**Import backup** restores it. Export one before deleting the app from your Home Screen,
because deleting it also deletes its data.

## How the rules work

- **Streak**: a day counts when you study at least the *minimum per day* (Settings → Streak).
  A day with a goal of 0 is a rest day: it doesn't break the streak. Today never breaks it,
  because it isn't over yet.
- **Daily goal**: set per weekday in Settings. Tap the ring on Today to change just today's goal.
- **New day starts at 4:00** by default, so studying until 1am still counts for the evening before.
- **XP**: 1 XP per minute studied, +50 XP when you reach the day's goal, and on each streak day
  a bonus of 5 XP × streak length (max 100 XP). Level *L* starts at 50·L·(L−1) XP.
- **Pomodoro**: when a focus block or a break ends, the timer waits for you to tap.
  Only focus time counts as study time.
- **Starting a session**: tap the play button in the middle of the tab bar, pick a timer, then a course.
  While a session runs, that button shows the clock; tap it to open the timer.
- **Timer modes**: Free (counts up), Pomodoro, and Countdown (pick a length, +10 min when time's up).
  Tap the course name on the timer to switch course; the time so far is saved to the first course.
- **Weekly goal**: set in Settings, +100 XP each week you reach it.
- **Streak freezes**: every 7 days of streak earns one (max 2). A missed day uses one automatically.
- **Session notes**: after each session, rate your focus (1–5), pick what you did and add a note.
- **Appearance**: Settings → Appearance: 10 themes, 14 accent colours, 12 backgrounds, 4 fonts.
- **This week (Stats)**: your week so far against the same days of last week. The 30-day chart
  shows each day as a bar, and the line is a 5-day average so the trend is easy to read.
- **Course symbols**: pick a symbol per course when you add or edit it (Settings → Courses).
- **Level frames**: bronze at level 5, silver at 10, gold at 15, platinum at 20, diamond at 30.
- **Badges**: 19 achievements (streaks, goals, long sessions, total hours…). See them in Stats.
- **Celebrations**: level ups, daily goals, streak milestones (3, 7, 14, 21, 30… days) and new badges
  each get their own screen with confetti.

## Files

| File | What it does |
|---|---|
| `index.html` | Page structure and iPhone app settings |
| `style.css` | All the styling |
| `app.js` | All the logic: timer, streaks, XP, stats, storage |
| `sw.js` | Service worker, so the app opens offline |
| `manifest.webmanifest` | App name, colours and icons |
| `icons/` | Home Screen icons |

## Ideas for later

- Push notifications when a pomodoro ends (needs a small server for Web Push).
- Sync between devices and a friends leaderboard (needs accounts and a database).
