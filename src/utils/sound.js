/**
 * Lightweight Web Audio API sound effects for "กินได้มั้ย?"
 * Zero audio asset downloads — synthesized gently on user interaction.
 */

let sharedCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx) {
    sharedCtx = new Ctx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playTone(ctx, freq, startOffset, duration, gainPeak = 0.08, type = 'sine', endFreq = null) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSound(kind, enabled = true) {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (kind === 'ding') {
      // Soft happy marimba chime (C5 -> E5 -> G5)
      playTone(ctx, 523.25, 0, 0.14, 0.075, 'triangle');
      playTone(ctx, 659.25, 0.07, 0.16, 0.075, 'triangle');
      playTone(ctx, 783.99, 0.14, 0.24, 0.08, 'sine');
    } else if (kind === 'celebrate') {
      // Bright celebratory arpeggio (C5 -> E5 -> G5 -> C6)
      playTone(ctx, 523.25, 0, 0.14, 0.08, 'triangle');
      playTone(ctx, 659.25, 0.07, 0.14, 0.08, 'triangle');
      playTone(ctx, 783.99, 0.14, 0.16, 0.085, 'triangle');
      playTone(ctx, 1046.5, 0.21, 0.34, 0.09, 'sine');
    } else if (kind === 'meow') {
      // Cute gentle soft cat "mew~" pitch contour
      playTone(ctx, 620, 0, 0.11, 0.065, 'sine', 840);
      playTone(ctx, 840, 0.1, 0.18, 0.06, 'sine', 540);
    } else if (kind === 'pop') {
      // Tactile soft bubble pop
      playTone(ctx, 420, 0, 0.08, 0.06, 'sine', 660);
    }
  } catch {
    // Ignore Web Audio errors gracefully
  }
}
