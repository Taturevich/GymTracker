# GymTracker

[![Check and deploy](https://github.com/Taturevich/GymTracker/actions/workflows/check.yml/badge.svg)](https://github.com/Taturevich/GymTracker/actions/workflows/check.yml)

A strength log for Telegram Mini Apps. Pick an exercise or type your own, enter the weight and reps, and use **Add set** to repeat the previous values. Copy a past entry, backdate a session, or tap any history row to correct or delete it. Enter zero for unweighted sets. For dumbbells or added weight, choose one convention and use it consistently.

## Search and log

The first screen focuses exercise search and puts previously logged exercises first. Type part of a name, an abbreviation like RDL or OHP, or a new exercise name. Pick an existing exercise to view its chart and use **Log sets** to add another entry.

Select kg or lb on each set. Changing units converts the number already entered. The value below the field shows the other unit. History preserves each set's chosen unit. Charts use the default set in Settings. Internally GymTracker uses the [NIST pound conversion](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication250-31.pdf#page=75) of exactly 0.45359237 kg per pound. Stored loads retain their precision when the display is rounded.

## Profile and references

Settings stores optional height, weight, sex and age. Saving a changed weight updates today's record. The current age is entered manually. A lift's best external load divided by the current body weight appears on its chart page. It is not a percentile. [Competition data](https://www.sciencedirect.com/science/article/pii/S1440244024002469) describe competitive powerlifters and cannot stand in for all people.

### Strength comparisons

Set age, sex and body weight to see reference one-rep maximums (1RM). Height is stored but has no coefficient in these studies. Both tables use multiples of body weight. The app multiplies the matching ratios by current body weight in kg and converts once to the display unit. Neither study represents everyone worldwide.

- **Fitness tests, ages 20–59**. The [Cooper Institute tables from 1997, reproduced by the University of Ferrara on slide 48](https://www.unife.it/medicina/scienzemotorie/minisiti-LT/valutazioni-funzionali-I/materiale-didattico/valutazioni-funzionali-i-2015-2016/Forza%20e%20Resistenza%20muscolare.pdf/at_download/file#page=48) give an average category for bench press and leg press by sex and decade. This is a range, not a population mean. Leg press results depend on the machine. For a 75 kg man aged 30–39, the bench press range is 0.86 to 1.00 times body weight, or 64.5–75 kg.
- **Competitive powerlifters, ages 18+**. [Van den Hoek et al. (2024)](https://pubmed.ncbi.nlm.nih.gov/39060209/) analysed 809,986 competition entries. These comparisons use median ratios from the [squat](https://fitnessnorms.com/strength/squat/), [bench press](https://fitnessnorms.com/strength/bench-press/) and [deadlift](https://fitnessnorms.com/strength/deadlift/) age and sex tables. The competitors lifted without supportive suits in drug-tested competitions. Entries may include repeat competitors.

The exercise view uses the fitness range when available and labels competitive medians separately. The green marker is the best estimate on the latest day with a qualifying set, independent of the selected chart period. The grey band or marker shows the reference. Exercise variants without a matching table have no comparison. These figures are descriptive, not suggested training loads.

## Try it without Telegram

Download **GymTracker-offline** from a successful [Actions run](https://github.com/Taturevich/GymTracker/actions/workflows/check.yml), unzip it and open GymTracker.html in a modern browser. Browser data stays in local storage and does not sync to Telegram. Moving the file, clearing site data or using private browsing can lose access to that log.

For development use Node 24 or newer. The CLI and other dependencies are locked in package-lock.json.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. To verify the production build and create a standalone HTML file, run the following.

```sh
npm test
npm run build
npx playwright install chromium --only-shell
npm run e2e
node offline.js
npx tgcloud status
```

## Charts

Tap **Charts** on the search screen. The grid shows all logged exercises, most recent first. Select a metric and period once for all charts. Tap an exercise name for its history. Back returns to the same view.

Use the line chart icon to compare exercises on one scale. Tap a name in the legend to hide or show its line. Tap the chart to see values for one date. A dash means no value was recorded that day. **Latest** restores each exercise's most recent value in the selected period.

## Reading the chart

Each point combines every logged set for one exercise on one calendar day. Drag or tap the plot, or use the arrow keys, Home and End. The change is measured from the first plotted value in the selected window. The windows are 30, 90 and 365 days or all recorded dates. Missing days have no observations. Lines between points are visual guides.

| View | Daily calculation |
| --- | --- |
| Top weight | Maximum logged load. The trophy shows the all-time best across all dates. |
| Volume | Sum of load × repetitions for each set. Body weight is excluded. |
| Reps | Sum of all repetitions |
| Sets | Number of logged sets |
| Est. 1RM | Highest Brzycki estimate, weight × 36 / (37 − reps), for weighted sets of 1–10 reps. Days without qualifying sets are omitted. |

The estimate is a comparison metric. It does not prescribe a weight to attempt. Weights are stored in kilograms and displayed in kg or lb. Exercise names are matched without case differences.

### Product research

[Hevy](https://apps.apple.com/us/app/hevy-workout-tracker-gym-log/id1458862350) and [Strong](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577) each showed 4.9 stars and over 100,000 US ratings at review. Both pair quick logging with exercise history. [Hevy’s performance charts](https://www.hevyapp.com/features/gym-performance/) informed the metric choices. [Strong documents Brzycki](https://help.strongapp.io/article/133-1rm) for estimated maximums. The ten-rep cutoff and daily grouping are GymTracker choices. The scope excludes coaching, feeds, subscriptions and routine planning.

## Deploy to Telegram Serverless

1. Use a dedicated bot for GymTracker. In [BotFather](https://t.me/BotFather), enable Serverless when access is granted. Get its **CLI Access** token. Keep it out of source control and logs.
2. Add the token as the [repository Actions secret](https://github.com/Taturevich/GymTracker/settings/secrets/actions) named `TGCLOUD_TOKEN`. Use the Serverless credential, separate from the Bot API token.
3. Run **Check and deploy** on main from Actions. Subsequent pushes to main also deploy after checks pass. Without the secret the job explicitly skips publication. Pull requests only run verification.
4. Use the HTTPS URL printed by the CLI for the bot's Mini App launch button in BotFather. Verify launch inside Telegram, save and reload a set, and check a second account sees a separate log.

The workflow fetches the current snapshot before pushing the repository's modules and dist. **Use a dedicated bot** since a full push can replace existing modules and update webhook handling. Git is the source of truth. Safe schema changes run separately with `tgcloud migrate --safe`. Review skipped migration warnings manually. For local cloud work, use `npx tgcloud login` and keep .tgcloud private.

The [official platform guide](https://core.telegram.org/bots/serverless/) describes the hosted V8 runtime. The app loads Telegram's WebApp SDK on tgcloud.ai and uses Serverless.call. The endpoint trusts only the verified caller in ctx.initData, scopes each SQLite query to that caller and stores the same key/value pages as the Mini App. The client merges revisions and retries unsent changes.

Local tests run the actual endpoint with a Node SQLite adapter and simulate the Telegram WebApp bridge in Chromium. They do not execute Telegram's hosted runtime, migration engine or authentication. The CLI's run command is remote. Live verification needs an approved bot.

The CLI scaffold supplied AGENTS.md and [the SDK reference](docs/tgcloud-sdk.md). See [its license](docs/tgcloud-LICENSE).

## Telegram Mini App

[Open GymTracker on GitHub Pages](https://taturevich.github.io/GymTracker/). Set the bot menu through BotFather's /setmenubutton command using this URL. A Main Mini App can also use this URL. The preview does not require the bot token or a server. It cannot respond to bot messages. The /start handler is for the future Serverless deployment.

### Sync and recovery

Open the updated Mini App in the same bot on each existing device while connected. Wait for the checked cloud before clearing device storage or changing the launch URL. Existing account-specific logs are read in place and the original keys are retained. The local user ID namespaces the cache only. A plain browser or offline file has a separate log. Use the header storage icon to export that log, then import it in Telegram.

Tap **Sync** for the Telegram sync status. The phone icon means device only. A spinner means syncing. An orange cloud means changes may still be local. Tap for status, retry or a JSON backup. Exports contain personal data and complete set history. Keep them private. Import merges by ID and revision. It cannot undo a newer deletion. Two separately logged workouts with identical sets remain separate.

### Storage contract

- Local saves complete first. Sync runs on startup, changes, reconnection, foreground and every minute while visible. [Telegram CloudStorage](https://core.telegram.org/bots/webapps#cloudstorage) is scoped to one bot and user. It supports 1,024 keys and 4,096 characters per value. GymTracker caps each page at 4,096 UTF-8 bytes and counts other keys against quota.
- Each installation writes its own numbered gt1 pages, packing records into its last page and caching sealed pages during the session. No shared index or key per set. Full reads precede writes and Telegram writes are read back. The sync diff is recomputed from durable local records on retry.
- A page maps a workout ID, profile field or dated weight to [revision, edit time, value]. Workout values contain date, exercise and ordered [kg, reps, optional lb flag] tuples. Higher revisions win. On ties a deletion wins, then later edit time, then a deterministic payload comparison. A simultaneous edit to the same workout resolves as one complete version. Deletion markers prevent stale copies from reviving records.
- On the same bot, the Serverless host uses the SQLite adapter and reads Telegram pages as a one-time source per installation. It marks the handoff complete only after successful writes. No JSON conversion or manual database import is required. Keep this reader until all users have transferred their history. The old host cannot see later SQLite edits. Retire the Pages writer after cutover and remove the bootstrap and Telegram adapter after transfer. Unsynced device-only data needs the original web view or a backup.
