import './prologue.css'
import { icon } from '../interface'
import { loadArt, paintFrame } from './frames'
import soundtrack from './one-year.mp3'
import { duration, frameAt } from './story'

const resume =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4v16l14-8z"/></svg>'

export function playPrologue(company: string, portrait: MediaQueryList, signal: AbortSignal) {
  const film = document.createElement('section')
  film.id = 'prologue'
  film.ariaLabel = '序章 · 中关谷 · 2024—2025'
  film.innerHTML = `
    <div class="opening-frame">
      <canvas width="1920" height="960" aria-hidden="true"></canvas>
      <div class="opening-location"></div>
      <div class="opening-sign" hidden><strong></strong><small>中关谷　·　2025 年 6 月</small></div>
      <p aria-live="polite"></p>
    </div>
    <nav aria-label="剧情播放">
      <button type="button" class="opening-pause" aria-label="暂停剧情">${icon('pause')}</button>
      <button type="button" class="opening-mute" aria-label="静音">${icon('volume')}</button>
      <button type="button" class="opening-skip">跳过剧情 ${icon('advance')}</button>
    </nav>`
  document.body.append(film)
  const canvas = film.querySelector('canvas')!
  const p = canvas.getContext('2d', { alpha: false })!
  const caption = film.querySelector('p')!
  const location = film.querySelector<HTMLElement>('.opening-location')!
  const sign = film.querySelector<HTMLElement>('.opening-sign')!
  sign.querySelector('strong')!.textContent = company
  const mute = film.querySelector<HTMLButtonElement>('.opening-mute')!
  const pause = film.querySelector<HTMLButtonElement>('.opening-pause')!
  const skip = film.querySelector<HTMLButtonElement>('.opening-skip')!
  const art = loadArt()
  const audio = new Audio(soundtrack)
  film.append(audio)
  const events = new AbortController()
  const options = { signal: events.signal }

  return new Promise<void>((resolve) => {
    let frame = 0
    let elapsed = 0
    let previous = performance.now()
    let stalled = 0
    let silent = false
    let paused = false

    function finish() {
      events.abort()
      signal.removeEventListener('abort', finish)
      cancelAnimationFrame(frame)
      audio.pause()
      film.remove()
      resolve()
    }

    function render() {
      const state = frameAt(elapsed)
      paintFrame(p, art, state, company)
      canvas.style.opacity = String(state.brightness)
      if (caption.textContent !== state.caption) caption.textContent = state.caption
      if (location.textContent !== state.location) location.textContent = state.location
      location.style.opacity = canvas.style.opacity
      sign.hidden = state.title === 0
      sign.style.opacity = String(state.title * state.brightness)
    }

    function draw(now: number) {
      // Follow the mix, but keep playing with subtitles if audio is blocked or stalls.
      const dt = Math.max(0, now - previous) / 1000
      previous = now
      stalled = audio.currentTime === elapsed ? stalled + dt : 0
      if (!silent && (audio.error || stalled > 3)) {
        audio.pause()
        silent = true
      }
      elapsed = silent ? elapsed + dt : audio.currentTime
      if (elapsed >= duration || audio.ended) return finish()
      render()
      frame = requestAnimationFrame(draw)
    }

    function syncPlayback() {
      cancelAnimationFrame(frame)
      if (paused || portrait.matches || document.hidden) {
        audio.pause()
        return
      }
      previous = performance.now()
      stalled = 0
      if (!silent)
        void audio.play().catch((error) => {
          if (error.name !== 'AbortError') silent = true
        })
      frame = requestAnimationFrame(draw)
    }

    mute.onclick = () => {
      audio.muted = !audio.muted
      mute.ariaLabel = audio.muted ? '取消静音' : '静音'
      mute.innerHTML = icon(audio.muted ? 'silent' : 'volume')
    }
    pause.onclick = () => {
      paused = !paused
      pause.ariaLabel = paused ? '继续播放' : '暂停剧情'
      pause.innerHTML = paused ? resume : icon('pause')
      syncPlayback()
    }
    skip.onclick = finish
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') finish()
      },
      options,
    )
    portrait.addEventListener('change', syncPlayback, options)
    document.addEventListener('visibilitychange', syncPlayback, options)
    signal.addEventListener('abort', finish, { once: true })
    render()
    syncPlayback()
  })
}
