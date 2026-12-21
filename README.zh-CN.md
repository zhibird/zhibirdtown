# zhibirdtown · 知鸟镇

**六位 AI 居民，三次上门机会。只改一天，看看谁会改票。**

[**开始送信**](https://zhibird.github.io/zhibirdtown/#lang=zh)　·　[看夜市自己运转](https://zhibird.github.io/zhibirdtown/night.html#lang=zh)　·　[进入七天实验室](https://zhibird.github.io/zhibirdtown/lab.html#lang=zh)　·　[English](README.md)

[![周五替不同的人挂灯，第二天就有不同的居民收到原表](docs/town.gif)](https://zhibird.github.io/zhibirdtown/#lang=zh)

镇报说 Spark 准点率 83.6%，Mist 只有 33.6%。可船长说，两条船遇到的天气很不一样。如果把平静与风浪各算一半，究竟谁更准点？

你是一只小蓝鸟，手里拿着按天气分组的原表。周六报纸就要付印。有人想早些送出消息，有人只想先把码头的灯点亮。

**不用登录、不用密钥、不用安装。** 三个入口都能切换中英文。[下载 ZIP](https://github.com/zhibird/zhibirdtown/archive/refs/heads/main.zip) 并解压，双击 index.html 就能离线玩。页面之间跳转需要三个 HTML 文件在同一个目录。

## 三种玩法

- **[白天送信](https://zhibird.github.io/zhibirdtown/#lang=zh)**。周三到周五每天选一位居民，再选送原表或帮忙挂灯，共 1,728 条走法。点人可以聊天、查来信，周六由你选头版。方向键或 WASD 控制飞行，按 E 找最近的人，数字键 1 到 6 可以直接选人。
- **[夜市模拟](https://zhibird.github.io/zhibirdtown/night.html#lang=zh)**。点播放，六名 NPC 会自行走动、传信、去茶馆休息或给码头挂灯。十轮中你有三次干预机会。把邮局改成“只送口信”，就能看到纸面证据没送到时的另一种结局。白天结束后也可以直接带着原表、票数和灯笼来。
- **[七天实验室](https://zhibird.github.io/zhibirdtown/lab.html#page=compare&lang=zh&day=7&first=c&rep=17)**。由 TinyTroupe 管理每位居民自己的信箱和记忆。周三只发给一人和全员公告分别会怎样？可逐条对照原信、选票和投递时间，或亲自安排最短送信路线。

## 先试一个小反例

[第一种结局](https://zhibird.github.io/zhibirdtown/#lang=zh&r=bdE&paper=C&level=2)亮了八盏灯，可茶馆老板皮普没拿到天气表。点击「只改一天」，周五改成帮船长索尔挂灯，前两天保持不变。

[第二种结局](https://zhibird.github.io/zhibirdtown/#lang=zh&r=bdD&paper=C&level=2)只有七盏灯。这一次工程师露给艾达寄了复印件，索尔把表送给了皮普，六人都选对了船。点「邮袋」可以沿着来信核对。

还有个反直觉的现象。固定另外两天和当天的收件人，只把送表改成挂灯。在 2,592 组对照里，有 [9 组反而让更多人读到了原表](docs/FINDINGS.md)。其中 8 组的收件人本来就有表。可以用 `python scripts/analyze.py` 列出每条路线。这一版的持表者都选对了，其他人都投了待定。值得比较的差异主要在于证据如何抵达。

## 写一个自己的邮差

在[训练场](https://zhibird.github.io/zhibirdtown/#lang=zh&view=coach)给邮差定四条规则，马上跑完 24 局。先把补灯门槛从 6 人降到 4 人，再把名单顺序反过来，看看漏掉了谁。点每一格能查那一局的原信，也能复制规则链接给朋友。

会写 Python 的话，在仓库根目录运行 `python -m examples.courier`，改[示例里的一个函数](examples/courier.py)就能编写新策略。程序只用标准库，不需要模型密钥。[挑战规则](docs/COURIERS.md) · [模型邮差的逐局记录](https://zhibird.github.io/zhibirdtown/#lang=zh&view=couriers) · [只改一个动作的九个反例](https://zhibird.github.io/zhibirdtown/#lang=zh&view=findings)

让模型自己当邮差，各玩 24 局。只知道持表人数时，通关 **8 局**。加上持表名单后，通关 **14 局**。两组都主动挂了 9 次灯。[点开工程师起手的第三局](https://zhibird.github.io/zhibirdtown/#lang=zh&view=couriers&first=e&pair=3)，周五帮记者挂灯和帮茶馆老板挂灯，结局差了最后一盏。这些数字来自同一个虚构小镇里的少量对局。

也可以试试[四个夜市挑战](https://zhibird.github.io/zhibirdtown/night.html#lang=zh&view=missions)，最少分别需要干预 0、1、2、3 次。[最后半小时](https://zhibird.github.io/zhibirdtown/night.html#lang=zh&mission=1)里，索尔和皮普收到表后，精力耗尽被迫喝茶，艾达的信在最后一轮投票后才到。只出手一次能救回来吗？

## 哪部分由模型决定

白天的角色根据各自持有的资料、经历和信箱，选择行动、对象、选票、情绪和台词。若两条路线中同一个人的可见信息完全相同，便复用同一次决定。1,728 条完整路线共有 41,472 个角色位置，最终需要生成 3,233 个不同视角的决定。另有 266 组门口访谈，每组提供三个双语问题。

夜市会在浏览器里实时推进。每轮根据角色的精力、原表持有情况、头版、灯数和优先来信等信息，从 1,440 种情境中选取行动。具体送给谁、是否有权转寄、何时送达、消耗多少精力，都由本机程序计算。可以暂停、回退，或在同一时刻改变选择。

两种游戏使用 GPT-6.3 Astra 预先生成的角色记录。访谈是有限选项，试玩时没有实时大模型请求。开场白、游戏规则与像素画由项目制作。七天实验室使用独立的 TinyTroupe 引擎。六个角色共用同一个模型，路线也共享一部分决定。结果只适用于这个虚构案例，不能据此预测现实中的人。

## 复算

用 Python 3.11 及以上版本在仓库根目录运行以下命令。最后两条需要 Node 18 或以上版本。均不需要在线密钥。

~~~sh
python -m zhibirdtown show bdE --zh
python -m zhibirdtown.build --check
python -m claimtown.gallery --check
python -m unittest discover -s tests
node tests/game.cjs
node scripts/measure.cjs --check
~~~

[四行原始计数](scenarios/manifest.csv) · [白天全部路线](stories/routes.csv) · [夜市对照](stories/controls.csv) · [实验室逐日数据](replays/outcomes.csv)

[设计与局限](stories/DESIGN.md) · [游戏生成指南](docs/GAME.md) · [实验室运行指南](docs/RUN.md) · [借鉴项目](docs/INFLUENCES.md) · [贡献一个有解的小镇故事](CONTRIBUTING.md) · [MIT](LICENSE)
