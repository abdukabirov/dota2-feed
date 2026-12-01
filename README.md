# Dota 2 Feed

Dota 2 Feed is a Python Telegram bot that monitors professional Dota 2 matches
and publishes illustrated draft previews and match results to a configured
channel.

## Overview

The bot periodically discovers matches from configured tier-one tournaments.
It posts a preview after the draft is sufficiently complete, then posts a
result image after the match finishes. A local JSON state file records posted
matches and live-match progress so restarts do not normally produce duplicates.

## Features

- Discovers live and recently completed professional matches, with filters for
  tier-one events and configured leagues.
- Publishes draft previews with team and player information, hero picks, bans,
  series context, and a stream link.
- Publishes result cards with the winner, score, duration, player statistics,
  and available item details.
- Recovers recently finished matches and supports manual posting and historical
  backfills.
- Retries transient Telegram and upstream API failures, observes rate limits,
  and caches selected API lookups.

## Architecture

`bot.py` starts the command-line application in `src/bot/main.py`. The
application combines match discovery and enrichment, validates preview and
result readiness, renders images, and sends them to Telegram.

- `opendota_discovery.py` discovers leagues and professional matches and fetches
  match snapshots, team details, and player details from OpenDota.
- `steam_fetcher.py` retrieves live league game data from the Steam Web API.
- `stratz_fetcher.py` uses STRATZ GraphQL for match details and Dota constants;
  it falls back to the OpenDota-maintained dotaconstants dataset for hero and
  item metadata when needed.
- `src/bot/discovery.py` filters and tracks live, recently deactivated, and
  recently completed matches.
- `image_generator.py` renders preview and result cards; `formatter.py` builds
  their Telegram captions.
- `storage.py` maintains the JSON state ledger, including posted-match records,
  tracked live games, and cached draft data.

The bot uses OpenDota, Steam, and STRATZ as upstream data sources and the
Telegram Bot API for delivery. API availability and credentials can affect the
detail available for a particular match.

## Technology

- Python 3.12
- `python-telegram-bot` and APScheduler
- Requests for upstream HTTP APIs
- Pillow for image generation
- Docker for containerized deployment

## Prerequisites

- Python 3.12 or Docker
- A Telegram bot token and a channel where the bot can publish messages
- A Steam Web API key for Steam live league data
- A STRATZ token for STRATZ match details
- An OpenDota API key is optional and can help with API access limits

The bot requires `TELEGRAM_TOKEN` and `CHANNEL_ID` at runtime. The channel
defaults to `@dotawatch`. Other providers can supply fallback data when an
optional upstream credential or endpoint is unavailable.

## Install and run

```bash
git clone https://github.com/abdukabirov/dota2-feed.git
cd dota2-feed
python -m venv .venv
```

Activate the virtual environment and install dependencies:

```bash
# macOS or Linux
source .venv/bin/activate

# Windows PowerShell
.\.venv\Scripts\Activate.ps1

python -m pip install -r requirements.txt
```

Set configuration as environment variables before starting the bot. Secret
values can also be supplied through the ignored text files listed below.

```bash
export TELEGRAM_TOKEN="your-telegram-bot-token"
export CHANNEL_ID="@your_channel"
export STEAM_API_KEY="your-steam-web-api-key"
export STRATZ_TOKEN="your-stratz-token"
export OPENDOTA_API_KEY="your-opendota-api-key"
```

On Windows PowerShell, use `$env:TELEGRAM_TOKEN = "..."` syntax instead of
`export`.

Validate the required Telegram configuration and start the scheduled worker:

```bash
python bot.py --validate-config
python bot.py
```

## Configuration

