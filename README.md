# ICS Calendar Shelf

在 [ICS Calendar Shelf](https://ics.hackx64.eu.org/) 查看、订阅或导入公开主题日历。

- **订阅（只读）**：通过原有 Webcal / HTTPS 地址自动获取更新。不能在客户端删除单条订阅事件。Apple 日历中选择该日历的「取消订阅」，仅取消勾选不会解除订阅。
- **下载可编辑版**：一次性导入自己新建的空白日历，可删除单条事件或整个新日历。不要为同一主题同时订阅和导入。已经导入的副本需要在它所属的日历里删除，不会跟随取消订阅消失。
- 网站不连接私人日历帐户，也不会修改设备里的事件。iPhone 若没有提供导入选项，可以在 Mac 将文件导入新建的 iCloud 日历。

## 构建和维护

```sh
npm ci
npm test
npm run build
python3 -m http.server 8080 --directory dist
```

根目录的 `.ics` 文件是正式订阅源。构建时原样保留其路径、字节和 UID；另在 `dist/import/` 下生成去掉订阅标记的导入副本，保留事件、时区、循环和提醒。含有提醒的源另生成 `dist/import-quiet/` 版本，仅移除事件的 `VALARM`；客户端若应用目标日历的默认通知，仍需在客户端关闭。源文件不使用 `METHOD:PUBLISH` 等日程投递指令。发布会检查 UTF-8、CRLF、行折叠、事件时间、UID 和提醒结构。添加或删除源文件后重新构建，已删除的文件不会进入新站点产物。订阅地址被移除不会远程删除已经导入的副本，客户端也可能保留旧缓存。

站点只发布 `dist/`。构建时把日历索引内嵌进 `index.html`（首屏不再等第二个请求，`calendars.json` 仍作为后备），并按内容哈希给 `app.js`、`styles.css` 加版本参数，无需手动改 `?v=`。月历索引展开上年到后三年的循环事件，每月自动刷新；完整订阅和下载不受该预览窗口限制。`node scripts/generate-calendars.mjs` 可刷新仓库里的索引预览。`SITE_BASE_URL` 可设订阅站点的基址。
