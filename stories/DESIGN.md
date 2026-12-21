# The Lantern Post

The harbor paper pooled every sailing. The festival editor wants the winner under equal weather weights before the Saturday edition. A small blue courier has three visits. Six residents have their own plans, and a dark quay needs light.

## Rules set before the full run

- On Wednesday, Thursday and Friday choose one resident and one gift. A lowercase letter a–f delivers a verified weather table and asks the recipient to share it. An uppercase letter A–F hangs one lantern there and asks the recipient to help. There is no guarantee a request will be followed. Bringing the log to someone who has it reminds them to send it. You can revisit the same house.
- Every afternoon each resident independently sends one question, mails a claim, forwards a copy of a table they hold or hangs one more lantern. Each may contact only one of their three named neighbors. Mail arrives the following morning. Copies persist. A remark about the log does not confer ownership.
- On Saturday morning all mail lands before the ballots. The editor chooses a headline. It cannot alter the residents’ votes. No character has information about the other ballots or the player's other visits unless that reaches them through the rules.
- Track who held the original, who chose the right ferry, how many lights were hung and what the player printed. Keep raw counts. The festival's difficulty target is a game design choice. It may be tuned after measuring the distribution.
- The public case uses the [same four fictional counts](../scenarios/manifest.csv) as the paired letter experiment. The contact graph, role and goal for each resident come from that case. Job options, timing, additional personality cues and player gifts change the task.

## What is an agent here?

The model receives a named role, personal goals, the pooled headline, a local history of actions and visits, today's inbox, lamp count and any evidence the actor actually holds. It chooses an action, a private ballot, mood, spoken line and a short in-character aside in both languages. The aside is dialogue written for the player. It is not a reasoning trace. The engine handles inventory and time.

There are twelve choices per shift and three shifts, giving 1,728 possible routes. Routes share prefixes and often leave a particular agent's information unchanged. The compiler groups exact matches in an actor's local view, samples one valid action for each distinct view, and reuses that action wherever the view is identical. The final ballot gets its own view after the last mail delivery. This guarantees that remote choices do not alter an actor's behavior before reaching them through a modeled channel.

The browser runs the delivery, action selection from the recorded policies, animation, scoring and comparisons on the device. No account or hosted prompt is involved in play. All actions are bounded by the recorded case. This is neither free-text inference nor a study of human behavior. A line of dialogue can be mistaken. Consult the ledger to score it. Individual paths have shared decisions, so do not treat the route count as a sample size.

The first version of this game uses a separate finite-state simulator. The seven-day letter lab uses Microsoft TinyTroupe. Both use the same residents, but only the lab requires TinyTroupe to generate new simulations.