Environment variables take precedence over their corresponding secret files.
The files are read from the project directory and are ignored by Git.

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `TELEGRAM_TOKEN` | Yes | — | Telegram bot token; alternatively, use `telegram_token.txt`. |
| `CHANNEL_ID` | Yes | `@dotawatch` | Channel username or chat ID for published posts. |
| `STEAM_API_KEY` | No | — | Steam Web API key; alternatively, use `steam_api_key.txt`. |
| `STRATZ_TOKEN` | No | — | STRATZ API token; alternatively, use `stratz_token.txt`. |
| `OPENDOTA_API_KEY` | No | — | OpenDota API key; alternatively, use `opendota_api_key.txt`. |
| `STATE_FILE` | No | `data/bot_state.json` | Persistent match-posting and recovery state. |
| `DEFAULT_STREAM_URL` | No | Configured Twitch URL | Stream link included in preview captions. |
| `MIN_PREVIEW_BANS` | No | `14` | Minimum bans required before a draft preview is posted. |

Tournament IDs and names, polling interval, request limits, and other operating
defaults are defined in `config.py`. The container should mount persistent
storage at `/app/data` if the bot state must survive container replacement.

## Command-line options

| Command | Description |
| --- | --- |
| `python bot.py --validate-config` | Validate required runtime settings and exit. |
| `python bot.py --once` | Run one discovery and posting cycle. |
| `python bot.py --queue-status` | Print live and tracked match diagnostics. |
| `python bot.py --post-preview MATCH_ID` | Post a preview for a specific match. |
| `python bot.py --post-result MATCH_ID` | Post a result for a specific match. |
| `python bot.py --backfill N` | Post up to `N` recent matches. |
| `python bot.py --backfill N --any-league` | Backfill from any professional league. |
| `python bot.py --backfill-tier1 N` | Backfill up to `N` tier-one matches. |
| `python bot.py --backfill-league LEAGUE_ID` | Backfill recent matches from one league. |
| `python bot.py --backfill-league-story LEAGUE_ID` | Post available previews and results from a league. |
| `python bot.py --backfill-league-story LEAGUE_ID --story-count N` | Limit a league-story backfill to `N` matches. |
| `python bot.py --backfill-league-story LEAGUE_ID --force-story-backfill` | Ignore the recorded sent state for that story backfill. |

Backfill and manual-post commands publish to the configured Telegram channel.
Use them with care on a production bot.

## Docker

Build and run the container with a mounted state directory:

```bash
docker build -t dota2-feed .
docker run -d --name dota2-feed \
  --env-file .env \
  -v "$PWD/data:/app/data" \
  dota2-feed
```

The image uses Python 3.12 and starts `python bot.py`. On Windows, adapt the
volume path to the syntax supported by the installed Docker environment.

## Development and tests

Install the Python dependencies, then run the test suite:

```bash
python -m pip install -r requirements.txt
python -m unittest discover tests
```

Release tooling checks are run separately with:

```bash
npm ci
npm run test:release-config
```

The release tooling requires Node.js `^22.14.0` or `>=24.10.0`.

## Project layout

```text
bot.py                  Application entry point
config.py               Tournament, API, and runtime defaults
opendota_discovery.py   OpenDota discovery and match lookups
steam_fetcher.py        Steam live league data
stratz_fetcher.py       STRATZ match details and game constants
image_generator.py      Preview and result card rendering
formatter.py            Telegram caption formatting
storage.py              Persistent posting and recovery state
src/bot/                Discovery, orchestration, scheduling, and delivery
src/core/               HTTP client, caching, logging, and error utilities
src/models/             Match and player data models
src/services/            Image, caption, and match adaptation services
tests/                  Python and release configuration tests
```

## Releases

Current version: `1.0.0`

Releases are created from pushes to `master` after tests and the Docker build
pass. semantic-release analyzes Conventional Commits, updates the package
version and changelog, updates the version line above, creates a release commit
and `vX.Y.Z` tag, and publishes a GitHub Release. It does not publish this
private project to npm and does not create release pull requests.

The first release is calculated from the retained application history and
starts at `v1.0.0`; no baseline tag is needed. After that, `feat` creates a
minor release, `fix`, `perf`, `revert`, and `security` create patch releases,
and breaking changes create a major release. Internal maintenance types such
as `docs`, `test`, `build`, `ci`, `style`, `refactor`, and `chore` do not
independently trigger releases or appear in public release notes.

## License

No license file is currently included in this repository.
