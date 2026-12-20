import { useEffect, useRef, useState } from 'react'
import { fetchGameScores, submitGameScore } from '../lib/api.js'
import './HorseRunnerGame.css'

// A small Chrome-dino-style runner, on brand: a horse gallops over the
// ground, SPACE (or a tap) jumps over barrels and rocks, and floating
// saddles are worth bonus points. Pure canvas, no image assets, no deps.
// Scores can be submitted to a monthly top-five board (/api/game-scores).

const W = 640
const H = 200
const GROUND_Y = 158
const GRAVITY = 0.62
const JUMP_VELOCITY = -11.2
const HORSE_X = 64
const HORSE_W = 46
const HORSE_H = 34
const START_SPEED = 4.6
const MAX_SPEED = 11
const HIGH_SCORE_KEY = 'bnx-runner-highscore'
const NAME_KEY = 'bnx-runner-name'

function loadName() {
  try {
    return localStorage.getItem(NAME_KEY) || ''
  } catch {
    return ''
  }
}

function loadHighScore() {
  try {
    return Number(localStorage.getItem(HIGH_SCORE_KEY)) || 0
  } catch {
    return 0
  }
}

function saveHighScore(value) {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(Math.floor(value)))
  } catch {
    // localStorage unavailable (private mode, etc.) — score just won't persist
  }
}

function makeObstacle(x, speed) {
  const type = Math.random() < 0.5 ? 'barrel' : 'rock'
  const height = type === 'barrel' ? 36 : 22 + Math.random() * 10
  const width = type === 'barrel' ? 30 : 26 + Math.random() * 14
  return { x, width, height, type, passed: false }
}

function makeSaddle(x) {
  const height = 30 + Math.random() * 40
  return { x, y: GROUND_Y - height, width: 26, height: 16, collected: false }
}

const BODY = '#EAE0CF'
const MANE = '#C6952E'
const BRASS_BRIGHT = '#EAC26A'
const OUTLINE = '#120c08'

