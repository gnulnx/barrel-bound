import { directions, DriftRun, PULSE_COST, sectors } from './run.js'
import { Cabinet } from '../lan.js'
import { applyFlight, hopBits } from './network.js'
import { DriftScene } from './scene.js'
import { driftSound, initAudio, mute } from '../audio.js'

const $ = (id) => document.getElementById(id)
const canvas = $('relay-deck'),
  action = $('flight-action'),
  pause = $('drift-pause'),
  pulse = $('pulse')
const scene = new DriftScene(canvas)
const keys = {
  KeyW: 'ne',
  ArrowUp: 'ne',
  KeyA: 'nw',
  ArrowLeft: 'nw',
  KeyS: 'sw',
  ArrowDown: 'sw',
  KeyD: 'se',
  ArrowRight: 'se',
}
const dpad = [...document.querySelectorAll('[data-hop]')]
const digits = (value) => String(value).padStart(6, '0')
function read(key, fallback) {
  try {
    return localStorage.getItem('lumen-drift.' + key) ?? fallback
  } catch {
    return fallback
  }
}
function save(key, value) {
  try {
    localStorage.setItem('lumen-drift.' + key, value)
  } catch {
    /* Browser storage is optional. */
  }
}

let session = null
let run = new DriftRun()
let best = Number(read('best', 0)) || 0,
  sound = read('sound', 'on') === 'on'
let pulseOnLanding = false
let pending = null,
  held = null,
  lastFrame = 0,
  lastHUD = '',
  calloutUntil = 0
function soundState() {
  mute(!sound)
  $('drift-sound').textContent = sound ? 'Sound on' : 'Sound off'
  $('drift-sound').setAttribute('aria-pressed', String(sound))
}
$('drift-sound').onclick = () => {
  initAudio()
  sound = !sound
  save('sound', sound ? 'on' : 'off')
  soundState()
  if (sound) driftSound('light', 1)
}
soundState()

const gameConsole = $('drift-console')
const screenButton = $('drift-fullscreen')
let expandedInWindow = false
const fullscreenElement = () => document.fullscreenElement ?? document.webkitFullscreenElement

function syncScreen() {
  const expanded = expandedInWindow || fullscreenElement() === gameConsole
  gameConsole.classList.toggle('is-expanded', expanded)
  screenButton.textContent = expanded ? 'Exit full screen' : 'Full screen'
  if (run.phase === 'playing') canvas.focus({ preventScroll: true })
}

async function toggleScreen() {
  if (screenButton.disabled) return
  screenButton.disabled = true
  try {
    if (expandedInWindow) expandedInWindow = false
    else if (fullscreenElement() === gameConsole) {
      const exit = document.exitFullscreen ?? document.webkitExitFullscreen
      await exit.call(document)
    } else {
      const enter = gameConsole.requestFullscreen ?? gameConsole.webkitRequestFullscreen
      const enabled = document.fullscreenEnabled ?? document.webkitFullscreenEnabled
      if (enter && enabled !== false) await enter.call(gameConsole)
      else expandedInWindow = true
    }
  } catch {
    // Browsers that restrict native fullscreen can still fill the current window.
    expandedInWindow = !fullscreenElement()
  } finally {
    screenButton.disabled = false
    syncScreen()
  }
}
screenButton.addEventListener('click', toggleScreen)
document.addEventListener('fullscreenchange', syncScreen)
document.addEventListener('webkitfullscreenchange', syncScreen)

function announce(text, duration = 1500) {
  if ($('flight-callout').textContent !== text) $('flight-callout').textContent = text
  calloutUntil = performance.now() + duration
}

