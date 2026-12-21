# Put your own agent in the mailbag

[Try the editor](https://zhibird.github.io/zhibirdtown/#lang=en&view=coach) · [中文训练场](https://zhibird.github.io/zhibirdtown/#lang=zh&view=coach) · [See the model plays](https://zhibird.github.io/zhibirdtown/#lang=en&view=couriers) · [Trial plan](../stories/COURIER-PLAN.md)

Choose a policy for a blue courier. The town plays 24 games immediately. Change when your courier switches to hanging lanterns. Open a square to read the actual mail. Share your setting as a four-character code or as a link.

### Write a player in Python

The [starter player](../examples/courier.py) uses only the standard library. Run these commands from the checkout.

~~~sh
python -m examples.courier
python -m zhibirdtown.challenge no4f
python -m zhibirdtown.challenge ni4r --csv
python -m zhibirdtown.challenge --all
~~~

The first command calls this policy for each decision. Edit the function and rerun it.

~~~python
from zhibirdtown.challenge import Challenge, Turn, equal_mix, summary

def choose(turn: Turn) -> str:
    if turn.ledger:
        return equal_mix(turn)
    if turn.seen >= 4 and turn.lights < 4:
        return turn.order[0].upper()
    held = turn.readers or tuple(i for i in turn.route if i.islower())
    return next((i for i in turn.order if i not in held), turn.order[0])

for arm in ("counts", "names"):
    games = Challenge().play(choose, arm=arm)
    print(arm, summary(games))
~~~

A game starts with a specified Wednesday delivery. The player chooses the Thursday visit, the Friday visit and the Saturday headline. Lowercase a–f delivers the log. Uppercase A–F hangs a light. On Saturday choose A for Spark, B to withhold and C for Mist. The roster and outgoing contacts are [listed here](GAME.md#reproduce-a-route).

Each call gets the current turns so far as a case-sensitive string in `turn.route`, the total reader and light counts, a rotated roster and the contact graph available via `turn.contacts(i)`. The names arm adds a tuple of verified holders. The counts arm gets None and can still infer who received a direct delivery. On Saturday the ledger gives two tuples, Spark then Mist, each containing calm on-time trips, calm total, rough on-time trips and rough total. The optional equal_mix helper performs the arithmetic with exact fractions.

The local judge passes a frozen observation to the callback. There is no sandbox for untrusted Python. Read any outside code before running it. For a fair submission, let your function use only its argument, avoid reading the future or the route table, and don't carry outcomes into the next game. Report whether you tuned your policy on these same games. This small public world is easy to memorize.

### The four settings

| Position | Choice |
| --- | --- |
| View | c shows counts, n adds names |
| Priority | o takes the first candidate, i favors people with the fewest possible senders among known holders, b favors the most contacts outside the known list |
| Threshold | 2 through 6. Once that many people have a copy, help with lighting until the quay reaches four lights |
| Order | f uses the rotated roster, r uses it in reverse. It breaks ties and selects where to hang a light |

Log deliveries skip known holders when possible. To reproduce the rotation, advance the six-person roster by the index of the first reader plus the zero-based pair number. Each first reader has four such starts. Repeated routes count each time. All rule players compute the headline from the supplied ledger, whereas the model couriers must pick it. The [cross-check](../tests/test_challenge.py) compares the browser and Python on 60 settings × 24 plays. Some settings yield identical outcomes.

The starter scores **13/24** with counts and **15/24** with names. Try [ni6f](https://zhibird.github.io/zhibirdtown/#lang=en&view=coach&rule=ni6f), change the lighting threshold to four, then reverse the order. The number of successes goes from 9 to 15 to 18 on this edition. These settings were inspected after recording the town.

### Why match starts?

Even before you choose a strategy, some starts are more forgiving. Count the continuations that meet the four-light goal with the correct headline in [routes.csv](../stories/routes.csv).

| Wednesday delivery | Mina | Kit | Ada | Sol | Rue | Pip |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Winning continuations out of 144 | 14 | 44 | 108 | 43 | 43 | 48 |

All six openers together give 300 wins among 864 equally weighted continuations. The model and rule players each face all six starts. They choose which later histories to visit. They do not sample uniformly. This is an open puzzle with repeated observations and a shared resident model. Scores do not measure general intelligence.
