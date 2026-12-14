let audioContext: AudioContext | null = null

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AudioCtor =
    window.AudioContext ??
    (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtor) return null
  if (!audioContext) {
    audioContext = new AudioCtor()
  }
  return audioContext
}

/** Must be called from a user gesture at least once on iOS. */
export async function unlockAudio(): Promise<void> {
  const ctx = getContext()
  if (!ctx) return
  if (ctx.state === 'suspended') {
    try {
      await ctx.resume()
    } catch {
      // Autoplay policy can still refuse; the next gesture will retry.
    }
  }
}

function tone(ctx: AudioContext, frequency: number, startsAt: number, duration: number, gainValue: number) {
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(frequency, startsAt)
  oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.985, startsAt + duration)
  gain.gain.setValueAtTime(0.0001, startsAt)
  gain.gain.exponentialRampToValueAtTime(gainValue, startsAt + 0.018)
  gain.gain.exponentialRampToValueAtTime(0.0001, startsAt + duration)
  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(startsAt)
  oscillator.stop(startsAt + duration + 0.02)
}

export function playRestComplete(): void {
  const ctx = getContext()
  if (!ctx) return
  void unlockAudio().then(() => {
    const start = ctx.currentTime + 0.02
    tone(ctx, 784, start, 0.16, 0.16)
    tone(ctx, 1046, start + 0.2, 0.16, 0.18)
    tone(ctx, 1318, start + 0.42, 0.32, 0.2)
  })
}

export function playSetLogged(): void {
  const ctx = getContext()
  if (!ctx) return
  void unlockAudio().then(() => {
    const start = ctx.currentTime + 0.01
    tone(ctx, 660, start, 0.07, 0.055)
    tone(ctx, 990, start + 0.075, 0.09, 0.05)
  })
}

export function playCountdownTick(): void {
  const ctx = getContext()
  if (!ctx) return
  void unlockAudio().then(() => {
    tone(ctx, 880, ctx.currentTime + 0.01, 0.06, 0.05)
  })
}

export function vibrate(pattern: number | number[] = 30): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return
  try {
    navigator.vibrate(pattern)
  } catch {
    // Vibration is a progressive enhancement.
  }
}
