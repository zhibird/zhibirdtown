# 第十五天，报社里又响起了那首歌

[放映室](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&clip=again) · [49 秒看前六天](https://zhibird.github.io/zhibirdtown/docs/song.mp4) · [最后一轮](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=morning&turn=506&who=b&view=day) · [English](#fifteen-days-at-the-harbor)

第一天下午四点，记者基特带着一张老照片走到码头。他没听过父亲的声音，想问船长索尔，爸爸当年在船上喊人，嗓门大吗？

[第二天九点](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&clip=song&beat=2)，索尔靠在栏杆上，学唱他父亲唱过的那一句，尾音故意拔高半拍。基特照着哼了一遍，问学得像不像。他开口时，索尔已经去了茶馆。

[第六天早上](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&clip=song&beat=8&panel=trace)，索尔又唱了一次。这回基特还在。半小时后，他给索尔写道，“好，我听着。不录，也不写进报纸。”

第九天，基特[重新问了一遍](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&clip=tape&beat=2&panel=trace)，索尔说可以录。第十天正午，他俩都去找对方。[打开日程](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=morning&turn=317&who=b&view=day)，基特在码头，船长在报社。再翻到[下午六点](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=morning&turn=329&who=d&view=day)，两人在报社碰上了。基特选择打开录音机，索尔选择唱歌。游戏记下了两人的动作和台词，短片里的乐曲是后来写的。

[第十五天上午十点半](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=morning&turn=494&who=b)，基特给修理工露放歌。半小时后，他问她觉得怎么样。等露答“挺好听的”，基特又去了档案馆。到下午四点半，两人在报社见面，基特问她，[要不要再听一遍](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=morning&turn=506&who=b)？

## 镇上另外两件事

- [谁去洗碗？](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&clip=dishes) 第一晚，露提议输的人洗碗。几小时后，她又说输的人去给皮普摆鞋。中间还有茶、糖和学猫叫。第八天，露又拿洗碗打赌。第十天晚上，你可以在茶馆里听到米娜和皮普谈这条规矩。
- [谁丢了风筝？](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=morning&turn=490&who=d&panel=props&item=kite) 第二天早上，潮水把风筝冲到码头，这是游戏放进去的。索尔捡了起来，第三天放下又捡起。第十五天早上八点半，他终于又放回码头。到最后一轮，风筝还在那里。

## 这局怎么跑的

六个人带着各自的往事开局。基特想听父亲的声音、艾达保管旧胶片、船长记得那句走调的歌，都写在[人物设定](../zhibirdtown/harbor.py)里。开局后一直没人递访客纸条。六人各看自己的信、日记和身边的人，同时决定下一步。程序先移动所有人，再检查谁收到了东西、谁听到了当面的话。纸条能送到镇子另一头。

| API 存档 | 轮数 | 决定 | 当面说话 | 没人听见 | 居民私信 | 六人同场的轮数 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 第 1–90 轮 · GPT-6.3 Astra | 90 | 540 | 300 | 20 | 142 | 2 |
| 第 91–506 轮 · GPT-6.1 Terra | 416 | 2,496 | 1,732 | 239 | 453 | 4 |
| 同一局合计 | 506 | 3,036 | 2,032 | 259 | 595 | 6 |

第一天下午四点开局，第十五天下午四点半结束。最后一个完整回合之后，下一轮没收齐六份回答，时间就停在这里。模拟中没有预定结局。表里的“当面说话”包括身边没人时说的话。“六人同场”按轮计数。

台词里有不少重复。只算第四天起的续局，含“水壶”的有 174 句，含“风筝”的有 158 句。两人说起了船班的准点率，几次约好一起核算，又说手头没有数字。镇报问题写在背景里，日常模式没有把白天送信游戏的整张数据表交给他们。

## 第三晚存个档，再过五天

第三晚结束时，港口存了档。第四天早上七点，同一批居民带着同样的信、日记、体力和随身物品出门。一局接着用 API，另一局让 Mac 上的 Qwen 接手。两局都没有访客来信。

[八点，码头](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=morning&turn=93&who=d&panel=compare)。API 那局的船长在吹口琴。Mac 这边，船长让大家别出声，说画面出来了。三个人听见他的话。码头上没有放映机，也没有胶片和灯泡。

[下午五点，茶馆](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&clip=pockets&beat=8&panel=props&item=machine)。露和皮普同时想放电影。机器在露的包里，胶片跟着艾达去了码头。第四、五天合起来，六个人试了 32 次，一场也没放成。

[第六天，档案馆](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&clip=solo&beat=6&panel=trace)。米娜终于把放映机带到了存放胶片的地方。她一天放了三次，三次都只有她一个人在场。第二场的公告传到了另外五个人手里。她在这一轮动身之前就写好了日记，“首映顺利，大家好像挺喜欢。” [看 46 秒短片](https://zhibird.github.io/zhibirdtown/docs/premiere.mp4)。

[第七天，露拿到了胶片](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=local&turn=214&who=e&panel=props&item=film)。第八天下午四点半，她在茶馆喊“灯亮片齐，开演吧！” 这回她手里有胶片，放映机却在[档案馆的米娜手里](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=local&turn=254&who=e&panel=props&item=machine)。

到了[最后一轮](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=local&turn=270&who=e&panel=props&item=machine)，露还在茶馆等放映机。米娜还在档案馆找胶片。放映机呢？夜里十一点半，米娜亲手把它搁在了广场。

下表只数第四天到第八天。每边 180 轮，1,080 个决定。API 这边，台词里有 97 句提到“饺子”，26 句提到“胶片”。Mac 这边，提到“胶片”的有 322 句。两次试跑的模型、采样方式和格式提示都不同。

| 记录 | 当面说话 | 没人听见 | 居民私信 | 公告 | 六人同场 | 尝试放映 | 成功 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| API · Terra | 738 | 110 | 181 | 0 | 4 | 0 | 0 |
| 本机 · Qwen | 295 | 97 | 580 | 88 | 0 | 68 | 3 |

## 自己核对

从[开发者演示](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh)的「对局记录」下载「对局素材 · ZIP」。解压后进入这个文件夹。下面的命令只读本地文件。

~~~sh
python3 replay_report.py turns.jsonl --word 水壶 --word 风筝
python3 replay_report.py turns.jsonl --days 4 5 --word 胶片
python3 replay_report.py turns.jsonl --days 4 8 --word 胶片 --word 饺子
~~~

`first` 和 `morning` 两行合起来才是这 506 轮。单独的 `saves/morning.json` 已经含有完整的开头。每个关键词只检查中文台词，同一句出现两遍也只算一次。更多字段见[数据说明](DEMO.md)。

## Fifteen days at the harbor

[Play the short](https://zhibird.github.io/zhibirdtown/docs/song.mp4) · [Follow the recording](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&clip=song) · [See all six schedules](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&run=morning&turn=329&who=b&view=day)

Kit has never heard his father’s voice. Sol used to work the ferry with him. On day two Sol hums the way Kit’s father did. Kit sings back to an empty pier. On [day six](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&clip=song&beat=8&panel=trace) Sol sings again and Kit stays to listen. Kit says he won’t record it or put it in the paper.

On day nine [Kit asks again](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&clip=tape&beat=2). Sol agrees to a recording. At noon on day ten they go looking for each other. Watch them trade places. At six they meet at the press, where one chooses to turn on the recorder and the other chooses to sing. On [day fifteen](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&clip=again), Rue wants to hear the song. When she tells him what she thinks, is he still in the room?

The opening biographies include Kit’s wish and Sol’s memory. No visitor sends a note during this run. Each resident submits an action, words and a diary entry before the game moves anyone. The engine checks who can hear the speaker at the destination. It tracks the recorder as an object. The short film uses original instrumental music.

In the full run, 259 of 2,032 spoken lines reached nobody. There were 595 private notes and six turns with all six people together. The 506 complete turns include 90 from GPT-6.3 Astra and 416 from GPT-6.1 Terra. The last day ends at 16:30. All six choices are required to advance the clock.

We also picked up the same save on a Mac. On [day four at eight](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&run=local&turn=93&who=d&panel=compare), Sol played the harmonica in one run. In the other he told everyone the picture was on. There was no projector at the pier.

For two days the neighbors in the local run tried 32 times to start a screening. On [day six](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&clip=solo&beat=6&panel=trace), Mina finally carried the projector to the archive. She put on three screenings there that day, all three on her own. Five people got her notice. She had already written in her diary that everyone seemed to like it. [Watch the seating chart](https://zhibird.github.io/zhibirdtown/docs/premiere.mp4).

On day seven Rue picked up the reel. On [day eight](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&run=local&turn=254&who=e&panel=props&item=machine) she had the film in the tea shop. Mina had the projector at the archive. By the [last turn](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&run=local&turn=270&who=e&panel=props&item=machine), Mina had left the projector in the square and gone back to the archive looking for the film.

Across **days four to eight** each continuation had 180 turns and 1,080 choices. Terra recorded 738 spoken lines, 181 private notes and no screening attempts. Qwen recorded 295 spoken lines, 580 private notes and 68 attempts, with 3 successful screenings. The two runs used different sampling and formatting instructions.

Download the **Replay kit** under **Recordings**. The commands above count each new turn once, then cover the first two days after the fork and the entire five-day comparison. See [how to read and reuse the data](DEMO.md#using-the-recordings).
