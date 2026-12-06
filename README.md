# ICS Calendar Shelf

在 [ICS Calendar Shelf](https://ics.hackx64.eu.org/) 查看、订阅或导入公开主题日历。

- **订阅（只读）**：通过原有 Webcal / HTTPS 地址自动获取更新。不能在客户端删除单条订阅事件。Apple 日历中选择该日历的「取消订阅」，仅取消勾选不会解除订阅。
- **下载可编辑版**：一次性导入自己新建的空白日历，可删除单条事件或整个新日历。不要为同一主题同时订阅和导入。已经导入的副本需要在它所属的日历里删除，不会跟随取消订阅消失。
- **Google 日历 / 安卓**：卡片上的「Google 日历订阅」会把订阅地址交给 Google 日历，安卓手机随帐户同步。
- 网站不连接私人日历帐户，也不会修改设备里的事件。iPhone 若没有提供导入选项，可以在 Mac 将文件导入新建的 iCloud 日历。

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

### 卡通形象和主题皮肤

每个日历配一个原创绘制的 Q 版小伙伴（`assets/app.js` 里的 `MASCOTS`，纯 SVG，不使用任何官方角色图片），由 `scripts/generate-calendars.mjs` 的 `CALENDAR_VISUALS` 里的 `mascot` 指定；没有指定时按分类挑一个。首页可以点小伙伴切换整站主题皮肤（配色和底纹，深色模式各有一套），选择保存在本机浏览器里。卡片上的小伙伴点一下会跳起来说话，有纪念日的当天首页会撒花。所有动画都遵循系统的「减少动态效果」设置。

### 用数据文件维护的日历

`data/*.json` 里每个事件都带 `sources` 出处。改数据后运行 `npm run sources` 重新生成对应的根目录 `.ics`；`npm test` 会检查两者是否一致。UID 由 `slug` 和事件 `id` 组成，改日期或文字不要改 `id`，订阅者的日历才会原地更新。2 月 29 日的生日用 `"rrule": "FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1"`，平年落在 2 月 28 日。

根目录的 `.ics` 文件是正式订阅源。构建时原样保留其路径、字节和 UID；另在 `dist/import/` 下生成去掉订阅标记的导入副本，保留事件、时区、循环和提醒。含有提醒的源另生成 `dist/import-quiet/` 版本，仅移除事件的 `VALARM`；客户端若应用目标日历的默认通知，仍需在客户端关闭。源文件不使用 `METHOD:PUBLISH` 等日程投递指令。发布会检查 UTF-8、CRLF、行折叠、事件时间、UID 和提醒结构。添加或删除源文件后重新构建，已删除的文件不会进入新站点产物。订阅地址被移除不会远程删除已经导入的副本，客户端也可能保留旧缓存。

站点只发布 `dist/`。构建时把日历索引内嵌进 `index.html`（首屏不再等第二个请求，`calendars.json` 仍作为后备），并按内容哈希给 `app.js`、`styles.css` 加版本参数，无需手动改 `?v=`。月历索引展开上年到后三年的循环事件，每月自动刷新；完整订阅和下载不受该预览窗口限制。`node scripts/generate-calendars.mjs` 可刷新仓库里的索引预览。`SITE_BASE_URL` 可设订阅站点的基址。
