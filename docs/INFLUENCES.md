# What we borrowed and what we built

The map, courier, residents, dialogue rules, story, event log and game code were made for this project. These are the designs we studied while building it.

| Project | What to look at | The corresponding choice in zhibirdtown |
| --- | --- | --- |
| [Microsoft TinyTroupe](https://github.com/microsoft/TinyTroupe) | Named people, an environment, stimuli and episodic memory | The seven-day lab uses actual TinyPerson and TinyWorld instances with a [custom letter action](../claimtown/world.py). |
| [Generative Agents](https://github.com/joonspk-research/generative_agents) | A [daily plan](https://github.com/joonspk-research/generative_agents/blob/main/reverie/backend_server/persona/cognitive_modules/plan.py) and [memory retrieval](https://github.com/joonspk-research/generative_agents/blob/main/reverie/backend_server/persona/cognitive_modules/retrieve.py) | In [After Hours](LIVE.md), a resident can look up an old appointment in a letter before setting out. Each person sees their own mail and recent actions. At night a small priority rule chooses a salient letter. There are no embedding calls in the browser. |
| [AI Town](https://github.com/a16z-infra/ai-town) | The separate [simulation clock](https://github.com/a16z-infra/ai-town/blob/main/convex/aiTown/game.ts) and [player pathfinding](https://github.com/a16z-infra/ai-town/blob/main/convex/aiTown/player.ts) | The [harbor renderer](../game/scene.js) finds paths along the street graph. A last frame or a slow device cannot change which mail arrives. |
| [Concordia](https://github.com/google-deepmind/concordia) | A game master that resolves proposed actions | The [night post office](../game/night-world.js) decides travel, mail contents and energy for a whole round before it delivers anything. |
| [Smallworld Agents](https://github.com/sumnoon/smallworld-agents) | Visible errands with completion conditions | A character saying “I sent it” cannot add a copy to someone's bag. The log shows who actually received it. |
| [Village of Shadows](https://github.com/mk-tdev/village-of-shadows) | Giving the human a seat inside the game with asymmetric information | The courier can intervene at a particular door. The next character sees only their own history. |
| [Voyager](https://github.com/MineDojo/Voyager) | [Checking whether an attempted action accomplished its goal](https://github.com/MineDojo/Voyager/blob/main/voyager/agents/critic.py) | The game scores the ledger with arithmetic and checks world effects against an independent Python replay. |
| [Virtual Lab](https://zenodo.org/records/15320492) | Complementary roles and distinct discussion agendas | Residents have different jobs, biases and reasons to ask about a common case. |
| [MLX LM](https://github.com/ml-explore/mlx-lm) | Local inference on Apple silicon | The lab can use local weights. The [pilot](../scenarios/pilot.json) used [Qwen3.5-9B-4bit](https://huggingface.co/mlx-community/Qwen3.5-9B-4bit). |

The optional lab runner depends on Microsoft TinyTroupe under its [upstream license](https://github.com/microsoft/TinyTroupe/blob/main/LICENSE). It is installed separately. The four standalone pages use our own code and bundled records. No upstream maps, character sprites, models, fonts, databases or copied art assets are included.

The main story and night shift use the same six fictional residents and measurements as the lab. They run their own small engines.
