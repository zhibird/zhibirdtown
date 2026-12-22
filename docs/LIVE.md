# 散场以后 · After Hours

[看开发者演示](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh) · [看一局实录](https://zhibird.github.io/zhibirdtown/live.html#lang=zh) · [English instructions](#run-after-hours) · [这几局发生了什么](#三局和一场加映)

## 让镇上的人回你的话

在[项目主页](https://github.com/zhibird/zhibirdtown)下载并解压源码，打开终端，进入含有 README 的文件夹。API 版用 Python 3.11 或更新版本，只需要标准库。有 Apple 芯片的 Mac 也可以[用本机模型继续](#在-mac-上接着玩)。

1. 把自己的 OpenAI 项目密钥设为本机环境变量 `OPENAI_API_KEY`。只需允许发送 Responses 请求。密钥留在运行 Python 的电脑上。
2. 确认你的账户有可用 API 额度。执行下面这条命令，浏览器会打开一座新小镇。

~~~sh
python3 -m zhibirdtown.live --allow-api --budget 3 --open
~~~

3. 点「走一轮」看六个人分别去了哪里。点艾达的头像，在纸条上写一句话，例如“档案馆那张照片背面有名字吗？”，再点「送出并走一轮」。
4. 点「对话」能看到这个人写过、收到过的消息。有时她直接回你，有时她去问别人。只有站在同一处，才听得见当面说的话。点「找对话」搜几个字，也可以选两个人，看看他们之间说过什么。
5. 选好轮数，点「让他们自己过」。可以中途按「本轮后停」。关闭终端或按 Control+C 结束这次游戏。模型需要时间回复，推进一轮通常比看回放慢。

每轮通常有六次请求。模型给出的动作无法执行时，每个角色最多重试两次。预算按美元估算，用量接近上限时会提前停。示例中的 3 是这份存档从创建到现在的总预算。重新打开同一份存档不会清零。新存档单独计费。平台付款设置和赠金余额可在[账单概览](https://platform.openai.com/settings/organization/billing/overview)核对。

这个预算只管当前存档。程序看不到账号里的赠金、其他项目的消费或自动充值设置。平台入账和停止请求都可能延迟，[余额可能降到零以下](https://help.openai.com/en/articles/8264644-setting-up-and-managing-prepaid-api-billing)。只想免费体验，可以打开开发者演示，或者选本机模型。

### API 费用怎么算

每个人这一轮看到的消息都在变。当前版本用显式缓存模式，不设写入点。每次发请求前先按完整输出上限和最高写入单价留足预算。收到回执后，把普通输入、读取缓存、两档写入和输出分开计价。默认 30 分钟的写入单价是普通输入的 1.25 倍，12 小时是 2.5 倍。写入的部分不会再算一次普通输入。回执缺少明细时取较高的估值，费用数字互相矛盾时停止请求。[官方价目表](https://developers.openai.com/api/docs/pricing)和[缓存计价](https://developers.openai.com/api/docs/guides/prompt-caching)列出了各项单价和字段。

旧版录制时使用了自动缓存。只拿输入和输出总量乘普通单价，可能少算写入费用。旧存档保留原始用量，恢复时会给旧估算补上默认写入可能产生的差额。需要查实际支出，请在 API 控制台按模型和明细项查看。

你输入的纸条会随剧情发给 OpenAI，也会写进存档。请只写愿意交给模型的游戏内容。下载回放或者转给朋友时，纸条和日记也在里面。

### 换一个地方接着演

要是你也想看看那卷旧胶片，试试下面的命令。它从第三天上午十一点的存档开局。下一轮是 11:30。放映机、灯泡和记者都在档案馆。你决定要不要提醒艾达。

~~~sh
python3 -m zhibirdtown.live --scene note --after 63 --out runs/cinema.json --allow-api --budget 3 --open
~~~

要从无人插话的第三晚继续，和开发者演示一样用 GPT-6.1 Terra，可以先运行三轮。来信、日记和物品都会接上。要从后面某一轮开始，用 `--scene morning --after 98`。

~~~sh
python3 -m zhibirdtown.live --model gpt-6.1-terra --scene first --after 90 --out runs/ferry.json --allow-api --budget 1 --turns 3
python3 -m zhibirdtown.live --out runs/ferry.json --resume --allow-api --budget 1 --open
~~~

新局默认用 GPT-6.3 Astra。选 morning 续局默认用 GPT-6.1 Terra。续玩会沿用原模型。每份存档最多 800 轮，包含借用的开局和后来新跑的部分。

网页实录里的「开实时局」会列出你正在看的那一刻对应的命令。每次新开一局都用新的文件名。

### 继续和分享

| 你想做的事 | 在项目目录运行 |
| --- | --- |
| 继续默认存档 | `python3 -m zhibirdtown.live --resume --allow-api --budget 3 --open` |
| 继续档案馆那一局 | `python3 -m zhibirdtown.live --resume --allow-api --budget 3 --out runs/cinema.json --open` |
| 把默认存档变成离线网页 | `python3 -m zhibirdtown.live --replay runs/harbor.json --html runs/story.html` |
| 查验公开实录 | `python3 -m zhibirdtown.live_page --check` |

默认存档在 `runs/harbor.json`。旁边的 `harbor.partial` 保留已经返回的决定和用量。遇到断网，保留这两项，再用同一命令加 `--resume` 继续。如果在半轮中断，重试时输入同一张纸条，才能沿用这轮已经返回的决定。

## 在 Mac 上接着玩

只看录像，双击 `demo.html` 就够了。想用自己的 Mac 让六个人继续生活，可以从第三天晚上开局。

以下用的是 Apple 芯片的 Mac、Python 3.12 和 [Qwen3.5-9B-4bit](https://huggingface.co/mlx-community/Qwen3.5-9B-4bit)。第一次安装要联网下载约 6 GB 的模型。已有这个模型，可以直接把 `--mlx` 后面的文件夹改成它的位置。

~~~sh
python3.12 -m venv .venv-town
source .venv-town/bin/activate
python -m pip install -r requirements-town.txt
hf download mlx-community/Qwen3.5-9B-4bit --revision 8b2b98c00a6b4d291155e4890773ca8f769aee53 --local-dir models/qwen
~~~

想旁观，先让他们从第四天早上七点起自己走三轮，再打开 HTML 看记录。

~~~sh
python -m zhibirdtown.local --mlx models/qwen --scene first --after 90 --out runs/morning.json --turns 3
python -m zhibirdtown.live --replay runs/morning.json --html runs/morning.html
~~~

想递纸条，接着打开这份存档。

~~~sh
python -m zhibirdtown.local --mlx models/qwen --out runs/morning.json --resume --open
~~~

打开页面时用的是已存好的记录。第一次点「走一轮」才会加载模型。六个人各看自己的信箱，模型一次处理多份请求。某个人的动作格式有误时，只重试那个人。等所有人选好，游戏一起结算。硬件和回复长度会影响速度，一轮有时要等几分钟。

想接着[第十五天的最后一句](https://zhibird.github.io/zhibirdtown/demo.html#lang=zh&run=morning&turn=506&who=b)玩？下面这条命令会保留前 506 轮。下午四点半，基特在报社问露，要不要再听一遍。按「走一轮」，下午五点起由你的 Mac 接着演。关掉再回来，把 `--scene morning --after 506` 换成 `--resume`。

~~~sh
python -m zhibirdtown.local --mlx models/qwen --scene morning --after 506 --out runs/day15.json --open
~~~

新开一局就换一个文件名。每份存档最多 800 轮，包含沿用的开局。保留存档和同名的 `.partial` 文件夹，方便中断后继续。这个入口只加载本机权重，不会自动切换到付费 API。

## 三局和一场加映

角色的职业、往事、各自手里的东西都写在[开局设定](../zhibirdtown/harbor.py)里。基特想听父亲的声音，艾达找到旧胶片，都是故事的起点。几点碰面、愿不愿意借东西、怎么回答，是模型在当时分别选的。

| 版本 | 从哪里开始 | 实际发生的事 |
| --- | --- | --- |
| [没人插话](https://zhibird.github.io/zhibirdtown/live.html#lang=zh&turn=23&who=d) | 第一天 16:00 | 基特约船长第二天九点在码头唱一句。两个人都来了。 |
| [递张纸条](https://zhibird.github.io/zhibirdtown/live.html#lang=zh&turn=28&who=f&cut=note) | 第二天 07:00 | 试玩者给艾达写信，说哪里有器材。皮普交出灯泡，露借出机器。露说装过灯泡，可她借出机器时，灯泡还在自己手里。 |
| [装上灯泡](https://zhibird.github.io/zhibirdtown/live.html#lang=zh&turn=30&who=e&cut=lamp) | 第二天 12:30 | 新增安装动作后，露把灯泡拧进了放映机。她去档案馆时，艾达刚好出门去找她。 |
| [加映](https://zhibird.github.io/zhibirdtown/live.html#lang=zh&turn=64&who=c&cut=movie) | 接着「递张纸条」第三天 11:00 的记录再走八轮 | 访客又递了一张纸条。12:00 艾达自己装上灯泡，12:30 基特说“想看，就咱俩”，13:00 放映开始，只有他们两个在场。 |

三局都走到第三晚。每次接着已有的记录往下跑，新回复都可能不同。为免有人忘了赴约，后来给每个人留了一本记着约会原话的日历。后来，拿到机器和灯泡的人都能动手安装了。加映时，我们特意挑了两个人都在档案馆的那一刻给艾达写信。

## Run After Hours

[Browse the developer demo and export the recordings](DEMO.md#using-the-recordings).

Open [a replay](https://zhibird.github.io/zhibirdtown/live.html#lang=en) for free. To start a new town, open a terminal in the checkout, use Python 3.11+ and set your own `OPENAI_API_KEY` in your local environment. Run the first command above. Choose **One turn** and select a portrait. Type a note, then **Send + step**. Choose a count and **Let them play** to watch without intervention. **Stop after this** lets the current turn finish. Use **EN** to switch from Chinese. Choose **Find a line** to search either language. Select two people to see exchanges between them. The spoken lines have English captions. The diaries and visitor notes keep their original language.

- The local server binds to 127.0.0.1. Press Control+C to close it. It times out after 30 minutes of inactivity. Opening the page and reviewing past turns costs nothing.
- Each new turn normally makes six requests. The simulation sends the characters’ observations and any visitor note to the OpenAI Responses API. Keep private data out of the game. The browser talks to the local Python server. Your key stays in that process.
- `--budget` is a cumulative estimate in USD for one save. The server reserves the maximum reply allowance before a request. A failed request keeps its reservation. The provider's [pricing](https://developers.openai.com/api/docs/pricing) and billing ledger determine actual charges. Check your balance and payment settings before playing.
- Use `--resume` with the same save name and scenario. Use a fresh `--out` to start another town. Use `--turns 3` in place of `--open` to run three turns in the terminal. To try rain or a broken noticeboard, choose `--scenario rain` or `--scenario quiet` on a new save.
- The demo's **Play live** button shows how to keep every move up to the turn you are viewing and let the residents choose the next one. For example, `--scene note --after 63` restores the archive at 11:00 on day three. Give the new story its own filename. Resume that save without the scene options.

The default model is GPT-6.3 Astra. The API continuation from the fourth morning uses GPT-6.1 Terra. To try the same setup, use the `--model gpt-6.1-terra --scene first --after 90` example above. To fork a later turn in that recording, use `--scene morning --after 98`. A resumed save keeps its model and cumulative budget history.

### How the estimate works

The [meter](../claimtown/billing.py) prices ordinary input, cache reads, 30-minute writes, 12-hour writes and output separately. A write replaces the ordinary input charge for those tokens. The two write rates are 1.25× and 2.5× the input rate. Check the [cache accounting guide](https://developers.openai.com/api/docs/guides/prompt-caching) and [model prices](https://developers.openai.com/api/docs/pricing) before changing models.

Older recordings used implicit caching. Multiplying input totals by the ordinary rate can undercount writes. Current calls use explicit mode with no breakpoints. The meter allows for the maximum write rate before sending, checks the usage breakdown after each reply and keeps a conservative estimate when details are missing. If counts contradict one another it stops. Resuming a pre-v2 estimate allows for default writes.

Your save cannot see your account balance, other activity or payment settings. The platform can take time to stop requests after credits run out, which can result in a [negative balance](https://help.openai.com/en/articles/8264644-setting-up-and-managing-prepaid-api-billing). For free viewing, open the replay. For offline generation, choose the local runner.

### What happens behind the scenes?

Each resident sees their location, nearby people, energy, belongings, mail, the town board, remembered encounters and dated messages about appointments. A person can write to someone across town, post a public notice, speak at the destination, reply to a visitor or stay silent. The server resolves movement before checking who hears speech and who can receive a gift. A line saying a bulb is installed will not put it in the projector. The `fit` action does that. Ordinary gestures such as singing, making tea or playing cards are narrated. The game tracks the listed props, locations, messages, energy, relationship scores and screenings.

The [record](../stories/afterhours.json) stores each shared opening once. The first run has 90 turns. The note run shares 18, the bulb run shares 29 with the note run, and the eight-turn encore continues from turn 63 of the note run. That makes 90 + 72 + 61 + 8 = **231 distinct turns** and **1,386 recorded choices**. The original three runs had no screening. After a second visitor note in the encore, Ada started the film with just Kit in the room. We chose a moment when both people were already in the archive. The memory rules and available actions also changed between runs.

Run `python3 -m zhibirdtown.live_page --check` to verify each transfer and rebuild the scene data in memory. Run without `--check` to write the public replay. Only the two sample visitor notes belong in that build.

### Continue on a Mac

See the [installation commands](#在-mac-上接着玩) above for Python 3.12, Apple silicon and the pinned MLX model. The initial download takes about 6 GB. If the weights are already on disk, supply their directory with `--mlx`.

Use `python -m zhibirdtown.local --mlx models/qwen --scene first --after 90 --turns 3 --out runs/morning.json` to watch without sending notes. For interactive play, add `--resume --open` to a command with the same `--mlx` and `--out` only. The local player loads the model at the first new turn. It can take minutes for the six moves to arrive. It reads no API key and has no hosted fallback.

To pick up after [Kit’s last question to Rue](https://zhibird.github.io/zhibirdtown/demo.html#lang=en&run=morning&turn=506&who=b), run `python -m zhibirdtown.local --mlx models/qwen --scene morning --after 506 --out runs/day15.json --open`. The player opens at 16:30 on day fifteen. Select **One turn** to generate the 17:00 choices on your Mac. Next time, replace `--scene morning --after 506` with `--resume`.

Each save holds up to 800 turns including the borrowed opening. The runner batches separate observations, resubmits only invalid moves and keeps successful decisions next to the save for recovery. Up to twelve attempts are allowed per resident. The [recorded Mac continuation](DEMO.md#using-the-recordings) adopted this adapter after its first new turn. Replaying a saved turn gives the original choices. Generating it again can produce different words and actions.
