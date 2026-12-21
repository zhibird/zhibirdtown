# ClaimTown

**One piece of evidence. Two timelines. Six people with very different inboxes.**

![Six original pixel-art residents in Port Rowan, from the clock tower to the ferry dock](docs/harbor.png)

On Wednesday the harbor clerk gets a logbook. What changes if everyone gets the same copy at once? Inspect each letter, open the source it carries, and try to beat the agents at delivering it before Sunday's vote.

[Download the standalone replay](https://github.com/zhibird/ClaimTown/raw/refs/heads/main/index.html) · [Read the method](docs/METHOD.md) · [Explore the design lineage](docs/INFLUENCES.md)

## Play locally

Download `index.html` and open it in a modern browser. The map, illustrations, mail, timeline and route puzzle work offline. No account, API key, server or build step is required.

- **Town** opens the recorded vote. Pick a resident to inspect today's outgoing letter and morning deliveries.
- **Compare** shows the same resident, on the same day, with the logbook released to one inbox or to all.
- **Evidence** follows a card back to the source and through every handoff.
- **Play** lets you re-route the mail on the same contact graph. A local solver checks the fastest possible delivery. The game never fabricates new votes.

## Check the result

The open-ended pilot asks a policy question about retiring a ferry. The key document reached two residents by Sunday in one timeline, and all six in the other. **All six voted to run a trial in both.** Receiving evidence and changing a decision are different things.

With Python 3.11+ you can inspect the fictional ledger and verify the saved mailboxes without installing a single dependency.

```sh
python scenarios/check_ferry.py
python -m claimtown verify scenarios/pilot.json --case scenarios/ferry.json
python -m unittest discover -s tests
python -m claimtown build scenarios/pilot.json --out replay.html
```

The live engine uses [Microsoft TinyTroupe](https://github.com/microsoft/TinyTroupe) with a bounded letter policy, a custom post office, episodic memory and optional [MLX LM](https://github.com/ml-explore/mlx-lm) inference. The included trace was generated locally. Each resident is fictional, all use the same model, and the text sometimes contains mistakes. Check the immutable ledger before trusting a statement.

[Method and limits](docs/METHOD.md) · [Scoring plan](scenarios/plan.md) · [MIT license](LICENSE)
