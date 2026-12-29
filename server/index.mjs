import {createServer as createHttp} from 'node:http'
import {createServer as createHttps} from 'node:https'
import {createSecureContext} from 'node:tls'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {randomBytes} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {WebSocket, WebSocketServer} from 'ws'
import {HZ, Round, ShootoutRound, validPick, defaultRules, validRules} from './round.mjs'

const defaultOrigins = 'https://02hyc.github.io,https://after-school-fc.yukinoyukinoshita970.chatgpt.site'
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const newCode = () => Array.from(randomBytes(8), n => alphabet[n & 31]).join('')
const frameMs = 1000 / HZ
const idleLimit = 10 * 60_000
const roomLimit = 32
const shootoutRules = ({venue,ground})=>({venue,ground,extraTime:false,penalties:true})

function send(peer, data) {
  const ws = peer.ws
  if (ws.readyState !== WebSocket.OPEN) return
  if (ws.bufferedAmount > 128 * 1024) return ws.terminate()
  ws.send(typeof data === 'string' ? data : JSON.stringify(data))
}

function error(peer, message) {
  send(peer, {t:'error', message})
  peer.ws.close(1008)
}

function members(room) {
  return room.seats.map(peer => peer && {...peer.pick, ready:peer.ready})
}

function invalidateReady(room) {
  room.revision++
  for(const seat of room.seats)if(seat)seat.ready=false
}

function notify(room) {
  const players = members(room)
  for (const peer of room.seats) {
    if (peer?.lobby) send(peer, {t:'room',mode:room.mode,code:room.code,side:peer.side,players,
      rules:room.rules,rulesVersion:room.rules?1:0,revision:room.revision})
  }
}

function broadcast(room, message) {
  const data = JSON.stringify(message)
  for (const peer of room.seats) if (peer) send(peer, data)
}

function start(room, now) {
  const matchId=++room.matchId
  const game = room.mode==='shootout'
    ? new ShootoutRound(members(room),room.rules,matchId,now)
    : new Round(members(room),room.rules,matchId)
  room.round = game
  room.nextTick = now + frameMs
  for (const peer of room.seats) {
    peer.ready = false
    peer.lobby = false
  }
  broadcast(room, game.start)
  broadcast(room, game.shootout ? game.shootout.packet(now) : game.frame())
}

function tick(room, now) {
  const round = room.round
  if (!round || round.paused) return
  // Use a monotonic clock. Cap catch-up after large scheduler stalls.
  room.nextTick = Math.max(room.nextTick, now - frameMs * 5)
  while (room.nextTick <= now) {
    room.nextTick += frameMs
    const frame = round.step(now)
    if (frame) broadcast(room, frame)
    if (round.done) {
      room.round = null
      room.lastAction = now
      break
    }
  }
}

function takeCredit(bucket, now, rate) {
  bucket.credits = Math.min(rate, bucket.credits + (now - bucket.at) * rate / 1000)
  bucket.at = now
  return --bucket.credits >= 0
}

function credentials(dir) {
  return {
    cert: readFileSync(join(dir, 'fullchain.pem')),
    key: readFileSync(join(dir, 'privkey.pem')),
    minVersion: 'TLSv1.2'
  }
}

