/**
 * Draws the 1200×630 progress card with the Canvas 2D API. Always uses the
 * light notebook palette so shared images look the same in either theme.
 */
export interface ShareCardStats {
  streak: number
  solved: number
  split: { Easy: number; Medium: number; Hard: number }
  topTopics: string[]
  date: Date
}

export const CARD_WIDTH = 1200
export const CARD_HEIGHT = 630

const C = {
  paper: '#ffffff',
  grid: '#eef1f6',
  ink: '#14213d',
  graphite: '#5b6474',
  highlight: '#ffe45c',
  Easy: '#0d9488',
  Medium: '#ca8a04',
  Hard: '#e11d48',
}
const FONT = '"IBM Plex Sans", system-ui, sans-serif'
const PAD = 64

function font(weight: number, size: number) {
  return `${weight} ${size}px ${FONT}`
}

/** The Logo mark (see components/Logo.tsx), drawn at `size` px. */
function drawLogo(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 32, size / 32)
  ctx.fillStyle = C.ink
  ctx.beginPath()
  ctx.roundRect(2, 2, 28, 28, 7)
  ctx.fill()
  ctx.save()
  ctx.translate(16, 20)
  ctx.rotate((-4 * Math.PI) / 180)
  ctx.fillStyle = C.highlight
  ctx.beginPath()
  ctx.roundRect(-9, -3, 18, 6, 1.5)
  ctx.fill()
  ctx.restore()
  ctx.strokeStyle = C.paper
  ctx.lineWidth = 2.6
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke(new Path2D('M9 11.5l3 3 6-6.5'))
  ctx.stroke(new Path2D('M20.5 11.5H24'))
  ctx.restore()
}

/** Joins as many topics as fit in `maxWidth`. */
function fitTopics(ctx: CanvasRenderingContext2D, topics: string[], maxWidth: number): string {
  for (let n = topics.length; n > 0; n--) {
    const text = topics.slice(0, n).join(', ')
    if (ctx.measureText(text).width <= maxWidth) return text
  }
  return ''
}

export async function drawShareCard(canvas: HTMLCanvasElement, stats: ShareCardStats): Promise<void> {
  await Promise.all([document.fonts.load(font(700, 160)), document.fonts.load(font(400, 26))])
  canvas.width = CARD_WIDTH
  canvas.height = CARD_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')

  // Paper and grid
  ctx.fillStyle = C.paper
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)
  ctx.strokeStyle = C.grid
  ctx.lineWidth = 2
  for (let x = 0; x <= CARD_WIDTH; x += 40) ctx.strokeRect(x, -1, 0, CARD_HEIGHT + 2)
  for (let y = 0; y <= CARD_HEIGHT; y += 40) ctx.strokeRect(-1, y, CARD_WIDTH + 2, 0)

  // Header
  drawLogo(ctx, PAD, 56, 48)
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = C.ink
  ctx.font = font(600, 32)
  ctx.fillText('LeetTrack', PAD + 64, 92)
  ctx.textAlign = 'right'
  ctx.fillStyle = C.graphite
  ctx.font = font(400, 26)
  ctx.fillText(stats.date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }), CARD_WIDTH - PAD, 92)
  ctx.textAlign = 'left'

  // Streak, with a highlighter swipe under the number
  const baseline = 320
  const number = String(stats.streak)
  ctx.font = font(700, 160)
  const numberWidth = ctx.measureText(number).width
  ctx.save()
  ctx.translate(PAD - 12, baseline - 58)
  ctx.rotate((-1.5 * Math.PI) / 180)
  ctx.fillStyle = C.highlight
  ctx.globalAlpha = 0.9
  ctx.fillRect(0, 0, numberWidth + 24, 52)
  ctx.restore()
  ctx.fillStyle = C.ink
  ctx.fillText(number, PAD, baseline)
  ctx.fillStyle = C.graphite
  ctx.font = font(400, 52)
  ctx.fillText('day streak', PAD + numberWidth + 24, baseline)

  // Bottom row: solved, difficulty split, most practised topics
  const valueY = 520
  const labelY = 562
  ctx.fillStyle = C.ink
  ctx.font = font(700, 68)
  ctx.fillText(String(stats.solved), PAD, valueY)
  ctx.fillStyle = C.graphite
  ctx.font = font(400, 26)
  ctx.fillText('problems solved', PAD, labelY)

  let x = PAD + 300
  for (const d of ['Easy', 'Medium', 'Hard'] as const) {
    ctx.fillStyle = C[d]
    ctx.font = font(600, 44)
    ctx.fillText(String(stats.split[d]), x, valueY)
    ctx.fillStyle = C.graphite
    ctx.font = font(400, 26)
    ctx.fillText(d, x, labelY)
    x += 140
  }

  ctx.font = font(600, 26)
  const topics = fitTopics(ctx, stats.topTopics, CARD_WIDTH - PAD - (x + 20))
  if (topics) {
    ctx.textAlign = 'right'
    ctx.fillStyle = C.ink
    ctx.fillText(topics, CARD_WIDTH - PAD, labelY)
    ctx.fillStyle = C.graphite
    ctx.font = font(400, 26)
    ctx.fillText('Most practised', CARD_WIDTH - PAD, valueY)
    ctx.textAlign = 'left'
  }
}
