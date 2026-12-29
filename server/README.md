# 好友对战服务

房间服务只接收玩家选项和按键，由服务器统一计算球路、技能、道具和进球。每场 60 秒，平局进入金球加时。每次按键变化即时上传，同时每 100 到 150 毫秒发送一次当前按键。服务器以每秒 60 次推进，每次计算 3 个物理子步，每秒广播 30 帧，并在事件发生时立即发送。超过 500 毫秒没有输入时松开相应按键。

支持 WebSocket 压缩的客户端会协商 `permessage-deflate`。每条大于等于 1 KiB 的比赛快照独立压缩，房间码、操作和心跳等小消息不参与服务端压缩。未协商压缩时继续使用相同的 JSON 协议。

## 运行

从仓库根目录运行，使用受支持的 Node.js LTS。服务端的最低语法要求是 Node.js 18。Node.js 18 到 21 需要仓库根目录 package.json 含 `"type":"module"`。

```sh
cd server
npm ci --omit=dev --ignore-scripts
npm test
ORIGINS=http://127.0.0.1:8000 node index.mjs
```

默认服务监听 `127.0.0.1:18690`。WebSocket 路径为 `/afc/ws`，健康检查为 `GET /afc/health`。用 `ORIGINS` 指定允许的网页来源，多个来源以逗号分隔。值只包含协议、域名和可选端口，不带路径或末尾斜杠。默认允许项目公开站点这两个来源。

服务器会先查找同级 `dist/`，也支持 GitHub 版 `docs/`。单独分发服务时，保留仓库根目录的模块类型声明、`server/` 和以下八个同版本游戏文件即可。

```text
dist/
  match.js
  items.js
  talents.js
  profiles.js
  grounds.js
  rhythm.js
  reading.js
  strength.js
```

## 上线

- 公网 HTTPS 网页使用 WSS。通过反向代理接入时保留原始路径、Origin 及 WebSocket Upgrade，将连接转给本机服务。
- 直接终止 TLS 时，设置 `HOST`、`PORT` 和 `TLS_DIR`。证书目录需包含 `fullchain.pem` 和 `privkey.pem`。私钥放在网站、代码仓库和发布包之外，仅对服务账户开放读取。续期后向 Node 进程发送 `SIGHUP`，加载失败会继续使用现有证书。
- 房间仅驻留于单进程内存。最多 32 间，每间 2 人。未入房的连接 15 秒后回收，房间 10 分钟没有房间操作后过期。服务重启、任一方退出或长时间断线会关闭房间。新一局需双方回房并再次准备。
- 拥有房间码或邀请链接的人可以占用空位，房码只分享给邀请对象。服务无账号系统，也不写入战绩和存档。
