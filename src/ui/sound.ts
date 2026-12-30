import type { Action, GameState, Hex, HexId } from '../engine/types'

// Every sound is made in the browser from noise and simple tones, so there are no audio files.

const MUTED_KEY = 'mistwood-muted'
const VOLUME = 0.8

/** What the background should sound like. */
export interface Ambience {
  isNearFire: boolean
  isFinalStretch: boolean
}

interface Audio {
  context: AudioContext
  master: GainNode
  /** Two seconds of white noise. */
  noise: AudioBuffer
}

let audio: Audio | null = null
let ambience: Ambience | null = null
let muted = localStorage.getItem(MUTED_KEY) === 'yes'

export const isMuted = () => muted

export function setMuted(value: boolean): void {
  muted = value
  localStorage.setItem(MUTED_KEY, value ? 'yes' : 'no')
  if (audio) audio.master.gain.setTargetAtTime(value ? 0 : VOLUME, audio.context.currentTime, 0.05)
}

/** Browsers only allow sound after a click, so this is first called when a game starts. */
function start(): Audio {
  if (audio) return audio
  const context = new AudioContext()
  const master = context.createGain()
  master.gain.value = muted ? 0 : VOLUME
  master.connect(context.destination)
  const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  audio = { context, master, noise }
  // After a refresh, the browser waits for a click before it allows sound.
  document.addEventListener('pointerdown', () => void context.resume())
  document.addEventListener('visibilitychange', () => void (document.hidden ? context.suspend() : context.resume()))
  return audio
}

