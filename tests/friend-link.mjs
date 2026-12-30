import assert from 'node:assert/strict'

// A suspended renderer resumes with one overdue interval callback. Running
// every missed heartbeat in order would simulate a genuinely silent socket.
let now=0
const timers=new Set()
function schedule(fn,ms,repeat){
  const timer={fn,due:now+ms,repeat}
  timers.add(timer)
  return timer
}
globalThis.setTimeout=(fn,ms)=>schedule(fn,ms,0)
globalThis.setInterval=(fn,ms)=>schedule(fn,ms,ms)
globalThis.clearTimeout=globalThis.clearInterval=timer=>timers.delete(timer)
Date.now=()=>now
Object.defineProperty(globalThis,'performance',{value:{now:()=>now}})
function advance(ms){
  now+=ms
  for(const timer of [...timers]){
    if(!timers.has(timer)||timer.due>now)continue
    if(timer.repeat)timer.due=now+timer.repeat
    else timers.delete(timer)
    timer.fn()
  }
}

const sockets=[]
globalThis.location=new URL('http://127.0.0.1/')
globalThis.WebSocket=class {
  static OPEN=1
  readyState=0
  bufferedAmount=0
  sent=[]
  constructor(){sockets.push(this)}
  open(){this.readyState=1;this.onopen()}
  send(data){assert.equal(this.readyState,1);this.sent.push(JSON.parse(data))}
  receive(data){this.onmessage({data:JSON.stringify(data)})}
  close(){this.readyState=3}
  drop(){this.close();this.onclose()}
}

const {makeLink}=await import('../docs/friend-link.js')
const packets=[],lost=[],status=[]
const link=makeLink(msg=>packets.push(msg),msg=>lost.push(msg),s=>status.push(s))
const ticket={code:'ABCDEFGH',token:'test-only'}
link.connect({t:'create',team:2,person:0})
const first=sockets[0]
first.open()
assert.equal(first.sent[0].recover,1)
first.receive({t:'room',...ticket})
assert.deepEqual(packets[0],{t:'room',code:ticket.code})
first.receive({t:'pong',n:now})

// The timer fires before any network messages queued during suspension.
advance(12000)
assert.equal(first.readyState,WebSocket.OPEN)
assert.deepEqual(first.sent.at(-1),{t:'ping',n:now})
assert.equal(status.at(-1),null)
first.receive({t:'pong',n:now})
advance(2000)
assert.deepEqual(first.sent.at(-1),{t:'ping',n:now})

// An actual transport loss must restore the same seat without leaving.
first.drop()
assert.equal(status.at(-1).local,true)
assert.equal(first.sent.some(m=>m.t==='leave'),false)
advance(250)
assert.equal(sockets.length,2)
const second=sockets[1]
second.open()
assert.deepEqual(second.sent[0],{t:'rejoin',...ticket})
link.send({t:'input',mask:2})
assert.equal(second.sent.some(m=>m.t==='input'),false)
second.receive({t:'restored',side:0})
second.receive({t:'connected'})
second.receive({t:'start',recovered:true})
assert.equal(status.at(-1),null)
assert.deepEqual(packets.at(-1),{t:'start',recovered:true})
link.send({t:'input',mask:2})
assert.equal(second.sent.at(-1).t,'input')
assert.equal(timers.size,1,'only the live heartbeat should remain')

// A deliberate exit sends exactly one leave and never schedules recovery.
link.leave()
second.onclose()
advance(31000)
assert.equal(second.sent.filter(m=>m.t==='leave').length,1)
assert.equal(second.readyState,3)
assert.equal(sockets.length,2)
assert.equal(timers.size,0)
assert.deepEqual(lost,[])
console.log('PASS delayed heartbeat, seat recovery and explicit exit')
