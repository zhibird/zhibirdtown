# Design lineage

| Project | Idea we learned from | How it appears here |
| --- | --- | --- |
| [Microsoft TinyTroupe](https://github.com/microsoft/TinyTroupe) | Named people, stimuli, episodic memory and worlds | The live engine instantiates TinyPerson and TinyWorld. Bounded letter actions replace the default action policy. |
| [Generative Agents](https://github.com/joonspk-research/generative_agents) | Inspecting, replaying and forking a simulation | Each run includes two timelines with an identical prefix. Anonymous aggregate plots can be traced to an individual letter. |
| [AI Town](https://github.com/a16z-infra/ai-town) | Making the inhabitants of a shared world directly inspectable | Each pixel-art building is a clickable inbox. The viewer, art and map here are original. |
| [Concordia](https://github.com/google-deepmind/concordia) | Separating the game master from the players | An independent post office controls visibility, delivery and legal actions. No resident can grant themselves evidence. |
| [Virtual Lab](https://zenodo.org/records/15320492) | Complementary roles and focused discussion agendas | Each resident has a job and a changing daily question. The case keeps model statements separate from explicit evidence. |
| [MLX LM](https://github.com/ml-explore/mlx-lm) | Local inference on Apple silicon | An optional backend allows the simulation to run with weights already on disk. |

The inspiration projects are linked for context. The live runtime depends on TinyTroupe, distributed by Microsoft under the MIT license. The optional MLX model is [Qwen3.5-9B-4bit](https://huggingface.co/mlx-community/Qwen3.5-9B-4bit). The generated replays include outputs, no weights. Code, characters, names, artwork and the fictional ferry ledger in this project were created for this demonstration. The map uses no sprite sheets or external image services.
