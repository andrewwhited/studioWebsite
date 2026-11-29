/**
 * What is under the nav: light or dark?
 *
 * One verdict per photograph, not per pixel. Each image gets a single
 * brightness, the average of the whole frame, so the nav holds one colour
 * for as long as it is over that photo and only changes when it crosses into
 * or out of it. Reading individual pixels made it flicker inside photos as
 * bright and dark patches scrolled past.
 *
 * For a point on screen, walk the elements beneath it (topmost first) and
 * take the first answer:
 *   - an <img>, or an element with a CSS background-image: that image's
 *     average brightness
 *   - an element with a non-transparent background colour: that colour
 * Images are fetched once per URL, at 96px wide, with CORS (cdn.sanity.io
 * allows it). Until an image has loaded, or if it can't be read, the point
 * falls through to the background colour beneath it.
 */

const cache = new Map<string, number | 'loading' | 'failed'>()

function smallUrl(src: string): string {
  try {
    const u = new URL(src, location.href)
    if (u.hostname === 'cdn.sanity.io') {
      u.searchParams.set('w', '96')
      u.searchParams.delete('h')
      u.searchParams.set('auto', 'format')
    }
    return u.href
  } catch {
    return src
  }
}

function luminance(r: number, g: number, b: number): number {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/** Average luminance (0–1) of the whole image, or null while unknown. */
function imageLuminance(src: string, onReady: () => void): number | null {
  const key = smallUrl(src)
  const hit = cache.get(key)
  if (typeof hit === 'number') return hit
  if (hit) return null // loading or failed
  cache.set(key, 'loading')
  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.onload = () => {
    try {
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('no 2d context')
      ctx.drawImage(img, 0, 0)
      // Throws if the image is cross-origin without CORS.
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
      let sum = 0, n = 0
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) continue // transparent cut-outs don't count
        sum += luminance(data[i], data[i + 1], data[i + 2])
        n++
      }
      cache.set(key, n ? sum / n : 'failed')
      onReady()
    } catch {
      cache.set(key, 'failed')
    }
  }
  img.onerror = () => cache.set(key, 'failed')
  img.src = key
  return null
}

function colourLuminance(css: string): number | null {
  const m = css.match(/rgba?\(([^)]+)\)/)
  if (!m) return null
  const [r, g, b, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number)
  return a < 0.5 ? null : luminance(r, g, b)
}

/** Luminance under a point, skipping anything inside `ignore`. */
function luminanceAt(x: number, y: number, ignore: Element[], onReady: () => void): number {
  for (const el of document.elementsFromPoint(x, y)) {
    if (ignore.some(i => i.contains(el))) continue
    const cs = getComputedStyle(el)

    if (el instanceof HTMLImageElement && el.currentSrc) {
      const l = imageLuminance(el.currentSrc, onReady)
      if (l != null) return l
    }
    const bg = cs.backgroundImage.match(/url\(["']?([^"')]+)["']?\)/)
    if (bg) {
      const l = imageLuminance(bg[1], onReady)
      if (l != null) return l
    }
    const c = colourLuminance(cs.backgroundColor)
    if (c != null) return c
  }
  return 1 // nothing found: assume the cream page
}

// Mid-grey (~0.18 luminance) is where light and near-black text have equal
// contrast. The buffer around it means a photo has to be clearly dark to turn
// the nav light, and clearly light to turn it back; anything in between keeps
// the current colour, so near-grey photos never make it flicker.
const TO_LIGHT_BELOW = 0.13
const TO_DARK_ABOVE = 0.25

/**
 * Should this nav element be light? Samples three points across its middle
 * (so a word straddling a photo edge goes with the majority), then applies
 * the buffer against its current state.
 */
export function isOverDark(
  el: HTMLElement | null, wasLight: boolean, ignore: Element[], onReady: () => void,
): boolean {
  if (!el) return false
  const r = el.getBoundingClientRect()
  if (r.width === 0) return false // hidden at this breakpoint
  const y = r.top + r.height / 2
  const xs = [r.left + r.width * 0.15, r.left + r.width / 2, r.left + r.width * 0.85]
  const avg = xs.reduce((sum, x) => sum + luminanceAt(x, y, ignore, onReady), 0) / xs.length
  return wasLight ? avg <= TO_DARK_ABOVE : avg < TO_LIGHT_BELOW
}
