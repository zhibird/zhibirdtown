# What changes when the bird carries a light?

We can replay all 1,728 three-day histories because the residents have a small set of possible observations and the player's choices are finite. This page describes the recorded edition. Another set of model outputs could change every count.

Every resident with the verified log voted for Mist in these day-game records. Without a log the actor withheld judgment. We observed no Spark ballot. This limits the game as a test of persuasion. The useful variation here is in who gets the evidence, how it moves, and what work residents give up to send it.

## The third copy nobody needed

Compare [bdd](https://zhibird.github.io/zhibirdtown/#lang=en&r=bdd&paper=C&level=2) with [bdD](https://zhibird.github.io/zhibirdtown/#lang=en&r=bdD&paper=C&level=2). The same courier visits Kit, Sol and Sol again, in that order.

On Friday morning Mina, Kit, Sol and Rue hold the weather log. Ada and Pip need it.

| Friday action | Sol mails a copy to | Rue mails a copy to | Final readers | Lanterns |
| --- | --- | --- | ---: | ---: |
| Show Sol the log again | Ada | Ada | 5 | 6 |
| Hang a light for Sol | Pip | Ada | 6 | 7 |

Two original copies can meet in one mailbox. In the second history Sol chooses a different addressee. Pip reads the log and switches from undecided to Mist. The **Change one visit** panel identifies the altered handoff. The log shows what changed. It cannot tell us whether an actual sailor would respond the same way.

## How often does that happen?

For each day, take all 864 routes that deliver the log on that day. Replace just that action with a light for the same resident. Keep the other two visits fixed. The residents remain free to act on the new situation.

| Day changed | More readers | Same readers | Fewer readers |
| --- | ---: | ---: | ---: |
| Wednesday | 1 | 32 | 831 |
| Thursday | 2 | 296 | 566 |
| Friday | 6 | 461 | 397 |
| All switch pairs | **9** | **789** | **1,794** |

In eight of those nine exceptions the recipient already had the log. That makes a repeated visit a request to forward, not a transfer to a new reader. One exception occurs on the very first day. Compare [bbe](https://zhibird.github.io/zhibirdtown/#r=bbe&paper=C) with [Bbe](https://zhibird.github.io/zhibirdtown/#r=Bbe&paper=C).

There are also 48 switches in which bringing a light ends up producing **fewer** lights across the harbor. That includes 40 Wednesday changes and 8 Thursday changes. The courier contributes one immediately. The agents’ subsequent jobs determine the rest.

## The tradeoff

Working from [the route table](../stories/routes.csv), count the number of courier visits that carried a log. Repeated visits count. The challenge columns assume the editor picks the correct headline, require all six informed and correct, and use the indicated minimum lamp count.

| Log visits | Possible routes | Six readers | 4 lights | 6 lights | 7 lights |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 216 | 0 | 0 | 0 | 0 |
| 1 | 648 | 60 | 60 | 17 | 2 |
| 2 | 648 | 206 | 182 | 51 | 5 |
| 3 | 216 | 136 | 58 | 3 | 0 |

Try **python scripts/analyze.py** to reproduce the tables and print all nine exceptions. These are exact counts over reused decisions, not independent trials or estimates for human observers.

The [seven-day lab](LAB.md) asks a different question. A resident who does well in one simulation need not do well in another. The duration, tasks, contact constraints, incoming messages and objectives all change.

## What happens on a live night?

The [night shift](https://zhibird.github.io/zhibirdtown/night.html#view=missions) runs ten rounds of simultaneous actions and delayed mail. One resident starts with the log. In one arm the post office delivers the enclosure. In its paired run it drops the enclosure and preserves a message cue. The players do nothing in either arm. The residents are free to react after that. The rows below cover the same six starting residents for each newspaper.

| Headline | Full reach with copies | Full goal with copies | Correct votes with copies | Correct votes without copies |
| --- | ---: | ---: | ---: | ---: |
| Spark | 2/6 | 2/6 | 28/36 | 6/36 |
| No verdict | 0/6 | 0/6 | 23/36 | 6/36 |
| Mist | 6/6 | 3/6 | 29/36 | 6/36 |
| All | 8/18 | 5/18 | 80/108 | 18/108 |

Without attachments nobody else can obtain a verified copy by construction. What remained open was how many people would vote correctly on verbal claims, how quickly residents would forward, and what else they would do. There were 140 lanterns across the 18 games allowing enclosures and 139 across the other 18. Multiple copies to the same person are common. With delivery enabled there were 331 delivered enclosures and only 72 new readers in total.

[Play the late night](https://zhibird.github.io/zhibirdtown/night.html#lang=en&mission=1&view=compare). With no intervention, Sol and Pip receive the log at 22:30. Both are out of energy in the last round, so they keep their earlier ballot and rest. Ada receives hers at 23:00 after voting has closed. All six finish with proof. Three are still undecided. Can you change that with one visit?

See the [48 night histories](../stories/controls.csv), including six all-informed and six empty controls. The [minimum-intervention search](../scripts/rescue.cjs) tries increasing budgets, skips redundant gifts and stops at a feasible plan. Each light affects only the shared light count so the search needs a single representative lamp action. Run **node scripts/rescue.cjs --missions** for the answers.

The [AI courier matches](COURIERS.md#what-the-model-couriers-did) put the same model in a different seat, playing against the daytime residents.
