# A good first case

Want to start with a single function? Edit [the starter courier](examples/courier.py), run `python -m examples.courier` and inspect one route where the courier missed its goal. Include both visibility scores and your favorite failure in the change description. The [courier rules](docs/COURIERS.md) explain which information each agent sees.

Make the headline tempting, the evidence small, and the ground truth inspectable without a model.

1. Use fictional people and data you have permission to publish. Check consent and licensing before using real materials. The complete text of a replay travels with the HTML.
2. Copy a case into a new folder, keeping the six actor IDs and seven days. Include all counts in a small CSV, a setup paragraph, one delayed document and the strongest counterexample to your own headline.
3. Explain how to score it. A pure Python or plain arithmetic check is ideal. Keep a policy preference separate from a factual question.
4. For a model run, report the backend, budget, rejected actions and what was held fixed. A surprising null result is welcome. It is fine to propose only the ledger and case file.
5. Run the offline checks below. Attach a screenshot for a visual change and include a narrow-screen check if the controls moved.

```sh
python -m unittest discover -s tests
python -m claimtown.gallery --check
python -m zhibirdtown.build --check
node tests/game.cjs
node scripts/measure.cjs --check
```

Open an issue with the proposed decision, the evidence and one way the simulation might mislead a reader. Please do not include credentials, API request headers, private conversations, personal records, or confidential data in issues, screenshots or pull requests.

Changes to the day and night games belong in `game/`. Rebuild with `python -m zhibirdtown.build`. The seven-day lab lives in `web/`. Rebuild `lab.html` with `python -m claimtown.gallery`. Keep the replay usable from a local file, without analytics, CDNs or a live server. Contributions are under the repository's MIT license.

## Report a route

A useful report includes the three-letter route with its capitalization, the challenge level, the chosen headline, and the name of the resident or letter you inspected. For a night-shift discrepancy, include the setup and the turn. Copy a public game link or attach only the exported fictional run.

## Change a rule

State which residents can observe the change. Add a test for a resident who should notice it and a test for a resident who should remain unaffected. Keep the source case and existing edition intact when sharing an exploratory fork. A pull request can use the scripted actor in the tests. Paid inference is never a condition for contributing.
