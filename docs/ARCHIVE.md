# 灯节前的五份记录 · Letters before the festival

[看中文回放](https://zhibird.github.io/zhibirdtown/archive.html#lang=zh&film=post) · [Watch in English](https://zhibird.github.io/zhibirdtown/archive.html#lang=en&film=post) · [ZIP](https://github.com/zhibird/zhibirdtown/releases/tag/festival-replays)

## 周五，只改最后一次拜访

[再送一本账本](https://zhibird.github.io/zhibirdtown/archive.html#lang=zh&part=post&route=bdd&step=3&who=d)时，船长索尔和修理工露都把副本寄给了艾达。点击「切过去看」，邮鸟这次[帮船长挂灯](https://zhibird.github.io/zhibirdtown/archive.html#lang=zh&part=post&route=bdD&step=3&who=d)。露还是寄给艾达。船长改寄给了皮普。等到周六，皮普那张空白票就投给了 Mist。

为什么选 Mist？打开「看账本」。报社把所有航次合在一起算，Spark 领先。赌约规定，两种天气各占一半。分开算，风平浪静和风急浪高时都是 Mist 更准时。

点「连看五段」可以看完 29 幕。精选会在不同局之间切换。点「看完整局」就留在当前分支，往前或往后走一步，点地图上的人读信。「挑一局」可以换开局。「原始记录」里有双语台词、进信和当时的选择。「保存当前局」导出这条分支。分享链接会记住进度。

| 从哪看 | 试试看 | 存档里有什么 |
| --- | --- | --- |
| [白天送信](https://zhibird.github.io/zhibirdtown/archive.html#lang=zh&film=post) | 找一条全镇都拿到账本的路线。共 402 条。 | 3,233 份决定。每天选一个人送表或挂灯，三天有 12 × 12 × 12 条路线。遇到相同的个人经历就沿用同一份决定。 |
| [七天实验](https://zhibird.github.io/zhibirdtown/archive.html#lang=zh&film=week&beat=6) | 周日，船长还在等哪封信？ | TinyTroupe 的三次实验各有七种开局，周一和周二共用。共 666 份选择。英文是当时的信件，中文译文经过整理。 |
| [夜市](https://zhibird.github.io/zhibirdtown/archive.html#lang=zh&film=night&beat=5) | 最后一封信送达前，艾达已经投了票。 | 48 个开局，每局十轮，没人插手。游戏根据当时的情况，从 1,440 份选择里找动作。体力为零，程序安排喝茶。 |
| [门口访谈](https://zhibird.github.io/zhibirdtown/archive.html#lang=zh&film=door) | 对照基特收到原表前后的说法。 | 266 次采访，每次三个话题，共 798 条回答。访谈发生在当天拜访之前。 |
| [AI 邮差](https://zhibird.github.io/zhibirdtown/archive.html#lang=zh&film=bird) | 看见读者名字后，邮差多挂了一盏灯。 | 24 组配对。第一站相同，模型各选两站和一条头版，共 144 个选择。只看人数赢了 8 局，能看名字赢了 14 局。 |

这些是用存档重放的早期实验。模型做选择，游戏算送达、体力、灯数和胜负。地图动画和导读为回放制作。想看连续生活的六个居民，去[十五天](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&clip=song)。

## Two letters, one mailbox

[Give Sol another copy](https://zhibird.github.io/zhibirdtown/archive.html#lang=en&part=post&route=bdd&step=3&who=d). He and Rue mail the same figures to Ada. Choose **Switch runs** to [hang a lantern instead](https://zhibird.github.io/zhibirdtown/archive.html#lang=en&part=post&route=bdD&step=3&who=d). Now Sol writes to Pip. Advance to Saturday to see Pip’s vote. **The log** shows why Mist wins when calm and rough crossings carry equal weight.

**Play all five** follows 29 scenes. The highlights cut between branches. **Full run** stays in the selected branch. Pick a resident or open **Records** to check the saved choice. **Share** keeps your place. Saving a run exports that branch. All five experiments play offline. The later [15-day game](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&clip=song) has its own player.

| Experiment | What was recorded |
| --- | --- |
| [Day mail](https://zhibird.github.io/zhibirdtown/archive.html#lang=en&film=post) | 3,233 decisions. Three visits with 12 options each give 1,728 routes. Identical personal observations share a choice. Everyone gets a copy in 402 routes. |
| [Mail lab](https://zhibird.github.io/zhibirdtown/archive.html#lang=en&film=week) | 666 choices across three TinyTroupe runs. Each week shares Monday and Tuesday before splitting seven ways. Original English letters with edited Chinese translations. |
| [Night market](https://zhibird.github.io/zhibirdtown/archive.html#lang=en&film=night&beat=5) | 48 starts, ten turns each, no visitor interventions. Each situation selects a saved decision from 1,440 possibilities. The game forces a tea break at zero energy. The vote precedes delivery. |
| [Interviews](https://zhibird.github.io/zhibirdtown/archive.html#lang=en&film=door) | 266 interviews with three answers each. Residents speak before the morning visit. |
| [AI couriers](https://zhibird.github.io/zhibirdtown/archive.html#lang=en&film=bird) | 24 paired starts with a fixed first stop. Each courier picked the next two visits and the headline. 144 decisions in all. Counts alone won 8 games. Counts with names won 14. |

The model supplied the choices. The game resolves mail, energy, lights and scores. The captions and map animations illustrate the saved turns. These results describe this cast and these specific games.

## 数据与核验 · Reproduce the replay

Both the in-page export and the command below produce the same 5,749 lines of JSON. Run from the repository root with Python and Node.js. No API key or package installation is needed for these checks.

```sh
python3 -B -m zhibirdtown.archive --check
node tests/archive.cjs
node examples/export_festival.cjs > festival.jsonl
```

每行的 `part` 和 `ref` 合起来是唯一编号。`who` 是居民或邮鸟，`record` 是存档内容，`view` 给出一个可定位的场景。前两天共享的决定只算一次。夜市表还收录了 48 局里没有遇到的情形，可在「导出全部记录」里点「查夜市选择」。

Each line has a unique pair of `part` and `ref`, plus `model`, `who`, `record` and `view`. The JSONL contains stored decisions and interviews, counting shared openings once. It omits translations as separate rows, retries and forced breaks. In `view`, later visits on a partial route are just one way to reach the same decision. Night entries use a situation key because some never occur in the 48 runs. Open **All records → Night choices** to read them.

- `a b c d e f g` = Mina, Kit, Ada, Sol, Rue, Pip, courier. Lowercase in a day route delivers a log. Uppercase hangs a lantern. Votes are A for Spark, B for undecided, C for Mist.
- `post` uses the matching index in `keys` and `actions` in [lantern.json](../stories/lantern.json). Compare [routes.csv](../stories/routes.csv).
- `week` uses replicate, branch, day and resident. See [17](../replays/17.json), [31](../replays/31.json), [89](../replays/89.json) and [outcomes.csv](../replays/outcomes.csv). The shared opening appears under the everyone branch in the player.
- `night` uses a key from [night.json](../stories/night.json). The key captures resident, headline, log, lighting goal, fatigue, priority mail and trust. Compare [controls.csv](../stories/controls.csv).
- `door` uses a key in [interviews.json](../stories/interviews.json). Each of the three topics has an English and a Chinese answer.
- `bird` uses first stop, pair, information condition and turn in [couriers.json](../stories/couriers.json). The saved observation shows what the courier could see.
