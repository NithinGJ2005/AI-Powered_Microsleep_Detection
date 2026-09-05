// Web Audio API sound alert generator with multi-level drowsiness alerts

let audioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (AudioContextClass) {
      audioCtx = new AudioContextClass()
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume()
  }
  return audioCtx
}

let alarmInterval: ReturnType<typeof setInterval> | null = null
let lastLevel1SoundTime = 0
let lastLevel2SoundTime = 0

// Test alert button sound
export function playTestSound(volume: number = 0.8) {
  const ctx = getAudioContext()
  if (!ctx) return

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'sine'
  osc.frequency.setValueAtTime(880, ctx.currentTime)
  osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.25)

  gain.gain.setValueAtTime(Math.min(1, Math.max(0, volume)), ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start()
  osc.stop(ctx.currentTime + 0.3)
}

// Level 1: Mild drowsiness prompt chime (debounced to once every 4 seconds)
export function playMildDrowsyAlert(volume: number = 0.8) {
  const now = Date.now()
  if (now - lastLevel1SoundTime < 4000) return
  lastLevel1SoundTime = now

  const ctx = getAudioContext()
  if (!ctx) return

  const audioNow = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'sine'
  osc.frequency.setValueAtTime(523.25, audioNow) // C5
  osc.frequency.setValueAtTime(659.25, audioNow + 0.12) // E5

  gain.gain.setValueAtTime(Math.min(1, Math.max(0, volume)) * 0.5, audioNow)
  gain.gain.exponentialRampToValueAtTime(0.001, audioNow + 0.3)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(audioNow)
  osc.stop(audioNow + 0.3)
}

// Level 2: High drowsiness warning (debounced to once every 2.5 seconds)
export function playDrowsyAlert(volume: number = 0.8) {
  const now = Date.now()
  if (now - lastLevel2SoundTime < 2500) return
  lastLevel2SoundTime = now

  const ctx = getAudioContext()
  if (!ctx) return

  const audioNow = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'triangle'
  osc.frequency.setValueAtTime(587.33, audioNow) // D5
  osc.frequency.setValueAtTime(783.99, audioNow + 0.12) // G5
  osc.frequency.setValueAtTime(587.33, audioNow + 0.24) // D5

  gain.gain.setValueAtTime(Math.min(1, Math.max(0, volume)) * 0.75, audioNow)
  gain.gain.exponentialRampToValueAtTime(0.001, audioNow + 0.4)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(audioNow)
  osc.stop(audioNow + 0.4)
}

// Level 3: Urgent repeating microsleep alarm
export function startMicrosleepAlarm(volume: number = 0.8) {
  if (alarmInterval) return

  const pulse = () => {
    const ctx = getAudioContext()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(1046.5, now) // C6
    osc.frequency.setValueAtTime(1318.5, now + 0.08) // E6

    gain.gain.setValueAtTime(Math.min(1, Math.max(0, volume)), now)
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(now)
    osc.stop(now + 0.22)
  }

  pulse()
  alarmInterval = setInterval(pulse, 280)
}

// Stop alarm immediately
export function stopMicrosleepAlarm() {
  if (alarmInterval) {
    clearInterval(alarmInterval)
    alarmInterval = null
  }
}
