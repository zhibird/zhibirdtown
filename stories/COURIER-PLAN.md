# Can an AI courier light the quay?

Plan written after recording the residents and before requesting any player decisions.

## Design

Use the frozen day game with the four-light goal. Give Wednesday's original to each resident in turn. Each of those six starts gets four pairs of plays. In each pair two couriers face the same initial town. Both see the roster, mail contacts, current number of log holders, light count and their own visits. The **names** courier also sees the current holders by name. The **counts** courier never sees that list. Neither gets the answer key, future decisions, lookup table, route search, personal mail, or the other courier's choice.

Ask for Thursday's visit, resolve it against the recorded town, ask again for Friday, and request the final headline on Saturday. Give both couriers the four raw ledger rows for that final arithmetic question. Each action is sampled separately. Store a bilingual dispatch beside the action and validate the move, not its interpretation. Order the six residents cyclically, matching the order within each pair. Alternate which arm goes first.

This gives 6 starts × 4 rounds × 2 views = 48 plays and 144 valid player decisions, plus any format repairs. The first log visit is assigned, not chosen. The model that generated the residents also acts as the player. New model draws can vary. Keep every valid play even when two or more use the same route.

## Measures

1. Count the runs that finish with all six informed and correct, four or more lanterns, and the correct headline.
2. Report the individual components, route choices and number of distinct routes.
3. For context, enumerate all 864 possible continuations from a log-first Wednesday and count which would win with the correct headline. This is a uniform-route reference with the arithmetic supplied. It is separate from the model runs.
4. Do not treat the trials as independent human behavior or use the results as a ranking of model quality. A difference between arms in such a small repeated setting is descriptive. A null or reverse difference is worth retaining too.
