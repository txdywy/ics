# ICS Calendar Shelf

在 [ICS Calendar Shelf](https://ics.hackx64.eu.org/) 查看、订阅或导入公开主题日历。

- **订阅（只读）**：通过原有 Webcal / HTTPS 地址自动获取更新。不能在客户端删除单条订阅事件。Apple 日历中选择该日历的「取消订阅」，仅取消勾选不会解除订阅。
- **下载可编辑版**：一次性导入自己新建的空白日历，可删除单条事件或整个新日历。不要为同一主题同时订阅和导入。已经导入的副本需要在它所属的日历里删除，不会跟随取消订阅消失。
- **Google 日历 / 安卓**：卡片上的「Google 日历订阅」会把订阅地址交给 Google 日历，安卓手机随帐户同步。
- 网站不连接私人日历帐户，也不会修改设备里的事件。iPhone 在微信或「文件」里没有导入选项时，可从苹果「邮件」打开 .ics 附件；仍不能选目标时，用 Mac 导入新建的 iCloud 日历再同步。

## 构建和维护

```sh
npm ci
npm run sources   # 由 data/*.json 生成新日历
npm test
npm run build
python3 -m http.server 8080 --directory dist
```

## 日历一览

| 日历 | 内容 | 数据来源 |
| --- | --- | --- |
| Chiikawa 小可爱日历 | 角色生日、登场与动画/出版纪念、粉丝主题日 | 手工维护；官方与粉丝日期在描述里分开写明 |
| 魔法世界生日 | 《哈利·波特》《神奇动物》角色生日 | J.K. 罗琳官网、Wizarding World |
| 五月天 | 成员生日、成军、专辑与演唱会里程碑 | 手工维护 |
| 三丽鸥角色生日 | 25 位三丽鸥角色生日 | `data/sanrio.json`，三丽鸥官网角色资料 |
| 周杰伦纪念日 | 生日、16 张专辑、金曲金马、电影、巡演首场 | `data/jay_chou.json`，逐条附出处 |
| 原神角色生日 | 可玩角色生日、派蒙生日、公测纪念日 | `data/genshin.json`，游戏数据 + BWIKI 等交叉核对 |
| BLACKPINK 纪念日 | 成员生日、出道与 BLINK 纪念日、代表作、Coachella 和巡演里程碑 | `data/blackpink.json`，逐条附出处 |
| IVE 纪念日 | 成员生日、出道与 DIVE DAY、代表作、大赏，已官宣的年末舞台和安可演唱会 | `data/ive.json`，逐条附出处 |
| aespa 纪念日 | 成员生日、出道、代表作、大赏和巨蛋里程碑，已官宣的欧洲巡演场次 | `data/aespa.json`，逐条附出处 |
| LE SSERAFIM 纪念日 | 成员生日、出道与 FEARNOT 纪念日、代表作、东京巨蛋，已官宣的演出 | `data/le_sserafim.json`，逐条附出处 |
| ILLIT 纪念日 | 成员生日、出道与 GLLIT 纪念日、代表作、首次巡演，已官宣的日本安可场和红白 | `data/illit.json`，逐条附出处 |
| RESCENE 纪念日 | 成员生日、出道、每张专辑的发行日和香氛主题，已官宣的首场单独演唱会 | `data/rescene.json`，逐条附出处 |
| TWICE 纪念日 | 九位成员生日、出道与 ONCE 纪念日、代表作、大赏和体育场巡演里程碑，已官宣的演唱会电影 | `data/twice.json`，逐条附出处 |
| BABYMONSTER 纪念日 | 七位成员生日、两个出道日与 MONSTIEZ 纪念日、代表作，已官宣的 CHOOM 巡演和 Coachella | `data/babymonster.json`，逐条附出处 |
| ITZY 纪念日 | 五位成员生日、出道与 MIDZY 纪念日、代表作和成员个人出道日，已官宣的年末舞台 | `data/itzy.json`，逐条附出处 |
| i-dle 纪念日 | 五位成员生日、出道与 Neverland 纪念日、代表作、2025 年改名和大赏 | `data/i_dle.json`，逐条附出处 |
| 本月少女 LOONA 纪念日 | 十二位成员生日（注明现在的去向）、企划开启与出道纪念日、代表作和里程碑 | `data/loona.json`，逐条附出处 |
| 宝可梦纪念日 | 宝可梦日、历代游戏发售、动画开播、首部剧场版、卡牌游戏，已官宣的 2027 世界锦标赛 | `data/pokemon.json`，逐条附出处 |
| 奥特曼纪念日 | 奥特曼之日、历代 TV 作品开播日、圆谷英二诞辰与圆谷制作纪念，已官宣的新剧场版 | `data/ultraman.json`，逐条附出处 |
| 灌篮高手纪念日 | 漫画连载起止、单行本、TV 动画、剧场版、《THE FIRST SLAM DUNK》与 2027 年重映、井上雄彦生日 | `data/slam_dunk.json`，逐条附出处；角色生日没有找到官方出处，暂不收录 |
| 塞尔达传说纪念日 | 历代作品首发日（标明地区）、宫本茂与青沼英二生日，已官宣的 40 周年音乐会和真人电影 | `data/zelda.json`，逐条附出处 |
| 苹果产品纪念日 | 苹果创立、Mac、iPod、iPhone、iPad、Apple Watch、AirPods、Vision Pro 等的发布和开卖日，App Store、首家 Apple Store 等里程碑 | `data/apple.json`，维基百科与 Apple Newsroom，逐条附出处 |
| LABUBU 与 THE MONSTERS | 泡泡玛特首个 LABUBU 盲盒、几代搪胶毛绒、城市乐园、拍卖、梅西游行、十周年巡展和电影官宣等里程碑；LABUBU 没有官方生日 | `data/labubu.json`，逐条附出处 |
| 迪士尼七宝 · 达菲和朋友们 | 达菲、雪莉玫、杰拉多尼、星黛露、可琦安、奥乐米拉、玲娜贝儿的登场纪念日，相关乐园开园日，已官宣的 2027 年活动 | `data/duffy.json`，逐条附出处；“七宝”是中文粉丝对达菲家族七位的叫法 |
| OpenAI 纪念日 | 成立、GPT 系列、ChatGPT、DALL·E、Whisper、Sora、o1 等发布日，首届 DevDay 和架构调整 | `data/openai.json`，OpenAI 官网与维基百科，逐条附出处 |
| Anthropic 纪念日 | 首次公开亮相、Claude 历代模型、负责任扩展政策、MCP、Claude Code 等发布日 | `data/anthropic.json`，Anthropic 官网与维基百科，逐条附出处 |
| Google 纪念日 | 成立、上市、Gmail、地图、Chrome、Android、Pixel、Gemini 等发布日，首届 I/O、Alphabet、Transformer 论文 | `data/google.json`，Google 官方博客与维基百科，逐条附出处 |
| 微软纪念日 | 创立、上市、历代 Windows、Xbox、Azure、Teams、GitHub Copilot 等发布日，收购 GitHub 和动视暴雪 | `data/microsoft.json`，微软官网与维基百科，逐条附出处 |
| 特斯拉纪念日 | 成立、上市，各车型亮相和首批交付，超级充电、上海与柏林超级工厂、Robotaxi | `data/tesla.json`，特斯拉官网与维基百科等，逐条附出处 |
| SpaceX 纪念日 | 成立，Falcon 1/9/Heavy、龙飞船、星链、星舰的首飞、首次回收、首次载人等里程碑 | `data/spacex.json`，NASA、维基百科与航天媒体，逐条附出处 |

### 卡通形象和主题皮肤

每个日历配一个原创绘制的 Q 版小伙伴（`assets/app.js` 里的 `MASCOTS`，纯 SVG，不使用任何官方角色图片），由 `scripts/generate-calendars.mjs` 的 `CALENDAR_VISUALS` 里的 `mascot` 指定；没有指定时按分类挑一个。首页可以点小伙伴切换整站主题皮肤（配色和底纹，深色模式各有一套），选择保存在本机浏览器里。卡片上的小伙伴点一下会跳起来说话，有纪念日的当天首页会撒花。十一个 K-pop 女团日历各有自己的小伙伴：粉墨酱（爱心）、鹅宝（小天鹅）、星芯（小机器人）、火羽（带翅膀的小火苗）、吸吸（马蹄磁铁）、香香（香水瓶）、糖糖（棒棒糖）、怪怪（小怪兽）、闪闪（闪电）、卡卡（扑克牌）和月月（月亮），都只取团体概念里的意象，不画成员本人、不用官方标志。宝可梦、奥特曼、灌篮高手和塞尔达各有一个原创小伙伴：扭扭（黄白扭蛋）、光仔（披红斗篷的银色小星）、篮篮（扎头带的篮球）和芽芽（举小木盾的森林精灵），只借用题材里的意象，不画官方角色、不用官方标志。七个科技公司日历归在「科技 / 数码」分类，也各有原创小伙伴：屏宝（顶着小芽的圆角小屏幕，苹果）、泡泡（对话气泡，OpenAI）、暖暖（小灯笼，Anthropic）、搜搜（放大镜，Google）、云宝（云朵，微软）、电电（电池，特斯拉）和冲冲（小火箭，SpaceX），不用任何公司标志、不画官方产品图。LABUBU 和迪士尼七宝两份日历各有一个原创小伙伴：拆拆（从粉色礼盒里探头的毛绒小精灵）和缝缝（系蓝色蝴蝶结、额头有缝线的手作小熊），都不画 LABUBU、达菲家族本身，也不用官方标志。五月天的蓝吉他带着两根胡萝卜，换成它的皮肤后底纹、今天的日期标记和撒花彩纸里都会出现胡萝卜。所有动画都遵循系统的「减少动态效果」设置。

### 分享和微信

每张卡片有「分享 · 海报」，页脚有「把这个网站分享给朋友」。点开后是一张带二维码的竖版海报：

- **微信里**：长按海报选「发送给朋友」或「保存图片」，朋友长按图里的二维码就能打开对应日历。这是微信里最稳的分享方式。右上角「···」转发也可以，但网站没有接入公众号 JS-SDK（需要认证公众号和备案域名），微信只会显示标题和链接，不带缩略图和描述。
- **手机浏览器**：支持系统分享的浏览器（iOS Safari、安卓 Chrome 等）会出现「分享图片」「分享链接」，直接调起系统分享面板；不支持时退回「复制链接」。
- **电脑**：扫海报上的二维码，或复制链接、保存图片。

每个日历有自己的分享页（如 `genshin.html`），标题、描述、`og:image` 都对应这份日历，QQ、Telegram、Slack、X 等读 Open Graph 的应用能显示预览卡。旧链接 `#c=<短名>` 也会打开对应日历。

海报（1080×1440）和预览图（1200×630）是提前渲染好、提交在 `assets/share/` 里的 JPEG。改了日历的标题、描述、数量或 `scripts/share.mjs` 里的精选纪念日后，重新渲染：

```sh
python3 -m pip install Pillow qrcode cairosvg
python3 scripts/render-share-images.py
```

海报上是每份日历自己的吉祥物（和网站同一份原创 SVG）、日历 emoji 贴纸、撕页式日期和带站点 logo 的二维码。脚本需要带粗体的简体中文字体（macOS 自带 PingFang；Linux 装 `fonts-noto-cjk`），加 Apple 或 Noto Color Emoji 彩色表情字体，以及 cairosvg 用的 libcairo。改了海报版式时把 `scripts/share.mjs` 里的 `POSTER_DESIGN` 加一。图片缺失时构建会失败；内容过期只会警告，因为 CI 没有字体。新加日历时在 `scripts/share.mjs` 的 `SHARE_CONFIG` 里给它一个英文短名。

### 用数据文件维护的日历

`data/*.json` 里每个事件都带 `sources` 出处。改数据后运行 `npm run sources` 重新生成对应的根目录 `.ics`；`npm test` 会检查两者是否一致。UID 由 `slug` 和事件 `id` 组成，改日期或文字不要改 `id`。生成器要求每个条目至少一个有效的 HTTPS 出处，并把首个链接放入 ICS 与网页。已官宣的演唱会、颁奖礼等一次性日程写 `"once": true`，不会每年循环；传闻和未官宣的日程不收。K-pop 女团日历以 2026 年 12 月为准挑选（品牌声誉榜、Melon 和 Billboard 年终榜），之后按需加入 TWICE、BABYMONSTER、ITZY、i-dle 和本月少女；只收团体日程，成员个人的单独舞台不算。本月少女自 2023 年起没有团体活动，日历只收历史纪念日和成员生日，生日条目写明成员现在所属的团体或公司。成员或日程变动时直接改对应的 `data/*.json`。科技公司日历按事件发生地的当地日期记；发布会、开发者大会的日期公司正式公布后再以 `"once": true` 加入。2 月 29 日的生日用 `"rrule": "FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1"`，平年落在 2 月 28 日。

根目录的 `.ics` 文件是正式订阅源。构建时原样保留其路径、字节和 UID；另在 `dist/import/` 下生成去掉订阅标记的导入副本，保留事件、时区、循环和提醒。含有提醒的源另生成 `dist/import-quiet/` 版本，仅移除事件的 `VALARM`；客户端若应用目标日历的默认通知，仍需在客户端关闭。源文件不使用 `METHOD:PUBLISH` 等日程投递指令。发布会检查 UTF-8、CRLF、行折叠、事件时间、UID 和提醒结构。添加或删除源文件后重新构建，已删除的文件不会进入新站点产物。订阅地址被移除不会远程删除已经导入的副本，客户端也可能保留旧缓存。

站点只发布 `dist/`。构建时把日历索引内嵌进 `index.html`（首屏不再等第二个请求，`calendars.json` 仍作为后备），并按内容哈希给 `app.js`、`styles.css` 加版本参数，无需手动改 `?v=`。月历索引展开上年到后三年的循环事件，每月自动刷新；完整订阅和下载不受该预览窗口限制。`node scripts/generate-calendars.mjs` 可刷新仓库里的索引预览。`SITE_BASE_URL` 可设订阅站点的基址。


#### 一次性日程格式

- 只知道场地日期时只填 `date`；跨天全天日程加 `endDate`（含最后一天，输出 ICS 时自动加一天，因为 DTEND 不包含结束日）。
- 已官宣开演时间时填 `start`，如 `18:30+09:00`；只有官方公布散场时间才填 `end`，跨午夜时再填最后一日 `endDate`。ICS 用 UTC，网页显示场地当地时间和偏移；不拿入场时间当开演时间。
- 改期或取消时保留同一个 `id`，增加 `sequence`，并填 UTC `modifiedAt`。取消用 `status: "CANCELLED"`，保留订阅数据里的事件记录，不再展示为待发生事项。各客户端有自己的刷新周期；之前一次性导入的副本不会同步更正。
- 售罄、余票和临时入场安排不要写成长期事实；标注公布过的时间并链接主办方或票务公告。