// Horse silhouette built from a few clean, simple pictogram-style shapes
// (body oval, neck/head wedge, ear, mane strokes, tail) rather than one
// intricate path — much more reliable to keep readable as "a horse" at
// small sizes. Local space: hooves sit at y=32; horse spans x:[-14,50].
function drawHorse(ctx, x, y, legPhase, jumping) {
  ctx.save()
  ctx.translate(x + 6, y + 2)

  // tail — a tapered curl off the back of the body
  ctx.fillStyle = MANE
  ctx.beginPath()
  ctx.moveTo(0, 8)
  ctx.quadraticCurveTo(-10, 10, -13, 20)
  ctx.quadraticCurveTo(-14, 26, -9, 30)
  ctx.quadraticCurveTo(-10, 21, -4, 16)
  ctx.quadraticCurveTo(1, 13, 4, 12)
  ctx.closePath()
  ctx.fill()

  // body — a flatter, more horizontal oval
  ctx.fillStyle = BODY
  ctx.beginPath()
  ctx.ellipse(11, 17, 17, 7.5, -0.05, 0, Math.PI * 2)
  ctx.fill()

  // neck — drawn as a thick rounded STROKE rather than a filled
  // polygon. A stroke with a round cap can't self-intersect into a
  // bad shape the way a hand-authored polygon can, so this is the
  // reliable way to get a clean, correctly-proportioned neck.
  const neckBase = { x: 20, y: 13 } // shoulder
  const neckTip = { x: 42, y: -8 } // poll
  ctx.strokeStyle = BODY
  ctx.lineWidth = 10
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(neckBase.x, neckBase.y)
  ctx.lineTo(neckTip.x, neckTip.y)
  ctx.stroke()

  // head — a small rotated oval at the end of the neck, plus a
  // triangular snout and one ear. Ovals and triangles can't go wrong
  // the way a multi-point polygon can.
  ctx.fillStyle = BODY
  ctx.beginPath()
  ctx.ellipse(46, -12, 8.5, 6, 0.6, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(51, -9)
  ctx.lineTo(59, -7)
  ctx.lineTo(50, -3)
  ctx.closePath()
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(42, -17)
  ctx.lineTo(44, -25)
  ctx.lineTo(47, -16)
  ctx.closePath()
  ctx.fill()

  // mane — a few short brass strokes along the crest of the neck
  ctx.strokeStyle = MANE
  ctx.lineWidth = 3
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (let t = 0.3; t <= 0.85; t += 0.28) {
    const px = neckBase.x + (neckTip.x - neckBase.x) * t
    const py = neckBase.y + (neckTip.y - neckBase.y) * t
    ctx.moveTo(px, py)
    ctx.lineTo(px - 5, py - 5)
  }
  ctx.stroke()

  // legs — 2-frame gallop, tucked while airborne
  ctx.strokeStyle = BODY
  ctx.lineWidth = 4.5
  ctx.lineCap = 'round'
  const hip = 0
  const chest = 20
  if (jumping) {
    ctx.beginPath()
    ctx.moveTo(hip, 20)
    ctx.quadraticCurveTo(hip - 6, 26, hip - 4, 30)
    ctx.moveTo(chest, 20)
    ctx.quadraticCurveTo(chest + 6, 26, chest + 4, 30)
    ctx.stroke()
  } else if (legPhase === 0) {
    ctx.beginPath()
    ctx.moveTo(hip, 20)
    ctx.lineTo(hip - 9, 32)
    ctx.moveTo(hip + 7, 21)
    ctx.lineTo(hip + 4, 32)
    ctx.moveTo(chest, 20)
    ctx.lineTo(chest - 6, 32)
    ctx.moveTo(chest + 8, 19)
    ctx.lineTo(chest + 14, 30)
    ctx.stroke()
  } else {
    ctx.beginPath()
    ctx.moveTo(hip, 20)
    ctx.lineTo(hip + 5, 32)
    ctx.moveTo(hip + 7, 21)
    ctx.lineTo(hip - 2, 30)
    ctx.moveTo(chest, 20)
    ctx.lineTo(chest + 9, 30)
    ctx.moveTo(chest + 8, 19)
    ctx.lineTo(chest + 1, 32)
    ctx.stroke()
  }
  ctx.restore()
}

function drawObstacle(ctx, obstacle) {
  const baseY = GROUND_Y
  ctx.save()
  ctx.fillStyle = 'rgba(0,0,0,0.35)'
  ctx.beginPath()
  ctx.ellipse(obstacle.x + obstacle.width / 2, baseY + 4, obstacle.width * 0.55, 4, 0, 0, Math.PI * 2)
  ctx.fill()

  if (obstacle.type === 'barrel') {
    const h = obstacle.height
    const w = obstacle.width
    const top = baseY - h
    // staved body, bulging slightly at the middle
    ctx.fillStyle = '#A16B3A'
    ctx.strokeStyle = OUTLINE
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(obstacle.x + 3, top)
    ctx.quadraticCurveTo(obstacle.x - 3, top + h / 2, obstacle.x + 3, baseY)
    ctx.lineTo(obstacle.x + w - 3, baseY)
    ctx.quadraticCurveTo(obstacle.x + w + 3, top + h / 2, obstacle.x + w - 3, top)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    // stave lines
    ctx.strokeStyle = 'rgba(34,25,18,0.25)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ;[0.33, 0.5, 0.67].forEach((t) => {
      ctx.moveTo(obstacle.x + w * t, top + 2)
      ctx.lineTo(obstacle.x + w * t, baseY - 2)
    })
    ctx.stroke()
    // brass hoops
    ctx.fillStyle = MANE
    ;[0.18, 0.5, 0.82].forEach((t) => {
      ctx.fillRect(obstacle.x - 1 + (t === 0.5 ? -1 : 1), top + h * t - 1.5, w + (t === 0.5 ? 2 : -2), 3)
    })
    // lid
    ctx.fillStyle = '#8F5D33'
    ctx.strokeStyle = OUTLINE
    ctx.beginPath()
    ctx.ellipse(obstacle.x + w / 2, top, (w - 6) / 2, 3, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  } else {
    const w = obstacle.width
    const h = obstacle.height
    const grad = ctx.createLinearGradient(obstacle.x, baseY - h, obstacle.x, baseY)
    grad.addColorStop(0, '#8A7360')
    grad.addColorStop(1, '#5C4A3A')
    ctx.fillStyle = grad
    ctx.strokeStyle = OUTLINE
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(obstacle.x, baseY)
    ctx.bezierCurveTo(obstacle.x - 2, baseY - h * 0.5, obstacle.x + w * 0.15, baseY - h, obstacle.x + w * 0.45, baseY - h)
    ctx.bezierCurveTo(obstacle.x + w * 0.8, baseY - h * 1.05, obstacle.x + w + 2, baseY - h * 0.5, obstacle.x + w, baseY)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    // a couple of facet lines for a faceted-rock look
    ctx.strokeStyle = 'rgba(34,25,18,0.25)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(obstacle.x + w * 0.35, baseY - h * 0.75)
    ctx.lineTo(obstacle.x + w * 0.3, baseY - 2)
    ctx.moveTo(obstacle.x + w * 0.6, baseY - h * 0.85)
    ctx.lineTo(obstacle.x + w * 0.68, baseY - 4)
    ctx.stroke()
  }
  ctx.restore()
}