function sync() {
  const lit = run.lit,
    total = run.tiles.size,
    complete = lit === total
  const stamp = [
    run.phase,
    run.index,
    lit,
    run.score,
    run.lives,
    run.energy,
    run.combo,
    session?.seat,
  ].join('/')
  if (stamp === lastHUD) return
  lastHUD = stamp
  if (run.score > best) {
    const bestKey = session ? 'coop-best' : 'best'
    best = Math.max(run.score, Number(read(bestKey, 0)) || 0)
    save(bestKey, best)
  }
  $('drift-best').textContent = digits(best)
  $('drift-score').textContent = digits(run.score)
  $('best-label').textContent = session ? 'TEAM BEST' : 'BEST'
  $('crew-label').textContent = session ? 'COURIER' : 'SUITS'
  const seatLabel = session?.seat == null ? '…' : 'P' + (session.seat + 1)
  $('drift-lives').textContent = session
    ? seatLabel
    : '◆ '.repeat(run.lives) + '◇ '.repeat(3 - run.lives)
  $('drift-lives').setAttribute(
    'aria-label',
    session ? 'Your courier ' + seatLabel : run.lives + ' suits',
  )
  $('fly-together').hidden = !!session || !['ready', 'over', 'won'].includes(run.phase)
  $('leave-flight').hidden = !session
  $('invite-panel').hidden =
    !session?.invite || !['waiting', 'offline', 'ready'].includes(run.phase)
  if (session?.invite) $('lumen-invite').value = session.invite
  $('sector-number').textContent = 'SECTOR 0' + (run.index + 1) + ' / 0' + sectors.length
  $('sector-name').textContent = run.sector.name
  $('relay-count').textContent = lit + ' / ' + total
  $('relay-meter').max = total
  $('relay-meter').value = lit
  $('space-window').style.setProperty('--tint', run.sector.tint + 'deg')
  const screens = {
    connecting: ['Connecting to the arcade', 'Finding your seat on this host.', ''],
    waiting: [
      'Waiting for your partner',
      'Send the invite link to the other computer on your Wi-Fi.',
      '',
    ],
    offline: [
      'Partner disconnected',
      'The host paused your flight. Reopen the same tab within two minutes to rejoin.',
      '',
    ],
    reconnecting: ['Reconnecting', 'The host reserves your seat for two minutes.', ''],
    ready: session
      ? [
          'Crew ready',
          'You share one board and pulse. Either courier can start. A hit returns you to the dock.',
          'Launch together',
        ]
      : [
          'Courier briefing',
          'Light the relays and return to the gold dock. Hop away from red meteor targets.',
          'Launch run',
        ],
    playing: [
      complete
        ? 'Return to the dock'
        : run.combo > 1
          ? 'Landing chain ×' + run.combo
          : 'Restore the signal',
      complete ? 'The gold beam marks your ride to the next sector.' : run.sector.hint,
      '',
    ],
    paused: ['Flight paused', 'Your courier is holding position.', 'Resume flight'],
    recover: ['Suit lost', 'Your relays are still lit. Relaunch from the gold dock.', 'Relaunch'],
    over: [
      'Signal lost',
      'All three suits are spent. A new flight starts at Apricot Anchorage.',
      'Play again',
    ],
    cleared: [
      'Sector online',
      'Relay signal received. The next sector is in range.',
      'Next sector',
    ],
    won: [
      'Constellation restored',
      'Every station is transmitting. Your courier made it home.',
      'Play again',
    ],
  }
  const [title, hint, label] = screens[run.phase]
  $('flight-status').textContent = title
  $('flight-hint').textContent = hint
  action.textContent = label
  action.hidden = !label
  pause.disabled = !['playing', 'paused'].includes(run.phase)
  pause.textContent = run.phase === 'paused' ? 'Resume' : 'Pause'
  pulse.disabled = run.phase !== 'playing' || run.energy < PULSE_COST
  $('pulse-charge').textContent =
    run.energy === PULSE_COST ? 'READY' : run.energy + ' / ' + PULSE_COST
  for (const button of dpad) button.disabled = run.phase !== 'playing'
}

