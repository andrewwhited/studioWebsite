#!/usr/bin/env node
// Screenshots pages for /crit with the installed Google Chrome, no npm deps.
// Usage: node screenshot.mjs <outDir> <baseUrl> <name=path> [<name=path> ...]
// Per page and width it writes <name>-<width>-fold.png (first screen) and
// <name>-<width>-full.png (whole page, scrolled first so lazy images load).

import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [outDir, baseUrl, ...pages] = process.argv.slice(2)
if (!outDir || !baseUrl || pages.length === 0) {
  console.error('usage: node screenshot.mjs <outDir> <baseUrl> <name=path> ...')
  process.exit(1)
}
const WIDTHS = [
  { w: 1440, h: 900, mobile: false },
  { w: 390, h: 844, mobile: true },
]
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const PORT = 9333
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

mkdirSync(outDir, { recursive: true })
const profile = mkdtempSync(join(tmpdir(), 'crit-chrome-'))
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' })

let ws, nextId = 0
const pending = new Map()
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++nextId
  pending.set(id, { resolve, reject })
  ws.send(JSON.stringify({ id, method, params }))
})
const evaluate = async (expression) =>
  (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value

try {
  let target
  for (let i = 0; i < 50 && !target; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
      target = list.find((t) => t.type === 'page')
    } catch { await sleep(200) }
  }
  if (!target) throw new Error('Chrome did not start')
  ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((r) => ws.addEventListener('open', r))
  ws.addEventListener('message', (e) => {
    const msg = JSON.parse(e.data)
    const p = pending.get(msg.id)
    if (!p) return
    pending.delete(msg.id)
    msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result)
  })
  await send('Page.enable')

  for (const spec of pages) {
    const [name, path] = spec.split('=')
    for (const { w, h, mobile } of WIDTHS) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile })
      await send('Page.navigate', { url: new URL(path, baseUrl).href })
      await sleep(2500)
      if (await evaluate('location.href.startsWith("chrome-error")')) {
        throw new Error(`${path} did not load from ${baseUrl}. Is the dev server running and reachable from this shell?`)
      }
      await evaluate('document.fonts.ready.then(() => true)')
      // Hide the Next.js dev badge; it is not part of the design.
      await evaluate(`(() => { const s = document.createElement('style');
        s.textContent = 'nextjs-portal { display: none !important; }';
        document.head.appendChild(s); return true })()`)
      const fold = await send('Page.captureScreenshot', { format: 'png' })
      writeFileSync(join(outDir, `${name}-${w}-fold.png`), Buffer.from(fold.data, 'base64'))
      // Scroll through so lazy images load, then back to the top.
      await evaluate(`(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += ${h} / 2) {
          window.scrollTo(0, y); await new Promise(r => setTimeout(r, 250))
        }
        window.scrollTo(0, 0); await new Promise(r => setTimeout(r, 800)); return true
      })()`)
      const height = await evaluate('document.documentElement.scrollHeight')
      const full = await send('Page.captureScreenshot', {
        format: 'png', captureBeyondViewport: true,
        clip: { x: 0, y: 0, width: w, height, scale: 1 },
      })
      writeFileSync(join(outDir, `${name}-${w}-full.png`), Buffer.from(full.data, 'base64'))
      console.log(`${name} @${w}: ${height}px`)
    }
  }
} finally {
  ws?.close()
  chrome.kill()
}
