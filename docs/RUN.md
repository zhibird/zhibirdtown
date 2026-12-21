# Run the seven-day lab

## No API and no installation

[Open the live demo](https://zhibird.github.io/zhibirdtown/lab.html) or download the single `lab.html` file and open it locally. The page contains all 21 recorded timelines and the illustrated town. No user prompts, telemetry, cookies or requests for API credentials. All controls work with the network disabled.

Choose **First** to change the Wednesday recipient, **Run** to select a replicate, or **Everyone** to compare against the same public branch. In **Compare**, select any score and then a ballot cell. In **Play**, choose whom to tell next. A letter is delivered one morning later. The game computes reach only. **Export** in the header downloads the selected pair, not all 21 timelines.

## Verify, extract and rebuild

Python 3.11 or newer, from the repository root. No pip dependencies for these commands.

```sh
python scenarios/check_ferry.py
python -m claimtown.gallery --check
python -m claimtown.gallery --csv
python -m claimtown.gallery --extract 17 d > selected.json
python -m claimtown verify selected.json
python -m claimtown build selected.json --out selected.html
python -m unittest discover -s tests
```

`selected.html` is a single-pair viewer. To regenerate the HTML and daily CSV together run `python -m claimtown.gallery`. The checker reconstructs inventories, rebuilds all 147 daily outcomes and checks the packaged notes. It cannot judge whether a claim in a letter is true. The optional engine integration tests skip if TinyTroupe is absent.

## Generate a new week

Use an isolated environment. The live runner was tested with Python 3.12, the Microsoft checkout below and the lean dependency set. The replay and scorer work independently of those third-party packages.

```sh
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-live.txt
python -m pip install --no-deps 'tinytroupe @ git+https://github.com/microsoft/TinyTroupe.git@8449140d1fef6be67660baff49eb4f68dead0782'
```

This installs the libraries used by this runner, skipping unused upstream notebook, embedding, web-retrieval and testing extras. It is not a general-purpose TinyTroupe environment. If using Windows, activate the environment with `.venv\Scripts\Activate.ps1` in PowerShell and use Python 3.12. Only macOS has been exercised with the MLX backend.

### Option A · Local inference on Apple silicon

Obtain a compatible local directory of MLX weights. The example needs about 6 GB of disk for weights in addition to the environment. Expect several minutes on a laptop. Review the [model card](https://huggingface.co/mlx-community/Qwen3.5-9B-4bit) and use trusted model files.

```sh
python -m pip install -r requirements-mlx.txt
hf download mlx-community/Qwen3.5-9B-4bit --revision 8b2b98c00a6b4d291155e4890773ca8f769aee53 --local-dir models/qwen
python -m claimtown run scenarios/wager.json --mlx models/qwen --seed 17 --out runs/week.json
```

For this backend the seed affects local sampling. `--mlx` requires an existing local directory and disables Hugging Face network lookups for inference. No hosted key is needed.

### Option B · OpenAI Responses API

Requests incur costs. The host receives each selected role, relevant evidence, incoming mail, recent outgoing notes, and task instructions. Never send data you cannot share with the provider. Use a dedicated project key restricted to `/v1/responses` write access and keep it outside version control. See [key safety](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety) and [current prices](https://developers.openai.com/api/docs/pricing).

With `OPENAI_API_KEY` supplied by a local secret manager, run the following on the fictional example.

```sh
python -m claimtown run scenarios/wager.json --openai gpt-6.3-astra --allow-upload --budget 3 --out runs/week.json
```

`--budget` is an estimated USD guard, not a provider-side spending cap. The client reserves a conservative input estimate and the maximum requested output before dispatch. Prices, processing tiers and billing behavior can change. It requests standard processing, no tools, no redirects and `store=false`. This setting is not a promise of zero retention. The CLI makes at most 140 requests per run. It stops on HTTP errors rather than retrying payment or authorization failures. Use a fresh output name. A controlled interruption saves a partial checkpoint. Repeat the same command with `--resume` to continue with the same parameters. A process kill or crash may lose progress since the last checkpoint. A server may have charged a request that never delivered a result.

For hosted models the number passed via `--seed` is an experiment label. There is no claim of reproducible sampling by the service. Reproduce analyses with committed traces. New completions may differ.

### Branch without paying twice for the shared prefix

Use the same model, label and case as the original run. With the local model from option A, this command changes the first inbox from the clerk (c) to the skipper (d).

```sh
python -m claimtown run scenarios/wager.json --mlx models/qwen --seed 17 --first d --reference runs/week.json --out runs/skipper.json
python -m claimtown verify runs/skipper.json
python -m claimtown build runs/skipper.json --out runs/skipper.html
```

For a reference run generated by option B, replace `--mlx models/qwen` with the same hosted arguments, including the explicit budget and upload flag. The new budget applies to the new calls only. Verify the run label and model name. Do not reuse a reference if you changed other case details. Generate from a trusted checkout and keep one simulation per process because TinyTroupe has global registries.

## Inspect or create a scenario

Start from [the four-row manifest](../scenarios/manifest.csv) and [wager.json](../scenarios/wager.json). The six keys `a` through `f` correspond to fixed locations on the illustrated map. Use short card IDs with uppercase letters and digits. Issue a shared starting card on Monday, assign every other card to one release, then place one key card in the fork object only. Contacts are directed. Keep the exercise small and word the motion so all three options are meaningful.

The standard protocol permits repeated contacts. The optional English `forecast` and Chinese `question` protocols rotate the ballot order and rule out consecutive delivery to the same person when alternatives exist. Use fictional names and evidence. New data belongs in a separate case file. Save experimental outputs under the ignored `runs/` directory. Review all text, including the full JSON inside HTML, before sharing.
