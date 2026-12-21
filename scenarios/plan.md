# What we chose to measure

The development case in `ferry.json` asks for a policy choice. A cautious answer can be defensible even if it never changes, so a count of switched votes cannot tell us whether the agents understood the numbers.

For `wager.json`, keep the manifest and ask a question that can be checked without consulting an LLM. With equal weights for the two types of weather, which boat has the higher historical on-time rate? Read `manifest.csv` and run `python scenarios/check_ferry.py` for the arithmetic.

## Initial paired protocol

1. Use runs 17, 31 and 89. The first, 17, drives the default replay. Keep the others even if the pattern differs.
2. Reuse the first twelve letters exactly. On Wednesday morning give card W to the clerk alone in one branch and to all six residents in the other.
3. Keep the same daily tasks, dispatch order and model. Each person writes to one of three listed contacts. In this case a person cannot pick yesterday's recipient. A delivered copy never leaves the sender's inventory.
4. Each evening count direct or forwarded access to W, selections of Mist and selections of Mist among holders. Abstention before seeing the split is reasonable. An answer without a card is not evidence that the agent saw that card.
5. Keep the open-ended pilot separate. It has a different motion, prompts and contact rule. Do not interpret differences between cases as an effect of distribution.

## Changes during development

The three numbers were originally planned as local sampling seeds. A partial local wager rehearsal was stopped before completion. It was excluded in full. We restarted the wager from day one using GPT-6.3 Astra. Hosted calls made no claim of matching random streams. The labels identify distinct runs. The completed local policy pilot is preserved separately.

After seeing the same missing reader in all three initial runs, we tried every other first recipient. This is an exploratory extension. Each additional single-inbox path reuses the same pre-fork turns and the original all-town branch for its own replicate. Only the thirty Wednesday–Sunday decisions in that new path were requested. The archive contains 18 selectable pairs, 21 distinct seven-day paths and 666 generated turns. Never count the shared public path six times when summarizing outcomes.

These are descriptive runs of one model per scenario. We made no significance tests, inferences about human behavior, or model quality rankings. A ballot may match the correct winner even when the note rounds a number or gives a poor explanation.