/** A gain node that swells to `volume` and fades out again. */
function envelope({ context, master }: Audio, at: number, attack: number, duration: number, volume: number): GainNode {
  const gain = context.createGain()
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(volume, at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
  gain.connect(master)
  return gain
}

interface Sound {
  /** Seconds from now. */
  delay?: number
  duration: number
  volume: number
  attack?: number
  /** In Hz: at the start, and at the end if it changes. */
  from: number
  to?: number
}

function tone({ delay = 0, duration, volume, attack = 0.005, from, to = from, shape = 'sine' }: Sound & { shape?: OscillatorType }): void {
  const a = start()
  const at = a.context.currentTime + delay
  const oscillator = a.context.createOscillator()
  oscillator.type = shape
  oscillator.frequency.setValueAtTime(from, at)
  oscillator.frequency.exponentialRampToValueAtTime(to, at + duration)
  oscillator.connect(envelope(a, at, attack, duration, volume))
  oscillator.start(at)
  oscillator.stop(at + duration)
}

function hiss({ delay = 0, duration, volume, attack = 0.005, from, to = from, sharpness = 1 }: Sound & { sharpness?: number }): void {
  const a = start()
  const at = a.context.currentTime + delay
  const source = a.context.createBufferSource()
  source.buffer = a.noise
  source.loop = true
  const filter = a.context.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = sharpness
  filter.frequency.setValueAtTime(from, at)
  filter.frequency.exponentialRampToValueAtTime(to, at + duration)
  source.connect(filter).connect(envelope(a, at, attack, duration, volume))
  source.start(at, Math.random())
  source.stop(at + duration)
}

const chime = (notes: number[], gap: number, volume: number) =>
  notes.forEach((from, i) => tone({ from, delay: i * gap, duration: 1.1, volume, shape: 'triangle' }))

/** One soft step; what it sounds like depends on the ground. */
function footstep(terrain: Hex['terrain']): void {
  if (terrain === 'meadow') {
    hiss({ duration: 0.2, volume: 0.13, attack: 0.05, from: 1100, to: 600 })
  } else if (terrain === 'cliff') {
    hiss({ duration: 0.08, volume: 0.2, from: 1900, to: 1300, sharpness: 2 })
    tone({ duration: 0.09, volume: 0.14, from: 150, to: 90 })
  } else {
    hiss({ duration: 0.45, volume: 0.2, attack: 0.05, from: 1300, to: 400, sharpness: 0.8 })
  }
}

/** Plays one sound for an action that took the game from one state to the next, so they never pile up. */
export function playActionSound(before: GameState, action: Action, after: GameState): void {
  if (muted) return
  if (after.winner !== null) return chime([392, 523, 659, 784], 0.22, 0.13)
  if (after.visited.length > before.visited.length) return chime([392, 587], 0.3, 0.08)
  switch (action.type) {
    case 'playCard':
    case 'takeBack':
      return hiss({ duration: 0.12, volume: 0.1, attack: 0.03, from: 2200, to: 3000 })
    case 'move': {
      footstep(before.hexes[action.to].terrain)
      const isLifting = (Object.keys(after.hexes) as HexId[]).some((id) => after.hexes[id].revealed !== before.hexes[id].revealed)
      if (isLifting) hiss({ delay: 0.2, duration: 1.4, volume: 0.05, attack: 0.6, from: 350, to: 700 })
      return
    }
    case 'breakBarrier':
      hiss({ duration: 0.3, volume: 0.25, attack: 0.02, from: 600, to: 220 })
      return tone({ duration: 0.4, volume: 0.22, from: 100, to: 50 })
    case 'claim':
      return chime([523, 784], 0.15, 0.09)
    case 'buy':
    case 'takeCard':
      return chime([880], 0, 0.06)
  }
}

// Background: wind, crackling and slow music.

const TICK_MS = 125
/** Chords in Hz. The final stretch moves a little faster through brighter ones. */
const CALM = { seconds: 8, chords: [[110, 164.8, 220, 261.6], [87.3, 174.6, 220, 261.6], [98, 146.8, 196, 246.9], [82.4, 164.8, 196, 246.9]] }
const TENSE = { seconds: 6, chords: [[130.8, 196, 261.6, 329.6], [98, 196, 246.9, 293.7], [110, 220, 261.6, 329.6], [87.3, 174.6, 261.6, 349.2]] }

let stopBackground: (() => void) | null = null

function startBackground(): () => void {
  const { context, master, noise } = start()
  const wind = context.createBufferSource()
  wind.buffer = noise
  wind.loop = true
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 420
  // A very slow wave makes the wind rise and fall.
  const gusts = context.createOscillator()
  gusts.frequency.value = 0.09
  const gustDepth = context.createGain()
  gustDepth.gain.value = 0.02
  const windGain = context.createGain()
  windGain.gain.value = 0.045
  gusts.connect(gustDepth).connect(windGain.gain)
  wind.connect(filter).connect(windGain).connect(master)
  wind.start()
  gusts.start()

  let nextChord = 0
  let nextBeat = 0
  let chord = 0
  const timer = setInterval(() => {
    if (muted || ambience === null || context.state !== 'running') return
    const now = context.currentTime
    const { seconds, chords } = ambience.isFinalStretch ? TENSE : CALM
    // Don't let a long, calm chord delay the change of music.
    if (now >= nextChord || nextChord - now > seconds) {
      const notes = chords[chord++ % chords.length]
      for (const from of notes) tone({ from, duration: seconds * 1.25, attack: seconds * 0.3, volume: 0.03, shape: 'triangle' })
      // Two plucked notes per chord, always at the same moments, so the music stays calm.
      tone({ delay: seconds * 0.25, from: notes[2] * 2, duration: 2, volume: 0.028 })
      tone({ delay: seconds * 0.625, from: notes[1] * 2, duration: 2, volume: 0.028 })
      nextChord = now + seconds
    }
    if (ambience.isFinalStretch && now >= nextBeat) {
      tone({ duration: 0.3, volume: 0.13, from: 70, to: 45 })
      nextBeat = now + 1.5
    }
    if (ambience.isNearFire && Math.random() < 0.15) {
      hiss({ duration: 0.04, volume: 0.05 + Math.random() * 0.07, from: 900 + Math.random() * 1200 })
    }
  }, TICK_MS)

  return () => {
    clearInterval(timer)
    wind.stop()
    gusts.stop()
  }
}

/** Changes the background, or stops it with null. */
export function setAmbience(next: Ambience | null): void {
  ambience = next
  if (next !== null) stopBackground ??= startBackground()
  else {
    stopBackground?.()
    stopBackground = null
  }
}