function act() {
  initAudio()
  if (session) {
    if (run.phase === 'won') {
      leaveFlight()
      joinFlight(true)
      return
    }
    session.send('play')
    canvas.focus({ preventScroll: true })
    return
  }
  if (run.phase === 'cleared') run.enter(run.index + 1)
  else if (['over', 'won'].includes(run.phase)) {
    run = new DriftRun()
    run.phase = 'playing'
  } else run.phase = 'playing'
  pulseOnLanding = false
  held = pending = null
  announce('')
  sync()
  canvas.focus({ preventScroll: true })
}
action.onclick = () => {
  const resume = run.phase === 'paused'
  act()
  if (!resume) driftSound('start', 0)
}
function freeze() {
  if (run.phase !== 'playing') return
  if (session) {
    held = pending = null
    session.keys(0)
    session.send('pause')
    return
  }
  run.phase = 'paused'
  pulseOnLanding = false
  held = pending = null
  announce('Paused', 1200)
  sync()
}
pause.onclick = () => (run.phase === 'paused' ? act() : freeze())
window.addEventListener('blur', freeze)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) freeze()
})

function requestHop(direction, keepHeld = false) {
  if (run.phase !== 'playing') return
  if (session) {
    session.keys(hopBits[direction])
    if (!keepHeld) session.keys(0)
  } else if (!run.hop(direction)) pending = direction
}
for (const button of dpad)
  button.onclick = () => {
    requestHop(button.dataset.hop)
    canvas.focus({ preventScroll: true })
  }
function firePulse() {
  if (session) {
    const mask = hopBits[keys[held]] || 0
    session.keys(mask | 16)
    session.keys(mask)
    return
  }
  if (run.jump && run.phase === 'playing' && run.energy === PULSE_COST) {
    pulseOnLanding = true
    return
  }
  if (!run.pulse()) return
  announce('Pulse released')
  sync()
}
pulse.onclick = () => {
  firePulse()
  canvas.focus({ preventScroll: true })
}
window.addEventListener('keydown', (event) => {
  if (event.metaKey || event.altKey || event.ctrlKey) return
  if (event.code === 'Escape' && gameConsole.classList.contains('is-expanded')) {
    event.preventDefault()
    if (!event.repeat) toggleScreen()
    return
  }
  if (event.code === 'Escape' || event.code === 'KeyP') {
    if (!event.repeat) pause.click()
    return
  }
  if (run.phase !== 'playing') return
  if (keys[event.code]) {
    event.preventDefault()
    if (!event.repeat) {
      held = event.code
      requestHop(keys[event.code], true)
    }
  } else if (event.code === 'Space' && !event.target.closest('button,a')) {
    event.preventDefault()
    if (!event.repeat) firePulse()
  }
})
window.addEventListener('keyup', (event) => {
  if (held === event.code) {
    held = null
    session?.keys(0)
  }
})
canvas.addEventListener('pointerdown', (event) => {
  if (run.phase !== 'playing') return
  const rect = canvas.getBoundingClientRect()
  const target = scene.pick(event.clientX - rect.left, event.clientY - rect.top)
  if (!target || !run.tile(target.x, target.y)) return
  const courier = run.couriers[session?.seat ?? 0]
  const from = courier.jump?.to.exit || courier.jump?.to || courier.tile
  for (const [name, [dx, dy]] of Object.entries(directions)) {
    if (target.x === from.x + dx && target.y === from.y + dy) {
      requestHop(name)
      return
    }
  }
  announce('Tap one tile diagonally', 900)
})

function setInviteInAddress(joined) {
  const url = new URL(location.href)
  if (joined) url.searchParams.set('lan', 'coop')
  else url.searchParams.delete('lan')
  history.replaceState(null, '', url)
}

function leaveFlight(message = '') {
  session?.close()
  session = null
  setInviteInAddress(false)
  run = new DriftRun()
  best = Number(read('best', 0)) || 0
  held = pending = null
  pulseOnLanding = false
  lastHUD = ''
  announce('')
  $('lan-message').textContent = message
  sync()
}

