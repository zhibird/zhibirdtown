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
