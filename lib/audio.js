/**
 * Audio Engine for StackRecall Pro.
 * Provides resilient, low-latency synthesized micro-tones with safe AudioContext reuse,
 * automatic resumption on user gestures (required on iOS Safari / Android Chrome),
 * and error trapping to prevent crashes in restricted environments.
 */

let sharedAudioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioContextClass();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch (e) {
    return null;
  }
}

/**
 * Call inside a user click/tap handler (e.g., launching a sprint) so mobile browsers
 * allow synthesized chimes later from timer callbacks.
 */
export function unlockAudio() {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch (e) {
    // Non-fatal in restricted environments
  }
}

/**
 * Ascending harmonic chime for sprint and gap pause completion.
 * Frequencies: C5 (523.25Hz), E5 (659.25Hz), G5 (783.99Hz)
 */
export function playChime() {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const startTime = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99];

    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime + i * 0.12);

      gain.gain.setValueAtTime(0.12, startTime + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + i * 0.12 + 1.2);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime + i * 0.12);
      osc.stop(startTime + i * 0.12 + 1.25);
    });
  } catch (e) {
    // Audio errors are non-fatal
  }
}

/**
 * Resonant memory stack confirmation sound.
 * Frequencies: A4 (440Hz), C#5 (554.37Hz), E5 (659.25Hz)
 */
export function playStackSound() {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const startTime = ctx.currentTime;
    const freqs = [440, 554.37, 659.25];

    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime + i * 0.08);

      gain.gain.setValueAtTime(0.1, startTime + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + i * 0.08 + 0.8);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime + i * 0.08);
      osc.stop(startTime + i * 0.08 + 0.85);
    });
  } catch (e) {
    // Audio errors are non-fatal
  }
}