async function joinFlight(fresh) {
  if (session) return
  const cabinet = new Cabinet(
    0,
    'lumen',
    (state) => {
      if (session !== cabinet) return
      const phase = state.phase === 'finished' ? 'won' : state.phase
      if (phase !== run.phase) {
        held = pending = null
        if (phase === 'playing') canvas.focus({ preventScroll: true })
      }
      applyFlight(run, state.flight)
      run.phase = phase
      run.events.push(...state.events)
      if (state.notice) $('lan-message').textContent = state.notice
      else if (phase === 'playing') $('lan-message').textContent = ''
      sync()
    },
    (status) => {
      if (session !== cabinet) return
      if (status === 'disconnected') {
        run.phase = 'reconnecting'
        held = pending = null
        sync()
        return
      }
      const messages = {
        full: 'Both seats are taken. Try again when that flight ends.',
        replaced: 'Your seat is open in another tab.',
        expired: 'The previous flight ended. Choose Fly together to start again.',
        updated: 'The host was updated. Reload this page to rejoin.',
        'partner-left': 'Your partner left the flight. You can start another together.',
      }
      leaveFlight(messages[status] || 'The co-op flight ended.')
    },
    fresh,
  )
  session = cabinet
  run = new DriftRun(2)
  run.phase = 'connecting'
  best = Number(read('coop-best', 0)) || 0
  lastHUD = ''
  $('lan-message').textContent = ''
  setInviteInAddress(true)
  sync()
  try {
    const response = await fetch('/arcade/info', {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) throw Error()
    const info = await response.json()
    if (session !== cabinet) return
    if (!info.lumenInvite) {
      leaveFlight('Restart the arcade host with npm start to enable Lumen Drift co-op.')
      return
    }
    cabinet.open()
  } catch {
    if (session === cabinet)
      leaveFlight('Open the network address printed by npm start on the host computer.')
  }
}

$('fly-together').onclick = () => {
  initAudio()
  joinFlight(true)
}
$('leave-flight').onclick = () => leaveFlight()
for (const link of document.querySelectorAll('a[href="/"]')) {
  link.addEventListener('click', (event) => {
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) session?.close()
  })
}
$('copy-invite').onclick = async () => {
  const field = $('lumen-invite')
  field.select()
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(field.value)
    else if (!document.execCommand('copy')) throw Error()
    $('lan-message').textContent = 'Invite copied.'
  } catch {
    $('lan-message').textContent = 'Select and copy the invite link.'
  }
}
if (new URLSearchParams(location.search).get('lan') === 'coop') joinFlight(false)

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000))
  lastFrame = now
  if (!session && run.phase === 'playing') {
    run.step(dt)
    if (pulseOnLanding && !run.jump) {
      pulseOnLanding = false
      firePulse()
    }
    if (run.phase !== 'playing') {
      pending = held = null
      announce(
        {
          cleared: 'Sector online',
          won: 'Constellation restored',
          recover: 'Suit lost',
          over: 'Signal lost',
        }[run.phase],
      )
      action.hidden = false
      action.focus({ preventScroll: true })
    } else if (!run.jump && (pending || held)) {
      run.hop(pending || keys[held])
      pending = null
    }
  }
  for (const event of run.events.splice(0)) {
    driftSound(event, run.combo)
    if (session && event === 'hit') announce('Courier recovered at the dock')
    if (event === 'warning') announce('Meteor incoming', 1050)
    if (event === 'gate') announce('Gate transit', 850)
    if (event === 'light' && run.energy === PULSE_COST && run.combo === PULSE_COST)
      announce('Pulse ready · Space')
    if (event === 'light' && run.lit === run.tiles.size)
      announce('All relays lit · Return to dock', 2200)
  }
  if (now >= calloutUntil && $('flight-callout').textContent) $('flight-callout').textContent = ''
  sync()
  scene.draw(run, ['ready', 'cleared', 'won'].includes(run.phase) ? now / 1000 : run.elapsed)
  requestAnimationFrame(frame)
}
sync()
requestAnimationFrame(frame)
