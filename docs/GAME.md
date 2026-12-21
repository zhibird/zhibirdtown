# Anatomy of a visit

## Reproduce a route

Use Python 3.11 or newer from the repository root. The shipped records and browser builds use the standard library. Node 18+ is optional for an independent test of the JavaScript interpreters.

~~~sh
python -m zhibirdtown show bdD
python -m zhibirdtown show bdE --zh
python -m zhibirdtown show bdD --json > /tmp/town-route.json
python -m zhibirdtown.compiler
python -m zhibirdtown.build --check
node tests/game.cjs
node scripts/measure.cjs --check
~~~

The three letters encode Wednesday, Thursday and Friday, in that order. Case matters. Saturday is the final ballot. The choice of headline is stored separately as A for Spark, B for withholding a verdict and C for Mist.

| Resident | Give the log | Hang a light | Mail contacts |
| --- | --- | --- | --- |
| Mina, mayor | a | A | Kit, Ada, Pip |
| Kit, reporter | b | B | Mina, Sol, Rue |
| Ada, clerk | c | C | Mina, Pip, Rue |
| Sol, skipper | d | D | Kit, Pip, Ada |
| Rue, engineer | e | E | Kit, Ada, Mina |
| Pip, tea shop | f | F | Mina, Ada, Sol |

For instance, [bdE](https://zhibird.github.io/zhibirdtown/#r=bdE&paper=C&level=2) delivers the log to Kit, then Sol, then helps Rue hang a light. [bdD](https://zhibird.github.io/zhibirdtown/#r=bdD&paper=C&level=2) changes the last visit alone. The URLs carry the visits, vote and difficulty. They contain no account identifier.

## What the model sees

A [private observation](../zhibirdtown/story.py) is a small JSON object. It names the actor and shift, today's visit to that actor if any, their own prior actions, current lamp count, the latest incoming mail and verified access to the weather table. The prompt adds a fixed personality, legally reachable contacts, the public headline and the scoring question. If an actor holds no table the raw weather breakdown is omitted. The model can still infer facts or hear a claim in a letter.

The [compiler](../zhibirdtown/compiler.py) traverses the tree one day at a time. At each depth it groups identical observations, requests one valid action per group and records the decision. The game must treat two indistinguishable local situations identically. This reuse is an experimental choice. A new call could sample different prose.

- There are 12 first visits, 144 two-visit histories and 1,728 full routes.
- Each route has six actors on three workdays plus six final votes. That is 41,472 actor positions if evaluated separately.
- The archive needs 18 + 102 + 678 + 2,435 = **3,233 different resident decisions**. Distinct views can still produce similar text.
- The game includes 266 additional morning interviews, each with three bilingual questions. A question reads a precomputed answer based on the local view before the delivery. It cannot silently consume a turn.
- The opening introductions, interface, animations, challenge targets and narrative summaries are authored by the project. Model-generated lines, ballots and moves remain in [the public record](../stories/lantern.json). Spoken asides are fictional dialogue written for the player.
- Lamp thresholds were chosen after inspecting the attainable delivery outcomes. The game includes both successes and failures. The target does not enter the daytime model's prompt.

The evaluator checks allowed recipients, possession, energy in the night game, next-shift delivery and ballot codes. A valid action is no guarantee of a true statement. The answer comes from [four count rows](../scenarios/manifest.csv), so readers can judge the written explanations. The observed policies come from one model family. No confidence intervals, population claims or causal conclusions about people are warranted.

## The live night shift

[Watch the quay](https://zhibird.github.io/zhibirdtown/night.html) for ten half-hour turns from 18:00 to 23:00. At normal playback speed one turn lasts about seven seconds of active, visible browser time. You can pause, step, undo or move between recorded times. Select a resident to inspect their letterbox and queue an intervention. Enter from a completed edition to carry over the holders, votes and lights. Trust, energy and inboxes reset for the new game.

The night shift is simulated on the device. It uses [1,440 recorded policies](../stories/night.json) with a compact key formed from the resident, paper headline, original in hand, light deficit, fatigue, most salient new mail and whether its sender is trusted. A cue is a category such as a request or a verified copy. A resident does not read unrestricted text at runtime. A trusted reply and a new contact can change the social network without generating a new model response.

The knowledge and energy rules are in [night-world.js](../game/night-world.js). Each tick applies a player order, gathers all six proposals, selects the actual recipients and spends energy. Only then can mail arrive. A resident who just got a copy at 23:00 may still be undecided. At zero energy the next action is a fixed tea break. Full-energy residents have four units. Sending costs one, building costs two, and tea restores capacity.

The comparison keeps the opening state and completed player orders fixed. One arm drops the enclosures from posted mail while delivering the words. The other transmits both. Direct player deliveries work in both arms. If you compare before the last turn, the unplayed turns use no intervention. The [48 control histories](../stories/controls.csv) show three headlines, eight starting distributions and two attachment policies, with no player orders. Regenerate with the following commands.

~~~sh
node scripts/measure.cjs > stories/controls.csv
node scripts/measure.cjs --check
~~~

## Play a newly generated route

This optional mode costs money or credit. The local web game never asks for a key. Use a separate project key with Responses write access, supplied privately in the OPENAI_API_KEY environment variable. Never put it in an HTML file or command argument. The example sends only this checkout's fictional ferry setup and the simulated notes. Check your own inputs before enabling upload.

~~~sh
python -m zhibirdtown new bdD --allow-upload --budget 1 --out runs/fresh.json
~~~

The command requests 24 valid decisions with at most five attempts per decision. The local budget estimate reserves the maximum response size before each call. Check [current pricing](https://developers.openai.com/api/docs/pricing) before running. No background inference, external tools or paid calls occur on a normal build. If interrupted, keep the partial folder and repeat the command with the same settings and the resume option. Comparing a new run to the shipped route measures another model draw. The printed decisions can differ.

## Rebuild after editing

~~~sh
python -m claimtown.gallery
python -m zhibirdtown.build
python -m unittest discover -s tests
node tests/game.cjs
node scripts/measure.cjs --check
~~~

The first two commands replace the published HTML and the corresponding daily CSVs with local builds. Make changes in the [game sources](../game), the [lab sources](../web) or the relevant compiler. Keep the existing records if you change presentation only. A change to the question, graph, world transition or private observation can invalidate every downstream view. Fork the scenario and regenerate separately before reporting results.