export function createFriendServer(origins = process.env.ORIGINS || defaultOrigins, tlsDir = process.env.TLS_DIR) {
  const allowed = new Set(origins.split(',').map(value => value.trim()).filter(Boolean))
  const rooms = new Map()
  const sockets = new WebSocketServer({
    noServer:true, maxPayload:512,
    // Full state frames share a TCP stream with time-sensitive pongs. Compress
    // each snapshot independently and skip small control messages entirely.
    perMessageDeflate:{
      serverNoContextTakeover:true, clientNoContextTakeover:true,
      threshold:1024, zlibDeflateOptions:{level:1}
    }
  })
  const limits = {requestTimeout:10_000, headersTimeout:5000}
  const server = tlsDir ? createHttps({...limits, ...credentials(tlsDir)}) : createHttp(limits)
  if (tlsDir) {
    const reload = () => {
      try {
        const next = credentials(tlsDir)
        // Verify the new key/certificate pair before touching active connections.
        createSecureContext(next)
        server.setSecureContext(next)
        console.log('TLS 证书已更新')
      } catch { console.error('无法加载新证书，仍使用现有证书') }
    }
    process.on('SIGHUP', reload)
    server.once('close', () => process.off('SIGHUP', reload))
  }
  server.on('request', (request, response) => {
    if (request.method !== 'GET' || request.url !== '/afc/health') {
      response.writeHead(404).end()
      return
    }
    response.writeHead(200, {'Content-Type':'application/json','Cache-Control':'no-store'})
    response.end('{"ok":true}')
  })
  server.maxConnections = 128
  const admission = {credits:40, at:performance.now()}
  server.on('upgrade', (request, socket, head) => {
    if (request.url !== '/afc/ws' || !allowed.has(request.headers.origin)) {
      return socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
    }
    if (sockets.clients.size >= 80 || !takeCredit(admission, performance.now(), 40)) {
      return socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n')
    }
    sockets.handleUpgrade(request, socket, head, connect)
  })

  function closeRoom(room, departed, reason) {
    if (!rooms.delete(room.code)) return
    for (const peer of room.seats) {
      if (!peer) continue
      peer.room = null
      if (peer === departed) continue
      if (reason) error(peer, reason)
      else {
        send(peer, {t:'left'})
        peer.ws.close(1000)
      }
    }
  }

  function receive(peer, data, now) {
    if (!data || typeof data !== 'object') return error(peer, '消息格式不正确')
    const {t, team, person, n, mask} = data
    if (t === 'ping' && Number.isFinite(n)) return send(peer, {t:'pong', n})
    if (!peer.room) {
      if (!validPick(data)) return error(peer, '请重新选择球队和球员')
      // Older builds sent no roster size and can only render the first 18.
      // Detect mismatches before either end receives an unknown avatar ID.
      const rosterSize=data.rosterSize??18
      if(!Number.isSafeInteger(rosterSize)||person>=rosterSize)return error(peer,'球员名单已更新，请刷新游戏。')
      let room
      if (t === 'create') {
        if (rooms.size >= roomLimit) return error(peer, '房间已满，请稍后再试')
        let code
        do { code = newCode() } while (rooms.has(code))
        const mode=data.mode??'match'
        if(mode!=='match'&&mode!=='shootout')return error(peer,'请选择常规对战或点球大战。')
        if(mode==='shootout'&&data.rulesVersion!==1)return error(peer,'请刷新游戏后再创建点球房。')
        const rules=mode==='shootout'?shootoutRules(defaultRules):data.rulesVersion===1?defaultRules:null
        room = {code,mode,seats:[peer,null],rules,rosterSize,revision:0,matchId:0}
        rooms.set(code, room)
        peer.side = 0
      } else if (t === 'join' && typeof data.code === 'string') {
        room = rooms.get(data.code.trim().toUpperCase())
        if (!room || room.seats[1]) return error(peer, '房间不存在或已满，请核对房间码')
        if(room.rosterSize!==rosterSize)return error(peer,'双方球员名单版本不同，请刷新游戏后重新建房。')
        if(room.mode==='shootout'&&data.supportsShootout!==true)return error(peer,'这是独立点球房，请用新版邀请链接加入。')
        if (room.rules&&data.rulesVersion!==1) return error(peer,'好友已使用新版比赛规则，请刷新游戏再加入。')
        room.seats[1] = peer
        peer.side = 1
      } else return error(peer, '请先创建或加入房间')
      peer.room = room
      peer.pick = {team, person}
      peer.lobby = true
      room.lastAction = now
      notify(room)
      return
    }

    const room = peer.room
    const {round} = room
    if (t === 'input') {
      if(round?.shootout)return
      if (!Number.isSafeInteger(n) || n <= 0 || !Number.isInteger(mask) || mask < 0 || mask > 15) {
        return error(peer, '无效的按键消息')
      }
      round?.input(peer.side, n, mask, now)
      return
    }
    if (!takeCredit(peer.commands, now, 12)) return error(peer, '操作过快，请重新连接')
    if (round) {
      if(round.shootout){
        if(t==='penalty'){
          const result=round.shootout.pick(peer.side,data,now)
          if(result){
            room.lastAction=now
            broadcast(room,result)
          }
        }
        return
      }
      if (t === 'pause' || t === 'resume') {
        const pause = t === 'pause'
        if (pause !== round.paused) {
          room.nextTick = now + frameMs
          room.lastAction = now
          broadcast(room, round.setPaused(pause))
        }
      }
      // A cancelled ready action can cross the other player's ready message.
      return
    }
    if (!peer.lobby) {
      if (t !== 'lobby') return
      peer.lobby = true
    } else if (t==='rules') {
      if(!room.rules||peer.side!==0||peer.ready||!validRules(data.rules))return
      const {venue,ground,extraTime,penalties}=data.rules
      room.rules=room.mode==='shootout'?shootoutRules(data.rules):{venue,ground,extraTime,penalties}
      invalidateReady(room)
    } else if (t === 'edit' && validPick(data) && person<room.rosterSize) {
      if (peer.ready) return
      // The lineup also chooses the home pitch and its weather.
      if(room.rules&&(team!==peer.pick.team||person!==peer.pick.person))invalidateReady(room)
      peer.pick = {team, person}
    } else if (t === 'ready' && typeof data.ready === 'boolean') {
      // Do not let a ready click in flight accept rules the player has not seen.
      if(room.rules&&data.ready&&data.revision!==room.revision)return notify(room)
      peer.ready = data.ready
    } else if (t !== 'lobby') {
      if(t==='penalty')return
      return error(peer, '无效的房间操作')
    }
    room.lastAction = now
    if (room.seats.every(seat => seat?.lobby && seat.ready)) start(room, now)
    else notify(room)
  }

  function connect(ws) {
    const at = performance.now()
    const peer = {ws, room:null, ready:false, messages:{credits:180, at}, commands:{credits:12, at}}
    ws.alive = true
    ws.on('pong', () => { ws.alive = true })
    ws.on('error', () => ws.terminate())
    ws.on('close', () => { if (peer.room) closeRoom(peer.room, peer) })
    ws.on('message', (buffer, binary) => {
      if (ws.readyState !== WebSocket.OPEN) return
      const now = performance.now()
      if (binary || !takeCredit(peer.messages, now, 180)) return error(peer, '连接异常，请重试')
      let data
      try { data = JSON.parse(buffer.toString()) }
      catch { return error(peer, '消息格式不正确') }
      try { receive(peer, data, now) }
      catch { error(peer, '房间异常，请重新创建') }
    })
    const deadline = setTimeout(() => {
      if (!peer.room && ws.readyState === WebSocket.OPEN) error(peer, '加入房间超时')
    }, 15_000)
    ws.once('close', () => clearTimeout(deadline))
  }

  const timer = setInterval(() => {
    const now = performance.now()
    for (const room of rooms.values()) {
      try { tick(room, now) }
      catch { closeRoom(room, null, '本场比赛已中止，请重新创建房间') }
    }
  }, 5)
  const heartbeat = setInterval(() => {
    for (const ws of sockets.clients) {
      if (!ws.alive) { ws.terminate(); continue }
      ws.alive = false
      if (ws.readyState === WebSocket.OPEN) ws.ping()
    }
    const now = performance.now()
    for (const room of rooms.values()) {
      if (now - room.lastAction > idleLimit) closeRoom(room, null, '房间已过期，请重新创建')
    }
  }, 10_000)
  timer.unref()
  heartbeat.unref()
  server.once('close', () => {
    clearInterval(timer)
    clearInterval(heartbeat)
    for (const ws of sockets.clients) ws.terminate()
    sockets.close()
  })
  return server
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 18690)
  createFriendServer().listen(port, process.env.HOST || '127.0.0.1', () => console.log('好友对战服务已启动，端口 ' + port))
}
