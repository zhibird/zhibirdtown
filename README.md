# zhibirdtown

**A little town of six AI neighbors. Change one visit and see whose mind you change.**

[**Play The Lantern Post**](https://zhibird.github.io/zhibirdtown/)　·　[Watch the night shift](https://zhibird.github.io/zhibirdtown/night.html)　·　[Open the TinyTroupe lab](https://zhibird.github.io/zhibirdtown/lab.html)　·　[中文介绍](README.zh-CN.md)　·　[中文试玩](https://zhibird.github.io/zhibirdtown/#lang=zh)

[![An animated comparison of two routes through an original pixel-art harbor. On Friday, helping a different resident changes which letters get delivered before press time.](docs/town.gif)](https://zhibird.github.io/zhibirdtown/)

A newspaper says Spark is the more punctual ferry. The skipper says the other boat gets all the rough crossings. You're the blue mailbird. You have three days to get the weather log into the right hands, help light the quay and pick the Saturday headline.

**No account, key, server or installation.** All three modes play in English and Simplified Chinese. [Download the source ZIP](https://github.com/zhibird/zhibirdtown/archive/refs/heads/main.zip), unpack it and double-click the HTML files to play offline.

## Try a thirty-second experiment

1. [Open the eight-light ending.](https://zhibird.github.io/zhibirdtown/#lang=en&r=bdE&paper=C&level=2) The town has enough lanterns, but the tea shop is missing a copy.
2. Choose **Change one visit**. Keep Wednesday and Thursday fixed. On Friday, help **Sol** with the lights instead of **Rue**.
3. [See what moved.](https://zhibird.github.io/zhibirdtown/#lang=en&r=bdD&paper=C&level=2) Sol now sends the log to Pip while Rue takes care of Ada. The town loses one lantern and gains the last informed vote.

Open a memory and follow the envelope. Across 2,592 paired changes, replacing one delivery of the log with a light actually reached **more** readers in [nine cases](docs/FINDINGS.md). The data and a short script are included. In this edition, holders always chose the correct ferry and other residents abstained. The interesting variation is in who gets a copy.

| Mode | Your role | What happens |
| --- | --- | --- |
| [The Lantern Post](https://zhibird.github.io/zhibirdtown/) | A courier with three visits | Interview residents, share the log or hang a light, choose the headline and rewind one decision. **1,728 routes.** |
| [Night shift](https://zhibird.github.io/zhibirdtown/night.html) | A visitor to a working harbor | Six NPCs move, rest, build, ask and forward mail. Spend up to three interventions, or just watch. Replay the same night with every attachment removed. |
| [Seven-day lab](https://zhibird.github.io/zhibirdtown/lab.html#page=compare&lang=en) | An observer | Compare a private release against a public one across **21 TinyTroupe timelines**. Inspect the source of any claim or solve the mail-routing puzzle. |

Click a resident or use **WASD / arrows** to fly and **E** to talk. A conversation is free. A visit advances the day. At night, **Space** plays or pauses, **← / →** step, and **1–6** inspect residents. Sound effects in the day game are off by default.

## Can a ten-line courier beat the model?

[Set four rules in your browser](https://zhibird.github.io/zhibirdtown/#lang=en&view=coach) or change [one Python function](examples/courier.py). Play 24 matched starts in a fraction of a second, open the letter that spoiled a run, and share a link to your strategy. Start with `python -m examples.courier`. [Rules and observations](docs/COURIERS.md) · [Watch the AI couriers](https://zhibird.github.io/zhibirdtown/#lang=en&view=couriers)

When the AI player saw only the number of log holders it cleared **8/24** games. With their names it cleared **14/24**. Both players hung nine lamps. [In this pair](https://zhibird.github.io/zhibirdtown/#lang=en&view=couriers&first=e&pair=3), asking a tea shop owner to help got the last light up. Small samples, shared decisions and one fictional town limit what these scores mean.

Prefer a moving target? [Four night missions](https://zhibird.github.io/zhibirdtown/night.html#lang=en&view=missions) need 0, 1, 2 and 3 interventions. One night, two residents get their evidence just before the final round and then have to rest. [Inspect the missed votes](docs/FINDINGS.md#what-happens-on-a-live-night).

## How six actors fit into a static site

For the day game we enumerated what each resident could see before acting. If two worlds looked identical to that resident, we reused their decision. That turns 41,472 actor positions across all routes into **3,233 distinct local decisions**, plus 266 three-question interviews. A neighbor cannot react to a distant choice until it reaches their local view.

For the night game we recorded a smaller vocabulary of **1,440 situations**. Each tick the browser selects the appropriate policy, chooses concrete contacts, moves residents, accounts for energy and resolves deliveries. The player can stop time, change an order and branch from an earlier state. A resident's words alone cannot create an item.

The main story and night policies use recorded GPT-6.3 Astra outputs. Opening lines, artwork, rules and outcomes are part of the game. Questions use a finite menu. The browser never calls a model. The paired seven-day lab has its own engine built with [Microsoft TinyTroupe](https://github.com/microsoft/TinyTroupe). The results describe this particular fictional world and its shared model decisions. They cannot establish how real people behave.

[Design and limitations](stories/DESIGN.md) · [How it works](docs/GAME.md) · [Lab findings](docs/LAB.md) · [Projects we learned from](docs/INFLUENCES.md)

## Check the records

From a checkout, use Python 3.11+ and optionally Node 18+. No third-party packages are needed for the browser builds or record checks. The two live TinyTroupe integration tests skip if the engine is absent.

~~~sh
python -m zhibirdtown show bdD
python -m zhibirdtown.build --check
python -m claimtown.gallery --check
python -m unittest discover -s tests
node tests/game.cjs
node scripts/measure.cjs --check
node scripts/rescue.cjs --missions
python -m zhibirdtown.couriers
~~~

| Data | What to inspect |
| --- | --- |
| [Four original count rows](scenarios/manifest.csv) | Recompute the ferry result by hand. |
| [All day routes](stories/routes.csv) | One row per three-visit history, final ballots and light goals. |
| [48 AI courier games](stories/couriers.json) | Player observations, headlines, choices, short bilingual lines and outcomes. |
| [Night controls](stories/controls.csv) | Paired runs with and without mailed copies, no player intervention. |
| [Lab outcomes](replays/outcomes.csv) | All 147 day records, counting each shared public branch once. |

For a fresh model run, see [the explicit opt-in runner](docs/GAME.md#play-a-newly-generated-route). For a new TinyTroupe week, see [the lab guide](docs/RUN.md). Hosted generation may cost money. The public demos work entirely from local records.

## Bring a checkable mystery

Can you design a tiny puzzle where the obvious answer changes once one more page arrives? Propose a fictional case, a few numbers someone can verify, and a reason two neighbors might disagree. New art, accessibility improvements and reproducible failures are welcome too.

[Contributing](CONTRIBUTING.md) · [MIT](LICENSE)
