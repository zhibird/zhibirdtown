# 谁听见了那句歌？

[看开发者演示](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&clip=song) · [49 秒竖屏](https://zhibird.github.io/zhibirdtown/docs/song.mp4) · [87 秒横屏](https://zhibird.github.io/zhibirdtown/docs/harbor.mp4) · [English](#using-the-recordings)

点开[码头，第二天早上九点半](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=first&turn=24&who=b)。这一轮开始前，船长索尔还在基特身边。基特学着哼了父亲唱过的那一句，想让索尔听听像不像。这时索尔已经走了。

在「这一轮」里，点索尔九点发来的消息，可以回到他哼歌的时候。点「同一刻」，可以换到别的存档，时间和人物都会保留。

[从第一天看到第十五天](FIFTEEN-DAYS.md)。这份记录有 506 轮。点[最后那一幕](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=morning&turn=506&who=b&view=day)能看到六个人最后一次各自选了什么。

## 最早的四份 API 实录

| 存档 | 新跑的轮次 | 人做了什么 |
| --- | --- | --- |
| [first](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=first&turn=1&who=b) | 1–90 | 写好人物背景，摆好道具。镇上开门以后，没人递纸条。 |
| [note](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&clip=bulb&beat=1) | 19–90 | 沿用 first 的前 18 轮。第二天早上，访客告诉艾达去哪里找机器和灯泡。 |
| [lamp](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=lamp&turn=30&who=e&panel=compare) | 30–90 | 沿用 note 的前 29 轮。程序加了装灯泡的动作，机器借出去时能连灯泡一块儿带走。 |
| [movie](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&clip=matinee&beat=1) | 64–71 | 从 note 的第 63 轮继续。访客看到档案馆里只有艾达和基特，第二次写信问能否放映。 |

每轮六个人分别向 GPT-6.3 Astra 请求一次决定。共 90 + 72 + 61 + 8 = 231 轮，1,386 次决定。开局人物各有所求。基特想听父亲的声音，艾达手里有一卷胶片。两个人会不会见面、会说什么，由当时的回答决定。

公开演示只收录了两张示例纸条。模型看过的提示、记忆规则和可选动作在开发中有调整，每次重跑也会得到新回答。看两次试跑的区别时，把这些变化一并算进去。

## 第四天早上，谁还在码头？

第三晚结束时，保留「没人插话」的全部 90 轮。我们从这里接着跑了两遍。两边都带着原来的日记、信、道具和体力，六个人各自决定下一步。没有人给他们写信或临时派活。

[API 续局 morning](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&clip=echo) 用的是 GPT-6.1 Terra。十点，基特在码头问索尔，他父亲的名字怎么写。十点半，基特回了档案馆，索尔还在码头。一个问艾达能不能按年份找。另一个说记得基特父亲唱歌总跑调。两句话都没人听到。半小时后，两人跟其他四个人一起出现在了茶馆。

[那晚的末班船](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&clip=boarding)快开了，基特问索尔能不能学一声他爸爸喊人上船。索尔答应了。点第 4 句，能看到基特听到了。后来他去检查录音机的电池。第 155 轮，船长哼的时候基特又回了报社。直到[第六天八点](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&clip=song&beat=8&panel=trace)，船长写下「轻声唱起记得的歌」，基特还在。游戏记下了动作、话和听众。短片里的曲子是后来写的。

[同一刻](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=morning&turn=93&who=d&panel=compare)把 API 和本机两次续局摆在一起。八点，索尔在一边吹口琴，另一边说电影开始了。两次运行的模型、采样和格式要求都有差别。

## 翻一天的行程

[第四天十一点](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=morning&turn=99&who=d&view=day)，茶馆那列六个格子同色。六个人都在。第十天正午的[码头和报社](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=morning&turn=317&who=b&view=day)，基特和船长正好走岔。把时间调到[同一天下午六点](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=morning&turn=329&who=d&view=day)，两人都在报社，基特手里有录音机。点「这一轮」能看到两人准备录歌。是否有录好的声音，游戏里没有单独验证。

一行是一个人，一列是一轮。按钮上的数字是这天的次数。「六人同场」按轮数统计，连续待在一起三轮就算三轮。「动过道具」只记成功的交接、捡起、放下和安装。「没人听见」统计说出口时周围没人的话。「寄了几张纸条」只算居民之间的私信。点带箭头的数字能跳到对应时刻。

[露的那副牌](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=morning&turn=335&who=e&panel=props&item=cards)也有自己的行程。第五天夜里米娜把牌借给露，到第十天晚上露把牌放到了茶馆。想知道输的人要做什么，看看[几天里换过的规矩](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&clip=dishes)。

## 在 Mac 上接着跑

[local](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=local&turn=91&who=b) 从 first 的第三晚继续，带上六个人的信、日记、体力和物品。第四天早上七点起，六个角色用 Mac 上的 Qwen3.5-9B-4bit 做决定。没给居民写信，也没加临时任务。[在你的 Mac 上从同一刻接着玩](LIVE.md#在-mac-上接着玩)。

[八点那一轮](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=local&turn=93&who=d)尤其值得看。船长说灯亮了，有三个人听到。点「看原始记录」，能看到放映动作失败，少了胶片、放映机和灯泡。再看[档案馆那一场](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=movie&turn=67&who=c)。那里能查到放映地点和两个在场的人。

[下午五点的茶馆](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&clip=pockets&beat=8&panel=props&item=machine)里，皮普和露都按了放映键。点「道具」，再点地图上两个人的名字。机器在露手里，灯泡已经装好，胶片还跟着艾达在码头。点上午十点半那条记录，能回去看是谁装的灯泡。还可以选「饭盒」，看看是谁拿着它。

台词和动作描述保留每次选中的回答。游戏另行核对移动、体力、物品、听众和放映。饭菜、歌声等细节写在角色描述里。短片的中文导读、访客纸条的英译、配乐和镜头选择来自制作过程。曲子是为短片写的。

## 纸条到了，饭盒呢？

[第 106 轮](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&clip=lunch&beat=6&panel=trace)，皮普在修理铺写给露，“饭盒给你，去把水壶修好吧。” 露在茶馆，没拿到饭盒。点右侧「听见以后」，看露下一轮的回信。再选[饭盒](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=local&turn=107&who=e&panel=props&item=box)，查这几轮有没有交接成功。

六个人在动身前一起交回答，每份里都有一句日记。他们写下这些话时，还不知道这一轮会遇到谁。皮普两次在日记里写东西送出去了，两次都没碰到露。

## 猜下一句

[皮普打牌打困了](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&guess=1)。闭眼想想算不算弃牌？你会看到露说过的两句话。猜哪句出现在下一轮，点「看这一轮」回现场，点「查另一句」找另一句的出处。

第一组六题，每份存档各出一题。点「换六题」，题目就从十五天的 API 实录里挑。每位居民轮一次。前一句只有这个人收到了，后一句也只有最先开口的那个人收到。他们可能在同一个地方说话，也可能隔着半个镇子写信。两句挨着出现，有时聊的却是两件事。

得分页的链接让朋友从第一题开始猜。想在聚会上出题，用 Node.js 18 或更新版本在源码目录执行下面两行。两条命令填同一个题号，第一份给玩家看，第二份留给主持人。第 1 组是精选，2 到 9999 是按编号从同一局里抽出的组合，会有重复台词。

~~~sh
node examples/next_line.cjs 1 > questions.jsonl
node examples/next_line.cjs 1 --answers > answers.jsonl
~~~

## 米娜放了三场电影

第六天早上八点，API 那局的米娜在码头听船长唱歌。[同一时刻](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=local&turn=165&who=a&panel=compare)，Mac 那局的米娜在茶馆拿到了放映机。第四天傍晚，艾达把胶片留在档案馆。米娜带着机器到了那里，下午一点半，她终于放成了。

半小时后，[米娜在日记里写](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&clip=solo&beat=6&panel=trace)，“首映顺利，大家好像挺喜欢。” 五位邻居都收到了她的公告。点「这一轮」，往下看「在场的其他人」。收到了公告的人，一个都没在档案馆。

晚上九点半，米娜和艾达在一起。[十点再放映](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&clip=solo&beat=9&panel=trace)，米娜开口请大家一起看。艾达已经去了码头。

[46 秒短片《米娜的放映日记》](https://zhibird.github.io/zhibirdtown/docs/premiere.mp4)把这三场和旧局的[两人放映会](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=movie&turn=67&who=c)剪在一起。每排座位上的人对应当轮到场名单，算上了按下放映键的人。日记写在移动之前。片中的座位、渡船画面和音乐是为回放画的、写的。

## 不写代码，自己剪一段

打开[两句原话](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&mix=first.23d.24b&beat=1)，点「剪一段」。可以按人、动作、时间、地点搜，也可以用 `#24` 找整轮。点「用这段」载入当前选集。每段选 2 到 20 句。同一轮先点谁就先播谁。

点「分享」得到一个链接，换台电脑也能看。点「中文字幕」保存 SRT。切到英文再剪，可以拿到英文字幕。时间轴对应这段回放的原速播放。点「片单」下载 JSON，能放进仓库的放映单。离开页面之前，记得把想保留的片段存下来。

点「视频」可以在本机导出 720 × 1280 的无声双语短片。浏览器支持哪种格式，预览里就显示哪种。导出时保持页面可见。想在电脑上批量剪，或浏览器不支持录制，可以用[下面的命令](#render-a-portrait-video)生成 MP4。

## 自己查一轮

选择「对局记录」再点「对局素材 · ZIP」。解压后，进该文件夹运行 `python3 replay_report.py turns.jsonl`。在源码目录运行 `node examples/export_replays.cjs` 可以生成同样的压缩包。看单独一局的完整经过用 `saves/`，数一共生成过多少轮用 `turns.jsonl`。每份存档都从第一轮开始，所以 `days.csv` 里有重叠的天数。

下载[源码](https://github.com/zhibird/zhibirdtown/archive/refs/heads/main.zip)解压。双击 `demo.html` 可以断网看。用 Python 3.11 或更新版本，在项目目录试下面几行。都不需要密钥。

~~~sh
python3 -m zhibirdtown.demo --list
python3 -m zhibirdtown.demo --turn first 24 b
python3 -m zhibirdtown.demo --turn local 93 d
python3 -m zhibirdtown.demo --jsonl > town.jsonl
python3 examples/replay_report.py town.jsonl
~~~

- **看一局**。网页「对局记录」里的 JSON 按钮会下载整局，含共用的开头。命令行也可以运行 `python3 -m zhibirdtown.demo --save movie > movie.json`。
- **做统计**。网页「全部对局」和命令中的 `--jsonl` 都是一行一轮。只保留每局新增的部分。用 `run` 和 `turn` 两列一起定位。
- **选镜头**。在[放映单](../game/playlist.json)里给 `beats` 填上轮次和人物代号。两个人同时答话就写两次相同轮次。运行 `python3 -m zhibirdtown.demo`，再打开生成的 `demo.html`。
- **接着玩**。用 [Live Mode](LIVE.md) 能从 API 实录的任一轮开新局。网页中的「自己开局」会显示从当前时间继续的命令。新的 API 请求会使用你自己的额度。

人物代号为 a 米娜、b 基特、c 艾达、d 索尔、e 露、f 皮普。放映单里另有 v，表示该轮收到的访客纸条。

## Using the recordings

[Watch the demo](https://zhibird.github.io/zhibirdtown/demo.html#lang=en) · [49-second portrait cut](https://zhibird.github.io/zhibirdtown/docs/song.mp4) · [87-second film](https://zhibird.github.io/zhibirdtown/docs/harbor.mp4) · [Live setup](LIVE.md#run-after-hours)

[Follow all fifteen days](FIFTEEN-DAYS.md#fifteen-days-at-the-harbor). Open [turn 24](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&run=first&turn=24&who=b). Sol was with Kit when Kit chose to sing. By the time he sang, Sol was at the tea shop. Click the previous message to see what Kit had heard. **Compare** switches recordings while keeping the time and resident fixed. **Full run** restores the turns between the selected lines.

[Day view](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&run=morning&turn=99&who=d&view=day) follows six people across a day. Each square is one resident at the end of one turn. Matching colors mean the same site. The menus jump to speech without listeners, turns when all six were together, successful prop actions and actual screenings. Consecutive turns count separately. Letters are private notes between residents. Use the date arrows, or choose a new time. [Watch the two trips at noon](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&run=morning&turn=317&who=b&view=day), then try [six that evening](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&run=morning&turn=329&who=d&view=day).

In [Props](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&clip=pockets&beat=8&panel=props&item=machine), switch between Pip and Rue. Both tried to start the film in the tea shop at five. Rue had the projector in her bag. Pip needed her to hand it over or put it down. Select a prop to see its history up to this turn. Click a handoff to go back to the exchange.

**Replay kit · ZIP** builds an archive of all published runs, daily figures, subtitles and the example analysis locally. The same files are available via `node examples/export_replays.cjs` in the checkout. See [the included field guide](recordings.txt). Use `turns.jsonl` for totals across runs. Each row in `days.csv` is one day of a full save, so shared openings appear more than once.

Run the commands above from the checkout with Python 3.11+. They read local files. **JSON** includes the complete opening for one run. **JSONL** stores every new turn once. The [example](../examples/replay_report.py) reads that file with the standard library. It counts spoken lines, missed speech, screening attempts and screenings that actually took place.

| Field | Meaning |
| --- | --- |
| `run`, `turn` | Together they identify one new turn. The first turn is 1. The engine’s `tick` starts at 0. |
| `parent`, `fork` | Keep the first `fork` turns of the parent, then append this run’s rows in order. Follow parent links back to the original when needed. |
| `day`, `time` | Harbor time. Midnight and 03:00 belong to the preceding night. The next day starts at 07:00. |
| `visitor` | A fictional note delivered to one resident before decisions. Empty in the unprompted town. |
| `choices` | One proposal per resident. `act` and `action` describe an attempt. `say` and `en` are its Chinese and English captions. |
| `events` | The engine records the outcome after movement. Check `ok`, `reason` and `missing` for a failed transfer or screening. |
| `heard` | Resident IDs that received the words. Letters reach their addressee across town. Speech reaches the other people present after movement. A visitor is outside that list. |
| `model` | The model that chose these six moves. An exported mixed-model session also labels the turn boundary. |

The four [API sessions](../stories/afterhours.json) use GPT-6.3 Astra. The first has 90 turns without a visitor. The second reuses 18 and adds one note. The repair run reuses 29 of that recording and introduces a bulb-fitting action. The screening reuses 63 of the one-note run. A second note arrived while Ada and Kit were alone. Memory and action rules changed during development, and the model sampled again on each continuation.

The [API continuation](../stories/morning.json) keeps the first 90 turns of the visitor-free run. GPT-6.1 Terra chooses every new move from turn 91. At [10:30 on day four](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&clip=echo&beat=10&panel=trace), Kit speaks to an empty archive and Sol speaks to an empty pier. By eleven, all six residents are at the tea shop. [Later that day](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&clip=boarding), Kit hears Sol call the way his father used to on the ferry.

The [local continuation](../stories/local.json) picks up the unprompted opening at turn 91. Qwen3.5-9B-4bit runs on Apple silicon with MLX, using separate observations for each resident. The adapter supplies a list of legal codes, accepts equivalent spellings and clears unused fields. A silent move sends no words. Invalid actions go back to the model. The narrator adds no visitor notes. The [manifest](../stories/takes.json) counts returned responses, including format retries, and input and output tokens for each new segment. The SHA-256 value identifies the restored save serialized as compact UTF-8 JSON with sorted keys. It lets you check that the files still match.

### Who came to the premiere?

At [eight on day six](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&run=local&turn=165&who=a&panel=compare), Mina was at the pier listening to Sol in the API run. In the local run she picked up the projector at the tea shop. She carried it to the archive, where Ada had left the reel.

On the [second screening](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&clip=solo&beat=6&panel=trace), Mina wrote that everyone seemed to like it. All five neighbors got her notice. Check **Also there** to see how many came. At 21:30 Ada was beside her. At [22:00](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&clip=solo&beat=9&panel=trace) Mina invited everyone to watch. Where was Ada by then?

[Mina’s movie diary](https://zhibird.github.io/zhibirdtown/docs/premiere.mp4) cuts from these screenings to an earlier API run with two visitor notes. Each seating chart shows the actual attendance, including the operator. Each diary entry was submitted before anyone moved. The seats, ferry animation and music were made for the replay.

### Guess the next line

[Try six lines](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&guess=1), one per recording. Both options come from the same resident. After choosing, use **See turn** or **Other line** to see when each line came up. Your score stays on this page. The link on the scorecard starts a fresh game with the same questions.

**New set** draws from the 506-turn API run. Each new question follows two people who each received a line from the other on consecutive turns. A note can cross the whole town. The two people can also talk past each other. The game scores the order of the lines.

With Node 18+, use the two commands above for a question sheet and a separate answer key. The first set is handpicked. Sets 2 through 9999 combine lines from that same recording, so some lines recur. Replace 1 in both commands to match the number in a shared link. Join the two files by `id`. The [small example](../examples/next_line.cjs) looks up the text in the bundled player. Each answer includes both sources, their listeners and replay links.

### Cut your own scene

Start with [two lines on the pier](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&mix=first.23d.24b&beat=1). In **Make a clip**, pick a recording and search by actor, place, time, words or a turn such as `#24`. Try **Missed gifts** in the Mac run. On [turn 106](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&clip=lunch&beat=6&panel=trace) Pip wrote in his diary that he gave Rue the tin. His note arrived, the tin stayed with him. Residents submit their diary entry before anyone moves.

Each clip includes 2 to 20 moments from a single recording. The player puts the turns in order, with ties shown in the order you picked. **Load scene** starts with the current clip. **Share** opens a link with the recording ID and turn and speaker codes. **Subtitles** exports SRT at the player’s original speed and current language. **Cut list** exports JSON that you can add to the playlist. Give each new entry a unique lowercase slug. Drafts live only in the open page.

Edit [the playlist](../game/playlist.json). Each beat names a turn and a resident. Use a for Mina, b for Kit, c for Ada, d for Sol, e for Rue and f for Pip. A v selects a visitor note. For simultaneous answers, use the same turn twice. The clip player looks up the original lines.

~~~sh
python3 -m zhibirdtown.demo
python3 -m zhibirdtown.demo --check
node tests/demo.cjs
node tests/guess.cjs
node tests/cuts.cjs
python3 -m unittest discover -s tests -p test_demo.py
~~~

The Python and JavaScript checks compare every character’s incoming mail, selected action, resulting inventory and audience. The game’s [world rules](../zhibirdtown/harbor.py) decide which actions succeed. The 87-second film uses the recorded dialogue with an original score and editorial captions. For free play in the mailbird games, try [day](https://zhibird.github.io/zhibirdtown/) or [night](https://zhibird.github.io/zhibirdtown/night.html).

### Render a portrait video

In **Make a clip**, pick a few lines, then choose **Video**. Leave the page visible and save the finished MP4 or WebM. Only the drawing canvas is recorded. Each clip has Chinese and English captions. The browser export is silent. The [featured short](https://zhibird.github.io/zhibirdtown/docs/song.mp4) adds an original instrumental score to the recording of [Kit and Sol](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&clip=song).

For an MP4 from the command line, install Node.js 20+, FFmpeg with libx264 and a font with Chinese characters. An example is Noto Sans CJK SC. Run the commands in the checkout. Only the optional canvas dependency needs to be downloaded. You can also set `FFMPEG` to the path of the binary.

~~~sh
npm install --no-save --package-lock=false @napi-rs/canvas@0.1.100
node examples/render_short.cjs --clip song --out song.mp4
node examples/render_short.cjs --mix first.23d.24b --lang en --out pier.mp4
~~~

Use a clip slug from [the playlist](../game/playlist.json), or the `mix` part of a shared link. Use a new filename each time. The [renderer](../examples/render_short.cjs) reads the bundled town, uses the same canvas as the browser export and writes a silent 20 fps movie. The shot timing matches the SRT file at normal speed. Use `--stills frames` instead of `--out song.mp4` to get one PNG per shot and a timing sheet.
