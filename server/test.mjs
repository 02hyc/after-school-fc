import assert from 'node:assert/strict'
import {once} from 'node:events'
import {test} from 'node:test'
import {WebSocket} from 'ws'
import {createFriendServer} from './index.mjs'
import {Round, HZ} from './round.mjs'

const origin = 'https://example.test'
const pick = {team:2, person:0}
const create = {t:'create', ...pick}

test('60 Hz two-human simulation, buffered taps, stale input and final snapshot', () => {
  const round = new Round([pick, pick])
  assert.equal(round.frame().wait, 3000)
  assert.equal(round.start.key, 'youth')
  let frames = 0
  for (let i = 0; i < HZ * 3; i++) if (round.step(0)) frames++
  assert.equal(frames, 90)
  assert.equal(round.frame().wait, 0)
  assert.equal(round.game.time, 60)
  round.input(0, 1, 2, 0)
  round.input(1, 2, 4 | 8, 0)
  round.input(1, 3, 0, 1)
  round.input(1, 2, 1, 2)
  const live = round.step(12)
  assert.deepEqual(live.ack, [1,3])
  assert.deepEqual(live.held[1], {jump:true, kick:true})
  assert(live.events.some(e => e.type === 'jump' && e.player === 1))
  assert.equal(live.state.players[1].vx, 0)
  assert(live.state.players[0].vx > 0)
  round.step(25)
  assert.deepEqual(round.game.held[1], {jump:false, kick:false})
  for (let i = 0; i < 12; i++) round.step(520 + i * 17)
  assert.equal(round.game.players[0].vx, 0)
  const paused = round.setPaused(true)
  round.input(1, 4, 1, 900)
  round.step(1000)
  assert.deepEqual(paused, round.frame())
  round.setPaused(false)
  round.game.score = [2,1]
  round.game.time = .001
  const end = round.step(1100)
  assert.equal(end.state.phase, 'end')
  assert(end.events.some(e => e.type === 'end' && e.player === 0))
  assert.equal(round.step(1110), null)
})

async function harness(t) {
  const server = createFriendServer(origin, null)
  const clients = []
  t.after(async () => {
    clients.forEach(ws => ws.terminate())
    await new Promise(resolve => server.close(resolve))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = '127.0.0.1:' + server.address().port
  const url = 'ws://' + base + '/afc/ws'
  async function connect(perMessageDeflate=true) {
    const ws = new WebSocket(url, {origin, perMessageDeflate})
    clients.push(ws)
    const queue = []
    const readers = []
    ws.on('message', raw => {
      const msg = JSON.parse(raw)
      const reader = readers.shift()
      if (reader) reader(msg)
      else queue.push(msg)
    })
    await once(ws, 'open')
    return {
      ws, queue,
      send: message => ws.send(JSON.stringify(message)),
      async next(kind) {
        const msg = queue.shift() || await new Promise(resolve => readers.push(resolve))
        assert.equal(msg.t, kind)
        return msg
      }
    }
  }
  return {url, connect, health:'http://' + base + '/afc/health'}
}

test('HTTP health, origin, invalid selections and missing code', {timeout:5000}, async t => {
  const {url, health, connect} = await harness(t)
  assert.deepEqual(await (await fetch(health,{headers:{connection:'close'}})).json(), {ok:true})
  const rejected = new WebSocket(url, {origin:'https://other.example'})
  await assert.rejects(once(rejected, 'open'), /403/)
  const client = await connect()
  client.send({...create, person:9999})
  await client.next('error')
  const absent = await connect()
  absent.send({t:'join', ...pick, code:'ABCDEFGH'})
  await absent.next('error')
})

test('peers with and without compression see identical snapshots and heartbeat replies', {timeout:5000}, async t => {
  const {connect}=await harness(t)
  const host=await connect(), guest=await connect(false)
  assert.equal(host.ws.extensions,'permessage-deflate')
  assert.equal(guest.ws.extensions,'')
  host.send(create)
  const {code}=await host.next('room')
  guest.send({...pick,t:'join',code})
  for(const peer of [host,guest])await peer.next('room')
  host.send({t:'ready',ready:true})
  for(const peer of [host,guest])await peer.next('room')
  guest.send({t:'ready',ready:true})
  for(const peer of [host,guest])await peer.next('start')
  for(let i=0;i<4;i++)assert.deepEqual(await host.next('frame'),await guest.next('frame'))
  host.send({t:'pause'})
  while(!(await host.next('frame')).paused){}
  while(!(await guest.next('frame')).paused){}
  for(const peer of [host,guest]){
    peer.send({t:'ping',n:123})
    assert.deepEqual(await peer.next('pong'),{t:'pong',n:123})
  }
})

test('private room, synchronized game, pause, end, explicit rematch and leave', {timeout:8000}, async t => {
  const {connect} = await harness(t)
  const host = await connect(), guest = await connect()
  host.send(create)
  const room = await host.next('room')
  assert.match(room.code, /^[A-HJ-NP-Z2-9]{8}$/)
  assert.equal(room.side, 0)
  assert.equal(room.players[1], null)
  host.send({t:'ping', n:101})
  assert.deepEqual(await host.next('pong'), {t:'pong', n:101})
  host.send({t:'ready', ready:true})
  assert.equal((await host.next('room')).players[0].ready, true)
  const join = {t:'join', ...pick, code:room.code.toLowerCase()}
  guest.send(join)
  assert.equal((await guest.next('room')).side, 1)
  await host.next('room')
  const extra = await connect()
  extra.send(join)
  await extra.next('error')
  guest.send({t:'edit', team:17, person:10})
  const updated = await guest.next('room')
  assert.equal(updated.players[1].person, 10)
  assert.deepEqual((await host.next('room')).players, updated.players)
  guest.send({t:'ready', ready:true})
  assert.deepEqual(await host.next('start'), await guest.next('start'))
  assert.deepEqual(await host.next('frame'), await guest.next('frame'))
  host.send({t:'pause'})
  let paused
  do {
    paused = await guest.next('frame')
    assert.deepEqual(paused, await host.next('frame'))
  } while (!paused.paused)
  // Advance only this test's round to a live last tick after resuming.
  const original = Round.prototype.step
  t.after(() => { Round.prototype.step = original })
  Round.prototype.step = function(now) {
    this.countdown = 0
    this.game.time = .001
    this.game.score = [1,0]
    return original.call(this, now)
  }
  guest.send({t:'resume'})
  assert.equal((await guest.next('frame')).paused, false)
  await host.next('frame')
  const result = await guest.next('frame')
  assert.deepEqual(result, await host.next('frame'))
  assert.equal(result.state.phase, 'end')
  Round.prototype.step = original
  guest.send({t:'lobby'})
  assert((await guest.next('room')).players.every(p => !p.ready))
  guest.send({t:'ready', ready:true})
  await guest.next('room')
  host.send({t:'ping', n:123})
  assert.equal((await host.next('pong')).n, 123)
  host.send({t:'lobby'})
  assert.equal((await guest.next('room')).players[0].ready, false)
  await host.next('room')
  host.send({t:'ready', ready:true})
  await host.next('start')
  await guest.next('start')
  assert.deepEqual((await guest.next('frame')).state.score, [0,0])
  host.ws.close()
  while (guest.queue[0]?.t === 'frame') guest.queue.shift()
  await guest.next('left')
})
