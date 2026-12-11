/*
  Desk sounds, synthesized with the Web Audio API. There are no audio files: every sound is a few oscillators and
  shaped noise. Nothing plays until the visitor switches sound on.
*/
export type Cue = 'tick' | 'slide' | 'whirr' | 'clunk' | 'static' | 'paper' | 'down' | 'tap';

export function createSound() {
  let ctx: AudioContext | null = null, master: GainNode | null = null, room: GainNode | null = null, on = false;
  let white: AudioBuffer | null = null, brown: AudioBuffer | null = null;

  function ensure() {
    if (ctx) return ctx;
    const AC: typeof AudioContext = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const length = ctx.sampleRate * 2;
    white = ctx.createBuffer(1, length, ctx.sampleRate); brown = ctx.createBuffer(1, length, ctx.sampleRate);
    const w = white.getChannelData(0), b = brown.getChannelData(0); let acc = 0;
    for (let i = 0; i < length; i++) { w[i] = Math.random() * 2 - 1; acc = (acc + 0.02 * w[i]) / 1.02; b[i] = acc * 3.5; }
    // the room: ventilation rumble from the hangar and a faint mains hum, both barely there
    room = ctx.createGain(); room.gain.value = 0; room.connect(master);
    const air = ctx.createBufferSource(); air.buffer = brown; air.loop = true;
    const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 220;
    const airGain = ctx.createGain(); airGain.gain.value = 0.5; air.connect(low).connect(airGain).connect(room); air.start();
    for (const [f, g] of [[50, 0.012], [100, 0.006]] as const) { const o = ctx.createOscillator(); o.frequency.value = f; const og = ctx.createGain(); og.gain.value = g; o.connect(og).connect(room); o.start(); }
    return ctx;
  }
  function noise(buffer: AudioBuffer | null, type: BiquadFilterType, from: number, to: number, duration: number, gain: number, delay = 0, q = 1) {
    if (!ctx || !master || !buffer) return;
    const t = ctx.currentTime + delay, src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + duration);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.02, duration * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(f).connect(g).connect(master); src.start(t, Math.random()); src.stop(t + duration + 0.05);
  }
  function tone(type: OscillatorType, from: number, to: number, duration: number, gain: number, delay = 0) {
    if (!ctx || !master) return;
    const t = ctx.currentTime + delay, o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + duration);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    o.connect(g).connect(master); o.start(t); o.stop(t + duration + 0.05);
  }
  const cues: Record<Cue, () => void> = {
    tick: () => tone('sine', 1500, 1100, 0.03, 0.035),
    tap: () => { tone('sine', 220, 120, 0.09, 0.12); noise(white, 'highpass', 2500, 2000, 0.025, 0.05); },
    slide: () => noise(white, 'bandpass', 900, 2400, 0.22, 0.07, 0, 1.4),                       // plastic leaving the rack
    whirr: () => { tone('sawtooth', 70, 150, 0.9, 0.018); noise(white, 'bandpass', 500, 1500, 0.9, 0.02, 0, 3); },   // the reader spinning up
    clunk: () => { tone('sine', 110, 48, 0.16, 0.32); noise(white, 'highpass', 1800, 1500, 0.035, 0.14); noise(white, 'highpass', 2600, 2200, 0.025, 0.07, 0.11); },
    static: () => noise(white, 'bandpass', 3200, 2400, 0.3, 0.05, 0, 0.6),
    paper: () => { noise(white, 'bandpass', 1400, 4200, 0.32, 0.06, 0, 0.9); noise(white, 'bandpass', 3000, 1800, 0.16, 0.04, 0.2, 0.9); },
    down: () => { tone('sine', 150, 70, 0.1, 0.14); noise(white, 'bandpass', 2400, 1200, 0.14, 0.04, 0, 0.9); },
  };

  return {
    get on() { return on; },
    /** Must be called from a click or key press: browsers only start audio on a gesture. */
    set(value: boolean) {
      on = value;
      const c = ensure(); if (!c || !master || !room) return;
      if (value && c.state === 'suspended') c.resume();
      const t = c.currentTime;
      master.gain.cancelScheduledValues(t); master.gain.setTargetAtTime(value ? 0.8 : 0, t, 0.08);
      room.gain.cancelScheduledValues(t); room.gain.setTargetAtTime(value ? 0.16 : 0, t, 0.6);
      if (value) cues.tap();
    },
    play(cue: Cue) { if (on && ctx && ctx.state === 'running') cues[cue]?.(); },
    dispose() { ctx?.close().catch(() => {}); ctx = null; },
  };
}
