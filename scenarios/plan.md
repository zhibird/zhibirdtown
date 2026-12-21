# What we chose to measure

The development case in `ferry.json` asks for a policy choice. A cautious answer can be defensible even if it never changes, so a count of switched votes cannot tell us whether the agents understood the numbers.

For `wager.json`, keep the manifest and ask a question that can be checked without consulting an LLM. With equal weights for the two types of weather, which boat has the higher historical on-time rate? Read `manifest.csv` and run `python scenarios/check_ferry.py` for the arithmetic.

## Paired protocol

1. Use seeds 17, 31 and 89. The first, 17, drives the interactive replay. Keep the others even if the pattern differs.
2. Reuse the first twelve letters exactly. On Wednesday morning give card W to the clerk alone in one branch and to all six residents in the other.
3. Keep the same daily tasks, dispatch order, model and sampling keys. Each person writes to one of three listed contacts. In this case a person cannot pick yesterday's recipient. A delivered copy never leaves the sender's inventory.
4. Each evening count direct or forwarded access to W, selections of Mist and selections of Mist among holders. Abstention before seeing the split is reasonable. An answer without a card is not evidence that the agent saw that card.
5. Keep the open-ended pilot separate. It has a different motion, prompts and contact rule. Do not interpret differences between cases as an effect of distribution.

These are descriptive runs of one local model. No significance testing, inferred human behavior, or ranking of model quality.