function drawSaddle(ctx, saddle, bob) {
  ctx.save()
  ctx.translate(saddle.x, saddle.y + bob)

  ctx.fillStyle = 'rgba(0,0,0,0.3)'
  ctx.beginPath()
  ctx.ellipse(13, 24, 12, 3, 0, 0, Math.PI * 2)
  ctx.fill()

  // skirt/seat
  ctx.fillStyle = MANE
  ctx.strokeStyle = OUTLINE
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(-2, 10)
  ctx.bezierCurveTo(-3, 2, 4, -3, 13, -2)
  ctx.bezierCurveTo(23, -3, 30, 2, 28, 10)
  ctx.bezierCurveTo(30, 16, 22, 19, 13, 18)
  ctx.bezierCurveTo(4, 19, -4, 16, -2, 10)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // cantle (raised back)
  ctx.fillStyle = '#A3721F'
  ctx.beginPath()
  ctx.ellipse(24, 3, 4.5, 6, -0.3, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // horn (front)
  ctx.fillStyle = '#A3721F'
  ctx.beginPath()
  ctx.arc(1, 2, 3.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // stitch detail
  ctx.strokeStyle = 'rgba(34,25,18,0.4)'
  ctx.lineWidth = 1
  ctx.setLineDash([1.5, 2])
  ctx.beginPath()
  ctx.moveTo(2, 12)
  ctx.quadraticCurveTo(13, 16, 24, 12)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.restore()
}

export default function HorseRunnerGame() {
  const canvasRef = useRef(null)
  const containerRef = useRef(null)
  const [status, setStatus] = useState('idle') // idle | playing | over
  const [focused, setFocused] = useState(false)
  const scoreRef = useRef(0)
  const displayScoreRef = useRef({ score: 0, best: loadHighScore() })
  const [finalScore, setFinalScore] = useState(0)
  const [board, setBoard] = useState(null)
  const [name, setName] = useState(loadName)
  const [submitState, setSubmitState] = useState('idle') // idle | sending | done | error

  useEffect(() => {
    let cancelled = false
    fetchGameScores()
      .then((d) => { if (!cancelled) setBoard(d.scores) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  async function handleSubmitScore(e) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed || submitState === 'sending') return
    setSubmitState('sending')
    try {
      localStorage.setItem(NAME_KEY, trimmed)
    } catch {
      // name just won't be remembered
    }
    try {
      await submitGameScore({ name: trimmed, score: finalScore })
      setSubmitState('done')
      const d = await fetchGameScores()
      setBoard(d.scores)
    } catch {
      setSubmitState('error')
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let phase = 'idle' // idle | playing | over — mirrors `status`, but readable synchronously during a resize

    // The game logic and drawing code all live in a fixed 640x200 logical
    // space. To fill whatever width the footer actually gives us (instead
    // of a small fixed 640px box) without blurring, we keep that logical
    // space but stretch the canvas's pixel buffer + a context transform to
    // match the container's real on-screen width at full device resolution.
    function syncCanvasSize() {
      const displayWidth = containerRef.current?.clientWidth || W
      const displayHeight = displayWidth * (H / W)
      const dpr = window.devicePixelRatio || 1
      canvas.style.width = `${displayWidth}px`
      canvas.style.height = `${displayHeight}px`
      // Assigning canvas.width/height clears the pixel buffer and resets the
      // transform, so anything already drawn (e.g. the idle screen) needs
      // repainting afterwards — ResizeObserver fires once right after
      // observe() even with no real size change, so this runs on mount too.
      canvas.width = Math.round(displayWidth * dpr)
      canvas.height = Math.round(displayHeight * dpr)
      const scale = (displayWidth / W) * dpr
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      if (phase === 'idle') drawIdle()
      else if (phase === 'over') drawGameOver()
    }


    const state = {
      horseY: GROUND_Y - HORSE_H,
      velocity: 0,
      jumping: false,
      speed: START_SPEED,
      obstacles: [],
      saddles: [],
      distSinceObstacle: 0,
      distSinceSaddle: 0,
      legPhase: 0,
      legTimer: 0,
      running: false,
      lastTime: 0,
      hillOffset: 0,
      bobTimer: 0,
      dust: [],
      floaters: [],
    }
    let rafId = null
    let visible = true

    const STARS = Array.from({ length: 26 }, (_, i) => ({
      x: (i * 97.3) % W,
      y: 8 + ((i * 53.7) % 70),
      r: i % 5 === 0 ? 1.3 : 0.8,
      a: 0.25 + ((i * 37) % 50) / 100,
    }))

    function drawSky() {
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y)
      sky.addColorStop(0, '#120C08')
      sky.addColorStop(0.55, '#2B1A0F')
      sky.addColorStop(1, '#6A3F1B')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, W, GROUND_Y + 2)
      STARS.forEach((st) => {
        ctx.fillStyle = 'rgba(234, 224, 207, ' + st.a + ')'
        ctx.beginPath()
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2)
        ctx.fill()
      })
      const glow = ctx.createRadialGradient(480, 112, 4, 480, 112, 110)
      glow.addColorStop(0, 'rgba(234, 194, 106, 0.55)')
      glow.addColorStop(1, 'rgba(234, 194, 106, 0)')
      ctx.fillStyle = glow
      ctx.fillRect(360, 0, 240, GROUND_Y + 2)
      const sun = ctx.createLinearGradient(0, 88, 0, 136)
      sun.addColorStop(0, BRASS_BRIGHT)
      sun.addColorStop(1, '#C6952E')
      ctx.fillStyle = sun
      ctx.beginPath()
      ctx.arc(480, 112, 24, 0, Math.PI * 2)
      ctx.fill()
    }

    function drawHills(offset) {
      // two parallax ridgelines, drifting slowly behind the action
      const ridges = [
        { y: GROUND_Y - 34, amp: 10, period: 220, color: 'rgba(30, 18, 10, 0.55)', speed: 0.25 },
        { y: GROUND_Y - 20, amp: 14, period: 160, color: 'rgba(18, 12, 8, 0.85)', speed: 0.5 },
      ]
      ridges.forEach((ridge) => {
        ctx.fillStyle = ridge.color
        ctx.beginPath()
        ctx.moveTo(0, GROUND_Y + 2)
        const shift = (offset * ridge.speed) % ridge.period
        for (let px = -shift; px <= W + ridge.period; px += ridge.period / 2) {
          const dip = px % ridge.period < ridge.period / 2 ? -ridge.amp : ridge.amp * 0.3
          ctx.quadraticCurveTo(px + ridge.period / 4, ridge.y + dip, px + ridge.period / 2, ridge.y)
        }
        ctx.lineTo(W, GROUND_Y + 2)
        ctx.closePath()
        ctx.fill()
      })
    }

    function drawGround(offset = 0) {
      drawSky()
      drawHills(offset)
      // ground band
      const grad = ctx.createLinearGradient(0, GROUND_Y, 0, H)
      grad.addColorStop(0, '#2A1B10')
      grad.addColorStop(1, '#120C08')
      ctx.fillStyle = grad
      ctx.fillRect(0, GROUND_Y + 2, W, H - GROUND_Y - 2)
      // stitched trail line
      ctx.strokeStyle = 'rgba(234, 194, 106, 0.75)'
      ctx.lineWidth = 2
      ctx.setLineDash([10, 8])
      ctx.lineDashOffset = -offset
      ctx.beginPath()
      ctx.moveTo(0, GROUND_Y + 4)
      ctx.lineTo(W, GROUND_Y + 4)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.lineDashOffset = 0
    }

    function drawHud() {
      ctx.font = '12px "JetBrains Mono", monospace'
      ctx.textAlign = 'right'
      const score = String(Math.floor(displayScoreRef.current.score)).padStart(5, '0')
      const best = String(Math.floor(displayScoreRef.current.best)).padStart(5, '0')
      ctx.fillStyle = 'rgba(234, 224, 207, 0.6)'
      ctx.fillText('BEST ' + best, W - 112, 22)
      ctx.fillStyle = BRASS_BRIGHT
      ctx.fillText('SCORE ' + score, W - 14, 22)
      ctx.textAlign = 'left'

      state.floaters.forEach((f) => {
        ctx.globalAlpha = Math.max(0, f.life / 40)
        ctx.fillStyle = BRASS_BRIGHT
        ctx.font = '600 13px "JetBrains Mono", monospace'
        ctx.fillText(f.text, f.x, f.y)
      })
      ctx.globalAlpha = 1
    }

    function drawIdle() {
      ctx.clearRect(0, 0, W, H)
      drawGround()
      drawHorse(ctx, HORSE_X, GROUND_Y - HORSE_H, 0, false)
      drawHud()
      ctx.fillStyle = BODY
      ctx.font = '600 32px "Jost", sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('Press SPACE to ride', W / 2 - 40, H / 2 - 14)
      ctx.font = '13px "JetBrains Mono", monospace'
      ctx.fillStyle = BRASS_BRIGHT
      ctx.fillText('JUMP BARRELS · COLLECT SADDLES', W / 2 - 40, H / 2 + 12)
      ctx.textAlign = 'left'
    }

    function drawGameOver() {
      drawGround()
      ctx.fillStyle = 'rgba(18, 12, 8, 0.74)'
      ctx.fillRect(0, 0, W, H)
      ctx.fillStyle = BODY
      ctx.font = '600 40px "Jost", sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('Whoa there.', W / 2, H / 2 - 8)
      ctx.font = '13px "JetBrains Mono", monospace'
      ctx.fillStyle = BRASS_BRIGHT
      ctx.fillText('PRESS SPACE OR TAP TO RIDE AGAIN', W / 2, H / 2 + 20)
      ctx.textAlign = 'left'
      drawHud()
    }

    function resetRun() {
      state.horseY = GROUND_Y - HORSE_H
      state.velocity = 0
      state.jumping = false
      state.speed = START_SPEED
      state.obstacles = []
      state.saddles = []
      state.dust = []
      state.floaters = []
      state.distSinceObstacle = 0
      state.distSinceSaddle = 160
      scoreRef.current = 0
      displayScoreRef.current.score = 0
    }

    function jump() {
      if (!state.jumping) {
        state.velocity = JUMP_VELOCITY
        state.jumping = true
      }
    }

    function startRun() {
      resetRun()
      state.running = true
      phase = 'playing'
      setStatus('playing')
      state.lastTime = performance.now()
      rafId = requestAnimationFrame(loop)
    }

    function endRun() {
      state.running = false
      phase = 'over'
      if (scoreRef.current > displayScoreRef.current.best) {
        displayScoreRef.current.best = scoreRef.current
        saveHighScore(scoreRef.current)
      }
      setFinalScore(Math.floor(scoreRef.current))
      setSubmitState('idle')
      setStatus('over')
      state.floaters = []
      drawGameOver()
    }

    function handleAction() {
      if (state.running) {
        jump()
      } else {
        startRun()
      }
    }

    function loop(now) {
      if (!state.running) return
      const dt = Math.min((now - state.lastTime) / 16.6667, 2.2)
      state.lastTime = now

      state.speed = Math.min(MAX_SPEED, state.speed + 0.0009 * dt)
      scoreRef.current += dt * 0.28
      displayScoreRef.current.score = scoreRef.current
      state.hillOffset += state.speed * dt
      state.bobTimer += dt

      state.velocity += GRAVITY * dt
      state.horseY += state.velocity * dt
      if (state.horseY >= GROUND_Y - HORSE_H) {
        state.horseY = GROUND_Y - HORSE_H
        state.velocity = 0
        state.jumping = false
      }

      state.legTimer += dt
      if (state.legTimer > 6) {
        state.legTimer = 0
        state.legPhase = state.legPhase === 0 ? 1 : 0
      }

      state.distSinceObstacle += state.speed * dt
      const obstacleGap = 260 - state.speed * 8 + Math.random() * 140
      if (state.distSinceObstacle > Math.max(140, obstacleGap)) {
        state.distSinceObstacle = 0
        state.obstacles.push(makeObstacle(W + 20, state.speed))
      }

      state.distSinceSaddle += state.speed * dt
      if (state.distSinceSaddle > 340 + Math.random() * 220) {
        state.distSinceSaddle = 0
        state.saddles.push(makeSaddle(W + 20))
      }

      const horseBox = { x: HORSE_X + 6, y: state.horseY + 4, w: HORSE_W - 14, h: HORSE_H - 6 }

      for (const obstacle of state.obstacles) {
        obstacle.x -= state.speed * dt
        const obBox = {
          x: obstacle.x + 3,
          y: GROUND_Y - obstacle.height,
          w: obstacle.width - 6,
          h: obstacle.height,
        }
        if (
          horseBox.x < obBox.x + obBox.w &&
          horseBox.x + horseBox.w > obBox.x &&
          horseBox.y < obBox.y + obBox.h &&
          horseBox.y + horseBox.h > obBox.y
        ) {
          endRun()
          return
        }
      }
      state.obstacles = state.obstacles.filter((o) => o.x + o.width > -10)

      for (const saddle of state.saddles) {
        saddle.x -= state.speed * dt
        if (
          !saddle.collected &&
          horseBox.x < saddle.x + saddle.width &&
          horseBox.x + horseBox.w > saddle.x &&
          horseBox.y < saddle.y + saddle.height &&
          horseBox.y + horseBox.h > saddle.y
        ) {
          saddle.collected = true
          scoreRef.current += 25
          state.floaters.push({ x: saddle.x, y: saddle.y - 4, text: '+25', life: 40 })
        }
      }
      state.saddles = state.saddles.filter((s) => !s.collected && s.x + s.width > -10)

      if (!state.jumping && Math.random() < 0.35 * dt) {
        state.dust.push({ x: HORSE_X + 2, y: GROUND_Y + 1, r: 1.5 + Math.random() * 1.5, life: 22, vy: -0.25 - Math.random() * 0.25 })
      }
      state.dust.forEach((d) => {
        d.x -= state.speed * 0.6 * dt
        d.y += d.vy * dt
        d.r += 0.12 * dt
        d.life -= dt
      })
      state.dust = state.dust.filter((d) => d.life > 0)
      state.floaters.forEach((f) => {
        f.y -= 0.6 * dt
        f.life -= dt
      })
      state.floaters = state.floaters.filter((f) => f.life > 0)

      ctx.clearRect(0, 0, W, H)
      drawGround(state.hillOffset)
      state.dust.forEach((d) => {
        ctx.fillStyle = 'rgba(198, 160, 110, ' + (d.life / 22) * 0.4 + ')'
        ctx.beginPath()
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
        ctx.fill()
      })
      const bob = Math.sin(state.bobTimer * 0.1) * 3
      state.obstacles.forEach((o) => drawObstacle(ctx, o))
      state.saddles.forEach((s) => drawSaddle(ctx, s, bob))
      drawHorse(ctx, HORSE_X, state.horseY, state.legPhase, state.jumping)
      drawHud()

      if (visible) rafId = requestAnimationFrame(loop)
    }

    syncCanvasSize()
    const resizeObserver = new ResizeObserver(() => syncCanvasSize())
    if (containerRef.current) resizeObserver.observe(containerRef.current)

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible && state.running && rafId === null) {
          state.lastTime = performance.now()
          rafId = requestAnimationFrame(loop)
        }
      },
      { threshold: 0.1 },
    )
    io.observe(canvas)

    function onVisibilityChange() {
      visible = document.visibilityState === 'visible'
      if (visible && state.running) {
        state.lastTime = performance.now()
        rafId = requestAnimationFrame(loop)
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    canvas._bnxHandleAction = handleAction

    return () => {
      state.running = false
      if (rafId) cancelAnimationFrame(rafId)
      io.disconnect()
      resizeObserver.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  useEffect(() => {
    function onKeyDown(e) {
      if (!focused) return
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault()
        canvasRef.current?._bnxHandleAction?.()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [focused])

  function handlePress() {
    containerRef.current?.focus()
    canvasRef.current?._bnxHandleAction?.()
  }

  const showSubmit = status === 'over' && finalScore > 0 && board !== null && submitState !== 'done'
  const month = new Date().toLocaleString('en', { month: 'long', timeZone: 'UTC' })

  return (
    <div className="bnx-runner">
      <div className="bnx-runner__head">
        <span className="bnx-runner__label">Take five — race the horse home</span>
        <span className="bnx-runner__keys">
          <kbd>Space</kbd> or tap to jump
        </span>
      </div>
      <div
        ref={containerRef}
        className={`bnx-runner__stage ${focused ? 'is-focused' : ''}`}
        tabIndex={0}
        role="button"
        aria-label="Horse runner game — press space or tap to jump"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onClick={handlePress}
        onKeyDown={(e) => {
          if (e.code === 'Enter') handlePress()
        }}
      >
        <canvas ref={canvasRef} width={W} height={H} className="bnx-runner__canvas" />
      </div>
      <div className="bnx-runner__below">
        <div className="bnx-runner__panel">
          {showSubmit ? (
            <form className="bnx-runner__submit" onSubmit={handleSubmitScore}>
              <label htmlFor="bnx-runner-name">Enter the {month} top five with {finalScore}</label>
              <div className="bnx-runner__submit-row">
                <input
                  id="bnx-runner-name"
                  type="text"
                  maxLength={20}
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <button type="submit" disabled={!name.trim() || submitState === 'sending'}>
                  {submitState === 'sending' ? 'Saving…' : 'Submit'}
                </button>
              </div>
              {submitState === 'error' && <div className="bnx-runner__submit-error">Couldn’t save your score — try again.</div>}
            </form>
          ) : (
            <div className="bnx-runner__how">
              <div className="bnx-runner__how-title">
                {submitState === 'done' ? 'Score saved' : 'How to play'}
              </div>
              {submitState === 'done' ? (
                <p>You’re on the board. Beat it again — the top five resets every month.</p>
              ) : (
                <ul>
                  <li>Jump barrels and rocks.</li>
                  <li>Grab floating saddles for +25.</li>
                  <li>Post a score to join the monthly top five.</li>
                </ul>
              )}
            </div>
          )}
        </div>
        {board !== null && (
          <div className="bnx-runner__board">
            <div className="bnx-runner__board-title">Top scorers · {month}</div>
            {board.length === 0 ? (
              <div className="bnx-runner__board-empty">No scores yet this month — be the first.</div>
            ) : (
              <ol>
                {board.map((s, i) => (
                  <li key={`${s.name}-${i}`}>
                    <span className="bnx-runner__rank">{i + 1}</span>
                    <span className="bnx-runner__name">{s.name}</span>
                    <span className="bnx-runner__score">{s.score}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
