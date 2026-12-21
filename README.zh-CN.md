# ClaimTown · 证据镇

**同一张关键表，周三先交给谁，周日才不会有人蒙在鼓里？**

[直接试玩中文版](https://zhibird.github.io/ClaimTown/#lang=zh)　·　[English](README.md)　·　[生成另一周](docs/RUN.md)

[![虚构港口的一周，追踪天气表如何在六位居民之间传递](docs/letters.gif)](https://zhibird.github.io/ClaimTown/#lang=zh)

镇报头版说 Spark 准点率 83.6%，Mist 只有 33.6%。可周三送来了一份分天气的账本。平静与风浪各占一半时，排名会翻转吗？

## 先玩三分钟

- [周日那封迟到的信](https://zhibird.github.io/ClaimTown/#page=town&lang=zh&side=quiet&day=7&who=b&first=c&rep=17)。点随信资料，沿着投递链寻找船长没拿到关键表的原因。
- [换一个首收人](https://zhibird.github.io/ClaimTown/#page=compare&lang=zh&day=7&first=c&rep=17)。六名居民各有三次真实模拟，点任意格查看。试试把周三的第一份副本交给船长。
- [你来送信](https://zhibird.github.io/ClaimTown/#page=route&lang=zh&first=c)。每人每天只能寄一份，第二天才到。你能比智能体更早通知所有人吗？提示由本地最短路搜索给出，只计算收件范围，不改写人物意见。

浏览器离线运行，无需登录、安装或输入密钥。点“中文”可读译文，随时能看英文原信。打开源码中的 `index.html` 即可在本机试玩。

## 模拟看到了什么

| 周三首收人 | 17 号 | 31 号 | 89 号 |
|---|---:|---:|---:|
| 米娜 · 镇长 | 5 | 6 | 6 |
| 基特 · 记者 | 5 | 5 | 6 |
| 艾达 · 档案员 | 5 | 5 | 5 |
| 索尔 · 船长 | 6 | 6 | 6 |
| 露 · 工程师 | 6 | 6 | 6 |
| 皮普 · 茶馆老板 | 6 | 6 | 6 |
| 全员公告 | 6 | 6 | 6 |

表中是周日投票前拿到天气表的人数。18 条单人首收路径中，12 条让全镇六人都拿到了表。这次持表人数恰好等于选对者人数。角色也会讲错细节。例如皮普将 8.5 个百分点说成 9 个，回放保留了原话和核查。

每次模拟复用周一、周二的 12 封信。周三起有六条私信线和一条公告线，每条再生成 30 封。三次合计 666 个不同回合。运行编号不保证在线模型的随机性可复现。六个角色都由同一模型驱动，这些结果不能说明现实中哪类人更会传播信息。

[四行原始计数](scenarios/manifest.csv) · [逐日结果](replays/outcomes.csv) · [方法与局限](docs/METHOD.md) · [参考项目](docs/INFLUENCES.md)

## 自己复核

在仓库根目录使用 Python 3.11 或更新版本，以下命令不需要第三方依赖。

```sh
python scenarios/check_ferry.py
python -m claimtown.gallery --check
python -m claimtown.gallery --csv
python -m claimtown.gallery --extract 17 d > selected.json
python -m claimtown verify selected.json
python -m claimtown build selected.json --out selected.html
python -m unittest discover -s tests
```

实时推理由 [Microsoft TinyTroupe](https://github.com/microsoft/TinyTroupe) 管理角色、时钟和情景记忆。项目实现了带证据的投信规则、分支复用和独立回放核查。可以使用本地 MLX，也可以显式启用 OpenAI Responses API。详见[运行说明](docs/RUN.md)。欢迎贡献可以手工复算的虚构场景。
