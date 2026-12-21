# From an envelope to a vote

## The question

What changes if exactly the same piece of information enters a small social network through one inbox instead of every inbox?

A week has seven mornings and six named residents. Their contact graph is directed. Every morning the post office delivers yesterday’s mail, then issues that day’s scheduled cards. Each resident independently selects one contact, a card they actually hold, one utterance, a ballot position and a follow-up. The sender retains the original. Only the selected contact sees the note the following morning. There is no shared chat buffer. Sunday’s outgoing mail cannot affect Sunday's ballot.

The visual town illustrates this network. The six buildings are mailboxes. Paths show the selected transfer. Pixel movement is decorative. Physical distance is not an input to the agent policy.

## What runs

- The application starts a fresh [TinyWorld](https://github.com/microsoft/TinyTroupe/blob/8449140d1fef6be67660baff49eb4f68dead0782/tinytroupe/environment/tiny_world.py) for each branch. Each resident is a [TinyPerson](https://github.com/microsoft/TinyTroupe/blob/8449140d1fef6be67660baff49eb4f68dead0782/tinytroupe/agent/tiny_person.py).
- A custom action generator builds a short task-specific view from the role, the daily question, cards held, fresh mail and the last two outgoing letters in episodic memory. It supplies TALK and DONE actions and a state update. The default general-purpose TinyTroupe action prompt, web tools, embedding retrieval and memory consolidation are disabled.
- The world buffers TALK actions until the next morning. It delivers the card ID and the note through TinyTroupe’s talk and listen methods. The recipient can then see the immutable card even if the note distorted it. Ballots and priorities are private to the voter. The interface shows them to the observer.
- Before the fork, the second world replays the first world’s validated decisions into its own agents. The two resulting prefixes must compare equal. The fork itself changes just the scheduled distribution of one card. No speaker is told which branch they occupy.
- On MLX, each sampling key is derived from the run seed, day, actor and repair attempt. The branch is omitted. The model uses a temperature of 0.53, top-p of 0.90 and top-k of 32. The local provider disables thinking mode. Different library versions and hardware can still change generated text. The OpenAI provider does not guarantee seeded sampling.
- The wager additionally rotates the displayed choices, omits the previous ballot letter from the prompt, and excludes yesterday’s addressee. Both timelines use those same rules. The open-ended pilot allows repeat contacts.

## What verification means

The Python verifier starts with empty private inventories. It reconstructs every inbox, direct release and retained card. It rejects an unheld citation, an out-of-graph addressee, a malformed ballot, a changed pre-fork decision and a same-day relay. The case hash identifies the configuration. The run hash identifies a particular JSON document. Neither signature authenticates an author or proves that a model produced a given sentence.

The generator checks JSON shape, repeated messages, available cards, permitted contacts and some numeral errors. Up to three repair calls are permitted after a bad response. If the only valid note is a verbatim repeat, the system keeps the real note and flags the earlier day. Other structural failures stop the run. A note may still invent a reason, reverse a comparison, or relay a rumor in words. Check the source card. The notes in the viewer are editorial annotations. The agent outputs remain untouched in the replay.

## Descriptive measures

- **Reach** is the number of distinct people who have the key card at decision time. A claim heard second-hand without a copy does not count.
- **Vote difference** counts positions that differ for the same resident on the same day across the two branches.
- **Recorded answers** can be checked against a predeclared ledger calculation. The three-way policy question has no such unique correct answer.
- **Play mode** solves a different problem. A breadth-first search visits sets of informed residents. In one night each informed sender can address one of their contacts or hold. It finds the earliest possible coverage, ignoring political preferences. It never generates a replacement vote. The no-repeat-contact rule does not change the optimum, because a repeat copy cannot add a new holder.

## Scope

Six prompts running on one model are not independent human subjects. The examples describe software behavior at a small number of seeds. They should not be used to measure people, forecast a real election, or advise a consequential decision. New scenarios should use fictional people and data cleared for the intended provider. No location tracking, general shell tools, background jobs or telemetry are part of the viewer.


## Public run receipt

The four manifest rows are fictional. The interactive gallery uses GPT-6.3 Astra at low reasoning effort on the Responses API. It contains 666 distinct generated turns, requiring 689 responses including format repairs. The separate translation pass operates only on the completed English notes, never on the ballot or the agents' inputs. Output is displayed in English or Simplified Chinese. The saved JSON always contains the original English.

The public gallery packs one shared branch and six five-day suffixes per replicate. The source blocks live in `replays/17.json`, `31.json` and `89.json`. Each extra suffix names its reference digest and records the number of reused turns. Its token and call counts cover only its own new requests. The hosted run used concurrent requests within a day. The post office commits in stable resident order, and no letter can enter another inbox until the next simulated day. The standard command-line provider runs serially.

The original open-ended pilot is separate. It uses Qwen3.5-9B-4bit through MLX and asks whether to retire a boat. It has known examples of unsupported explanations. The pilot is preserved as an example of a policy question with no uniquely scorable answer. It is not included in the main gallery or the 666-turn total. See the [experiment plan](../scenarios/plan.md) for the change of backend and the exploratory extension.
