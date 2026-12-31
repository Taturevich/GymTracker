# GymTracker

[![Check and deploy](https://github.com/Taturevich/GymTracker/actions/workflows/check.yml/badge.svg)](https://github.com/Taturevich/GymTracker/actions/workflows/check.yml)

A strength log for Telegram Mini Apps. Pick an exercise or type your own, enter the weight and reps, and use **Add set** to repeat the previous values. Copy a past entry, backdate a session, or tap any history row to correct or delete it. Enter zero for unweighted sets. For dumbbells or added weight, choose one convention and use it consistently.

![Exercise history and top weight chart with sample data](docs/desktop.png)

## Try it without Telegram

Download **GymTracker-offline** from a successful [Actions run](https://github.com/Taturevich/GymTracker/actions/workflows/check.yml), unzip it and open GymTracker.html in a modern browser. Choose **My log** to leave the temporary demo and record personal sets. Browser data stays in local storage and does not sync to Telegram. Moving the file, clearing site data or using private browsing can lose access to that log.

For development use Node 24 or newer. The CLI and other dependencies are locked in package-lock.json.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Choose **View demo** for sample data. To verify the production build and create a standalone HTML file, run the following.

```sh
npm test
npm run build
npx playwright install chromium --only-shell
npm run e2e
node offline.js
npx tgcloud status
```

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

The [official platform guide](https://core.telegram.org/bots/serverless/) describes the hosted V8 runtime. The app loads Telegram's WebApp SDK on tgcloud.ai and uses Serverless.call. The endpoint trusts only the verified caller in ctx.initData, scopes each SQLite query to that caller and checks revisions on edits and deletions. It stores one JSON set list per entry and reads in pages of 50. It never silently saves a failed cloud operation in browser storage.

Local tests run the actual endpoint with a Node SQLite adapter and simulate the Telegram WebApp bridge in Chromium. They do not execute Telegram's hosted runtime, migration engine or authentication. The CLI's run command is remote. Live verification needs an approved bot.

The CLI scaffold supplied AGENTS.md and [the SDK reference](docs/tgcloud-sdk.md). See [its license](docs/tgcloud-LICENSE).

## Device-only Telegram preview

[Open GymTracker on GitHub Pages](https://taturevich.github.io/GymTracker/). Set the bot menu through BotFather's /setmenubutton command using this URL. A Main Mini App can also use this URL. The preview does not require the bot token or a server. It cannot respond to bot messages. The /start handler is for the future Serverless deployment.

The preview stores workouts in the current web view. The Telegram user identifier only separates local storage keys and is not an authentication boundary. A browser outside Telegram has its own log. Clearing Telegram's website data can erase this history. A future Serverless deployment will use a separate log. Update the bot menu and Main Mini App URL when switching hosts.

Use **Log sets** to type an exercise or choose a suggestion. After the first entry, **Find exercise** searches logged and suggested lifts, including abbreviations like RDL or OHP. Choose an existing exercise for its chart, or a new one to start logging.
