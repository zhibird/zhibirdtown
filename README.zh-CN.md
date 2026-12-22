# 知鸟镇 · zhibirdtown

[跟着船长去码头](https://zhibird.github.io/zhibirdtown/live.html#lang=zh&turn=23&who=d)　·　[在电脑上开一局](docs/LIVE.md)　·　[English](README.md)

记者基特从没听过父亲的声音。他给老船长写了张纸条，问他能不能学一句。

船长说，明早九点，码头见。

[第二天九点](https://zhibird.github.io/zhibirdtown/live.html#lang=zh&turn=23&who=d)，两个人都到了。船长靠着栏杆哼了一句，故意把尾音唱高了半拍。

[前一天晚上，茶馆里也很热闹。](https://zhibird.github.io/zhibirdtown/live.html#lang=zh&turn=9&who=a)修理工露和老板皮普要跳舞，镇长米娜说，“你俩跳吧，我刷盆给你们打拍子。”

[![艾达收到纸条，装上灯泡，问基特想不想看片子。第三天一点，档案馆开场了。](docs/afterhours.gif)](https://zhibird.github.io/zhibirdtown/live.html#lang=zh&cut=movie&turn=64&who=c)

[从纸条送到那一刻开始看](https://zhibird.github.io/zhibirdtown/live.html#lang=zh&cut=movie&turn=64&who=c) · [如果没递第二张纸条呢？](https://zhibird.github.io/zhibirdtown/live.html#lang=zh&cut=note&turn=64&who=c&tab=compare)

## 跟着一个人走

- [看船长的信箱](https://zhibird.github.io/zhibirdtown/live.html#lang=zh&turn=23&who=d&tab=mail)。点「找对话」，搜“九点”。选基特和索尔，能读到两个人昨晚写的纸条。
- [给档案员递纸条之后](https://zhibird.github.io/zhibirdtown/live.html#lang=zh&turn=19&who=c&cut=note)。艾达找到一卷旧胶片。有人告诉她，修理工有放映机，茶馆里有灯泡。点「下一步」，看看她会找谁。
- [看看露手里的灯泡](https://zhibird.github.io/zhibirdtown/live.html#lang=zh&turn=30&who=e&cut=lamp&tab=compare)。点「对照」就能看到，三局里她去了哪儿、机器交给了谁。
- [两个人的放映会](https://zhibird.github.io/zhibirdtown/live.html#lang=zh&turn=67&who=c&cut=movie)。这是玩家又递了一张纸条之后的八轮。艾达先问基特愿不愿意看，等他答应了才开机。

[第三晚的牌局](https://zhibird.github.io/zhibirdtown/live.html#lang=zh&turn=84&who=f)还没结束，皮普先困了。点「下一步」，再点露的头像，看她怎么说。

人物关系和各自带来的东西是开局设定。镇上有六个人，每走一轮，他们分别读自己收到的信、翻自己的日记，再通过 API 决定去哪儿、做什么、和谁说话。开口时对方已经走了，这句话就落了空。给他寄信，下轮他能读到。

**网页放的是三次试跑和一段加映的实录。** 点头像可以跟人，拖时间条可以往回看。看多久都不需要密钥。

## 自己加入小镇

下载[源码包](https://github.com/zhibird/zhibirdtown/archive/refs/heads/main.zip)并解压。用 Python 3.11 或更新版本，在项目目录里打开终端。把自己的密钥放在本机环境变量 `OPENAI_API_KEY` 里，然后运行

~~~sh
python3 -m zhibirdtown.live --allow-api --budget 3 --open
~~~

先点「走一轮」。想给谁写信就点他的头像，写好纸条再按「送出并走一轮」。想旁观，就选好轮数，点「让他们自己过」。

每轮通常要问六次模型。上面这条命令给这份存档设了 3 美元预算，发送前会预留费用。关闭终端后加上 `--resume` 就能接着玩。[开局、续玩和导出回放](docs/LIVE.md)

## 在同一座港口送三天信

[![蓝色邮鸟飞到船长和工程师家，周五换一家，周六的结果就变了](docs/town.gif)](https://zhibird.github.io/zhibirdtown/#lang=zh)

[白天](https://zhibird.github.io/zhibirdtown/#lang=zh)你是邮差。周六要登报，哪艘船更准点？镇报说是 Spark。船长不服，他开的 Mist 总赶上大风。你有三天时间，让六个人看到按天气分开的记录，还要帮码头挂灯。

[先试试这一局](https://zhibird.github.io/zhibirdtown/#lang=zh&r=bdd&paper=C&level=2&flip=2)。周五再提醒船长一次，结果他和修理工把表寄给了同一个人。换成帮船长挂灯，茶馆老板反而收到了最后一份。

[到了夜市](https://zhibird.github.io/zhibirdtown/night.html#lang=zh&view=missions)，有两个人刚拿到表就累得要去喝茶，没赶上改票。只帮一次忙能不能救回来？

[想自己写个邮差？](https://zhibird.github.io/zhibirdtown/#lang=zh&view=coach) 先试四个开关，再改[这个 Python 函数](examples/courier.py)。同样的 24 个开局，AI 邮差只看人数过了 8 局，还能看名单时过了 14 局。[看那场差一盏灯的比赛](https://zhibird.github.io/zhibirdtown/#lang=zh&view=couriers&first=e&pair=3)。

[七天实验室](https://zhibird.github.io/zhibirdtown/lab.html#page=compare&lang=zh&day=7&first=c&rep=17)用 TinyTroupe 跑了 21 条时间线。把第一份记录交给不同的人，谁最后还在等信？

这几种玩法都能离线打开。源码包里的 `index.html`、`night.html`、`lab.html` 和 `live.html` 放在一起就能互相跳转。

[开发说明](docs/GAME.md) · [实录和方法](docs/LIVE.md) · [用过的开源项目](docs/INFLUENCES.md) · [贡献指南](CONTRIBUTING.md) · [MIT](LICENSE)
