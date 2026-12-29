# <img src="docs/touch.png" alt="" width="56" align="absmiddle"> 放课后 FC

[**开始游戏**](https://02hyc.github.io/after-school-fc/)　·　[反馈问题](https://github.com/02hyc/after-school-fc/issues)

选一名团子球员，和朋友用同一块键盘踢一场，或者带一支俱乐部从欧冠联赛阶段踢到决赛。

![手机横屏对战，稻毛海岸球场](preview/mobile.png)

## 怎么玩

- **快速对战**有新手、普通、高手三档人机难度，电脑端另有同屏双人。可以选择 36 家俱乐部和 16 支国家队。
- **欧冠之路**有 8 轮联赛。前 8 名直通十六强，第 9 至 24 名踢附加赛。决赛单场，其余淘汰赛分主客场。暂停时可以查看积分榜。
- **定位球练习**在主菜单的「玩法」里。前进时射门打低平球，后退时射门打挑射，起跳后可以凌空抽射。丢球后由丢球方发定位球。
- **球场**可以切换 12 个场景和天气。第一次点按后开始播放音乐，主菜单和暂停菜单都可以单独调节配乐和音效。

| 操作 | 手机 | 单人键盘 | 双人左方 | 双人右方 |
| --- | --- | --- | --- | --- |
| 移动 | 左侧方向键 | ← → | A D | ← → |
| 跳跃 | 跳跃 | ↑ | W | ↑ |
| 射门 | 射门 | 空格 | F | ↓ |
| 暂停 | 右上角 | Esc 或 P | Esc 或 P | Esc 或 P |

在 iPhone 上用 Safari 打开，可以从分享菜单添加到主屏幕。进度和音量保存在当前浏览器的本地存储里。不同设备和域名之间不会自动同步。

## 本地运行

游戏使用原生 JavaScript、Canvas 2D 和 Web Audio。用 Python 3 启动静态服务器即可。

```sh
git clone https://github.com/02hyc/after-school-fc.git
cd after-school-fc
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
```

浏览器打开 [localhost:8080](http://127.0.0.1:8080/)。游戏通过 ES 模块载入代码，请使用 HTTP 服务打开。

## 开发

直接修改 `docs/` 中的文件即可。使用 Node.js 22 或更高版本执行 `npm test`，无需安装依赖。测试覆盖赛事晋级、球队强度、存档恢复，以及部署时使用的相对路径和素材。

| 文件 | 内容 |
| --- | --- |
| `docs/game.js`、`docs/viewport.js` | 对局流程、存档、键盘、触控和屏幕适配 |
| `docs/match.js`、`docs/strength.js` | 物理、电脑对手、球队能力、天气和主场加成 |
| `docs/cup.js`、`docs/league.js`、`docs/shootout.js` | 赛程、积分榜、淘汰赛和点球 |
| `docs/profiles.js`、`docs/sprites.js` | 角色资料和动画 |
| `docs/grounds.js`、`docs/weather.js`、`docs/sound.js` | 主场、天气和声音 |

GitHub Pages 直接发布 `main` 分支的 `/docs` 目录。保留相对路径和 `.nojekyll`，以便游戏在项目子路径下运行。

## 许可与素材

程序代码和项目说明采用 [MIT 许可](LICENSE)。图片、角色形象、队徽图形（含嵌入代码的图形）、音乐和截图不包含在这份代码许可中。球队名称、标志和原作角色的相关权利归各自权利人。项目为非官方同人游戏，与相关赛事、俱乐部和原作方无隶属关系。复用素材前请另行确认授权。
