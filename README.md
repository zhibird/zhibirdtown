# zhibirdtown

[**Watch the town**](https://zhibird.github.io/zhibirdtown/live.html#lang=en) · [Start a live game](docs/LIVE.md) · [Play the mailbird](https://zhibird.github.io/zhibirdtown/) · [中文](README.zh-CN.md)

Kit, the reporter, has never heard his father's voice. He asks an old skipper to sing a few bars the way his father did.

[At nine the next morning](https://zhibird.github.io/zhibirdtown/live.html#lang=en&turn=23&who=d), both turn up at the pier. Sol leans against the railing and deliberately sings the last note too high.

**After Hours** is a small town where six AI neighbors live on their own schedules. Drop a note in one person's pocket or leave the town alone. Each turn, each resident decides where to go, what to do, and whether to speak. People can miss each other, lose track of a promise, or give away the one thing somebody else needs.

[![A visitor writes to Ada. She puts a bulb in the projector and asks Kit if he wants to see the film.](docs/afterhours.gif)](https://zhibird.github.io/zhibirdtown/live.html#lang=en&cut=movie&turn=64&who=c)

[Watch the four turns at the archive](https://zhibird.github.io/zhibirdtown/live.html#lang=en&cut=movie&turn=64&who=c) · [See what happens without the second note](https://zhibird.github.io/zhibirdtown/live.html#lang=en&cut=note&turn=64&who=c&tab=compare)

### Try it in a browser

- [Who said they'd meet at nine?](https://zhibird.github.io/zhibirdtown/live.html#lang=en&turn=23&who=d&tab=mail) Choose **Find a line**, search for “nine” and select Kit and Sol to read the two notes.
- [What if Ada got a tip about a projector?](https://zhibird.github.io/zhibirdtown/live.html#lang=en&turn=19&who=c&cut=note) See what she tells Kit when he arrives at the archive.
- [Follow a spare bulb.](https://zhibird.github.io/zhibirdtown/live.html#lang=en&turn=30&who=e&cut=lamp&tab=compare) Check what Rue has in her bag at the same time in each run.
- [A screening for two.](https://zhibird.github.io/zhibirdtown/live.html#lang=en&turn=67&who=c&cut=movie) A visitor asks a second time. Ada waits for Kit to say yes.

[On the third night, Pip tries to play cards with his eyes closed.](https://zhibird.github.io/zhibirdtown/live.html#lang=en&turn=84&who=f) Choose **Next** and follow Rue to see her ruling.

The website plays saved sessions. Open [the source ZIP](https://github.com/zhibird/zhibirdtown/archive/refs/heads/main.zip) and double-click any of the four HTML files to watch or play offline.

### Run a town that talks back

From the project folder with Python 3.11+ and your own `OPENAI_API_KEY` set locally, run

~~~sh
python3 -m zhibirdtown.live --allow-api --budget 3 --open
~~~

The browser opens a game on your machine. Choose **One turn**, write a resident a note or let the town play a few turns. Each live turn usually makes six OpenAI requests. The example sets a local $3 limit for this save. [How to resume, inspect a turn and export a replay](docs/LIVE.md).

The [world](zhibirdtown/harbor.py) gives each actor a personal view. The [session](zhibirdtown/session.py) collects all six choices before anyone moves. Then the world checks who met, what changed hands and which words reached each listener. A local server holds the key.

### A game you can rewind

[![Two possible Fridays in Port Rowan. The blue bird changes destination, and the last copy of a weather log reaches the tea shop.](docs/town.gif)](https://zhibird.github.io/zhibirdtown/)

In [The Lantern Post](https://zhibird.github.io/zhibirdtown/), the paper calls Spark the more punctual ferry. Sol objects. His boat takes most of the rough crossings. You're the mailbird. Get the weather log to six neighbors and light the quay before Saturday's paper goes to press.

[Change a single Friday visit](https://zhibird.github.io/zhibirdtown/#lang=en&r=bdd&paper=C&level=2&flip=2). Two people originally mailed their copies to the same desk. Hang a light for Sol and his copy goes to the tea shop. [Nine of 2,592 switches](docs/FINDINGS.md) reached more people this way.

| Try this | What to look for |
| --- | --- |
| [Four night missions](https://zhibird.github.io/zhibirdtown/night.html#lang=en&view=missions) | A receipt at the last minute can be too late to change a vote. |
| [Build a courier](https://zhibird.github.io/zhibirdtown/#lang=en&view=coach) | Set four rules or [write one function](examples/courier.py). Try to clear 24 games. |
| [Play against AI couriers](https://zhibird.github.io/zhibirdtown/#lang=en&view=couriers&first=e&pair=3) | The courier who saw holder names won 14 of 24 starts. The counts-only player won eight. [See all 48 plays](docs/COURIERS.md). |
| [Seven-day mail lab](https://zhibird.github.io/zhibirdtown/lab.html#page=compare&lang=en) | Change the first reader across 21 [TinyTroupe](https://github.com/microsoft/TinyTroupe) timelines and follow the letters. |

### Check the records

The mailbird's 1,728 routes reuse 3,233 distinct decisions. The night market has 1,440 recorded choices. These two games can resolve branches instantly. The live town asks the model afresh on every turn. [See how the modes differ](docs/GAME.md).

~~~sh
python3 -m zhibirdtown.live_page --check
python3 -m zhibirdtown.build --check
python3 -m claimtown.gallery --check
python3 -m unittest discover -s tests
node tests/game.cjs
node tests/dialogue.cjs
node scripts/measure.cjs --check
node scripts/rescue.cjs --missions
~~~

Python's standard library covers the browser builds. The JavaScript checks use Node 18+. Two integration tests also use TinyTroupe. Read the [lab guide](docs/RUN.md) to set up a new week.

[Four ferry counts](scenarios/manifest.csv) · [Day routes](stories/routes.csv) · [Night runs](stories/controls.csv) · [Lab days](replays/outcomes.csv) · [Design credits](docs/INFLUENCES.md) · [Contribute](CONTRIBUTING.md) · [MIT](LICENSE)
