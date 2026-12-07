<!-- markdownlint-disable MD033 -->
<h1 align="center">Dota 2 Feed</h1>

<p align="center">A Telegram bot that tracks professional Dota 2 matches and publishes illustrated draft previews and match results.</p>

<p align="center">
  <img alt="Python" src="https://img.shields.io/badge/-Python-3776AB?style=flat-square&amp;logo=python&amp;logoColor=white" />
  <img alt="Docker" src="https://img.shields.io/badge/-Docker-2496ED?style=flat-square&amp;logo=docker&amp;logoColor=white" />
  <img alt="Telegram Bot API" src="https://img.shields.io/badge/-Telegram_Bot_API-26A5E4?style=flat-square&amp;logo=telegram&amp;logoColor=white" />
  <img alt="Pillow" src="https://img.shields.io/badge/-Pillow-3776AB?style=flat-square" />
</p>

<p align="center"><a href="https://t.me/dotawatch">Telegram Channel</a> · <a href="https://github.com/abdukabirov/dota2-feed/releases/latest">Latest Release</a> · <a href="CHANGELOG.md">Changelog</a></p>
<!-- markdownlint-enable MD033 -->

## Overview

Dota 2 Feed follows professional matches in configured tier-one tournaments and publishes match updates to the [DotaWatch Telegram channel](https://t.me/dotawatch). It creates illustrated draft previews and result cards with team, hero, and player information.

OpenDota provides match discovery and snapshots. Steam adds live-game and scoreboard context, while STRATZ supplements match and player details when available. The bot combines these sources rather than relying on any one provider for every field.

## Features

- Discovers live and recently completed professional matches, with configured tier-one tournament filtering.
- Builds draft previews with team names, player details, picks, and bans when enough draft data is available.
- Publishes result cards with the winner, score, duration, player statistics, and available item details.
- Enriches live matches with Steam scoreboard and series information; STRATZ supplements match and player data.
- Runs scheduled checks every four minutes by default, processing up to six candidates per cycle.
- Persists match and draft state so it can recover across restarts and avoid duplicate posts.
- Provides CLI commands for diagnostics, individual match posts, and league or match backfills.

## Preview

Example result card from the Esports World Cup 2026, showing the current `@dotawatch` channel branding.

<!-- markdownlint-disable MD033 -->
<p align="center"><img src="docs/images/ewc-2026-result.png" alt="Esports World Cup 2026 match result card with DotaWatch channel branding" width="80%" /></p>
<!-- markdownlint-enable MD033 -->

## How it works

```text
┌───────────┐  ┌────────────┐  ┌────────┐
│ OpenDota  │  │ Steam API  │  │ STRATZ │
└─────┬─────┘  └─────┬──────┘  └───┬────┘
      │              │             │
      └──────────────┼─────────────┘
                     ▼
           Match discovery and
          provider data enrichment
                     │
                     ▼
         Tier-one filtering and
           readiness checks
                     │
                     ▼
          Persistent state and
                  cache
                     │
                     ▼
       Pillow card and caption generation
                     │
                     ▼
              Telegram publication
```

Every four minutes by default, the bot checks up to six candidates, combines available provider data, and publishes drafts or results when they are ready. Transient errors are retried where supported; cooldowns and caches limit repeated requests. Persistent match and delivery state supports restart recovery and duplicate prevention.

## Data sources

| Provider | What it provides | Authentication |
| --- | --- | --- |
| [OpenDota](https://docs.opendota.com) | Professional match discovery, match snapshots, league, team, and player data | Optional `OPENDOTA_API_KEY` |
| [Steam Web API](https://steamcommunity.com/dev) | Live league games, scoreboard, picks/bans, and series context | Optional `STEAM_API_KEY` |
| [STRATZ](https://stratz.com/api) | Supplemental match details, player statistics, picks/bans, and game constants | Optional `STRATZ_TOKEN` |
| [Telegram Bot API](https://core.telegram.org/bots/api) | Sends preview/result images and captions to the channel | Required `TELEGRAM_TOKEN` |

OpenDota is the main discovery source; Steam and STRATZ add context and detail, but do not provide a complete replacement when another source lacks data.

## Getting started

Requirements: Python 3.12, a Telegram bot token from [@BotFather](https://t.me/BotFather), and a Telegram channel where the bot has permission to post.

### Windows PowerShell

```powershell
git clone https://github.com/abdukabirov/dota2-feed.git
cd dota2-feed
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
$env:TELEGRAM_TOKEN = "your-telegram-bot-token"
$env:CHANNEL_ID = "@dotawatch"
python bot.py --validate-config
python bot.py
```

### Linux and macOS

```bash
git clone https://github.com/abdukabirov/dota2-feed.git
cd dota2-feed
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
export TELEGRAM_TOKEN="your-telegram-bot-token"
export CHANNEL_ID="@dotawatch"
python bot.py --validate-config
python bot.py
```

## Configuration

| Setting | Required | Default | Description |
| --- | --- | --- | --- |
| `TELEGRAM_TOKEN` | Yes | — | Telegram bot token. |
| `CHANNEL_ID` | No | `@dotawatch` | Channel username or numeric chat ID. |
| `STEAM_API_KEY` | No | — | Enables Steam live-match enrichment. |
| `STRATZ_TOKEN` | No | — | Enables STRATZ GraphQL enrichment. |
| `OPENDOTA_API_KEY` | No | — | Authenticates OpenDota requests. |
| `STATE_FILE` | No | `data/bot_state.json` | Persistent match and delivery state. |
| `DEFAULT_STREAM_URL` | No | `https://www.twitch.tv/dota2_paragon_ru` | Fallback stream link in captions. |
| `MIN_PREVIEW_BANS` | No | `14` | Minimum bans required for a draft preview. |

For credentials, environment variables take precedence over `telegram_token.txt`, `steam_api_key.txt`, `stratz_token.txt`, or `opendota_api_key.txt` in the project directory. The local Python app reads environment variables and these secret files directly; it does not automatically load `.env` files. Docker's `--env-file` passes variables into the container.

## Usage and CLI

| Command | Description |
| --- | --- |
| `python bot.py` / `python bot.py --once` | Start scheduled checks / run one cycle. |
| `python bot.py --validate-config` / `python bot.py --queue-status` | Validate settings / show tracked-match diagnostics. |
| `python bot.py --post-preview MATCH_ID` / `python bot.py --post-result MATCH_ID` | Post a draft preview / result for one match. |
| `python bot.py --backfill N` / `python bot.py --backfill-tier1 N` | Post `N` older matches / tier-one main-event matches. |
| `python bot.py --backfill-league LEAGUE_ID` | Backfill up to three previous matches from a league. |
| `python bot.py --backfill-league-story LEAGUE_ID` | Post available previews and results for completed league matches. |

Manual post and backfill commands publish to the configured Telegram channel.

## Docker and Railway

Build and run the Docker image with a user-created `.env` file:

```bash
docker build -t dota2-feed .
docker run --name dota2-feed --env-file .env \
  -v dota2-feed-data:/app/data \
  dota2-feed
```

The named volume keeps the default `/app/data/bot_state.json` state file when a container is replaced. `railway.toml` configures Railway to build from the Dockerfile and restart the service after failures; set credentials and persistent storage in the service configuration.

## Testing

```bash
python -m unittest discover tests
npm ci
npm run test:release-config
npm run build
```

The Python suite covers bot readiness, image generation, provider clients, and resilience. Release configuration tests check version rules, release notes, and the README version updater. `npm run build` requires Docker Engine; Node.js release tooling requires `^22.14.0` or `>=24.10.0`.

## Project structure

```text
bot.py, config.py                   Entry point and runtime settings
opendota_discovery.py               OpenDota discovery and snapshots
steam_fetcher.py, stratz_fetcher.py Provider integrations
image_generator.py, formatter.py    Card and caption generation
storage.py                          Persistent match and delivery state
src/
  bot/                              Scheduling and posting
  config/, core/                    Settings and shared HTTP utilities
  models/, services/                Match data and processing
tests/                              Python and release configuration
docs/images/                        Generated match card example
Dockerfile, railway.toml            Container and Railway setup
.github/workflows/release.yml       Release workflow
```

## Releases

Current version: `1.0.1`

semantic-release updates the version and changelog, then creates a tag and GitHub Release from qualifying commits pushed to `master`.

[Changelog](CHANGELOG.md) · [Latest GitHub release](https://github.com/abdukabirov/dota2-feed/releases/latest)

## License

Licensed under the [MIT License](LICENSE).
