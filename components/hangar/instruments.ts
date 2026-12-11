// The flight instruments on the office wall: an attitude indicator, an altimeter and a heading indicator.
// The plate, bezels and screws are baked geometry. This draws the three dial faces onto one transparent canvas
// that sits just in front of the plate, and "flies" them from the visitor's pointer: left and right bank the
// aircraft, up and down pitch it, the heading turns with the bank and the altimeter winds with the pitch.
import * as T from 'three';

const W = 600, H = 800, S = 312.5;                         // canvas size, and pixels per scene unit (the plate is 1.92 x 2.56)
const AT = { x: W / 2, y: H / 2 - 0.64 * S, r: 0.588 * S };
const AL = { x: W / 2 - 0.47 * S, y: H / 2 + 0.70 * S, r: 0.388 * S };
const HD = { x: W / 2 + 0.47 * S, y: H / 2 + 0.70 * S, r: 0.388 * S };
const INK = '#d9d5c6', DIM = '#8f8c80', FACE = '#0b0c0d';
const DEG = Math.PI / 180;
const FONT = (px: number) => `700 ${px}px Arial, Helvetica, sans-serif`;

export function createInstruments() {
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace; texture.flipY = false; texture.anisotropy = 4;
  const state = { roll: 0, pitch: 0, heading: 0, alt: 0, spin: 0 };
  let drawn = { roll: 99, pitch: 99, heading: 99, alt: -1 }, levelAt = -1e9, from = { heading: 0, alt: 0 };

  function dial(g: { x: number; y: number; r: number }, body: () => void) {
    ctx.save(); ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2); ctx.clip(); ctx.translate(g.x, g.y);
    body();
    // the glass: light falls from the shelf strip above, and the rim shades the face
    const shade = ctx.createRadialGradient(0, -g.r * 0.25, g.r * 0.35, 0, 0, g.r); shade.addColorStop(0, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,.5)');
    ctx.fillStyle = shade; ctx.fillRect(-g.r, -g.r, g.r * 2, g.r * 2);
    const glint = ctx.createLinearGradient(-g.r, -g.r, g.r * 0.4, g.r * 0.6); glint.addColorStop(0, 'rgba(255,240,215,.16)'); glint.addColorStop(0.45, 'rgba(255,240,215,.03)'); glint.addColorStop(1, 'rgba(255,240,215,0)');
    ctx.fillStyle = glint; ctx.fillRect(-g.r, -g.r, g.r * 2, g.r * 2);
    ctx.restore();
  }
  function ticks(r: number, count: number, long: (i: number) => number, width: (i: number) => number, color = INK) {
    ctx.strokeStyle = color;
    for (let i = 0; i < count; i++) {
      const a = i / count * Math.PI * 2 - Math.PI / 2, l = long(i); if (!l) continue;
      ctx.lineWidth = width(i); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a) * (r - l), Math.sin(a) * (r - l)); ctx.stroke();
    }
  }
  function needle(angle: number, length: number, width: number, tail = 0) {
    ctx.save(); ctx.rotate(angle); ctx.fillStyle = INK; ctx.beginPath();
    ctx.moveTo(-width / 2, tail); ctx.lineTo(-width / 2, -length + width); ctx.lineTo(0, -length); ctx.lineTo(width / 2, -length + width); ctx.lineTo(width / 2, tail); ctx.closePath(); ctx.fill(); ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    // attitude indicator
    dial(AT, () => {
      const r = AT.r, px = r / 34;                               // pixels per degree of pitch
      ctx.save(); ctx.rotate(-(state.roll + state.spin) * DEG); ctx.translate(0, state.pitch * px);
      const sky = ctx.createLinearGradient(0, -r * 2, 0, 0); sky.addColorStop(0, '#173a63'); sky.addColorStop(1, '#3f7fb5');
      ctx.fillStyle = sky; ctx.fillRect(-r * 3, -r * 3, r * 6, r * 3);
      const ground = ctx.createLinearGradient(0, 0, 0, r * 2); ground.addColorStop(0, '#7a5330'); ground.addColorStop(1, '#3d2613');
      ctx.fillStyle = ground; ctx.fillRect(-r * 3, 0, r * 6, r * 3);
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-r * 3, 0); ctx.lineTo(r * 3, 0); ctx.stroke();
      ctx.lineWidth = 2; ctx.fillStyle = INK; ctx.font = FONT(r * 0.085); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let d = -30; d <= 30; d += 5) {
        if (!d) continue; const half = d % 10 ? r * 0.09 : r * 0.2;
        ctx.beginPath(); ctx.moveTo(-half, -d * px); ctx.lineTo(half, -d * px); ctx.stroke();
        if (d % 10 === 0) { ctx.fillText(String(Math.abs(d)), -half - r * 0.09, -d * px); ctx.fillText(String(Math.abs(d)), half + r * 0.09, -d * px); }
      }
      ctx.restore();
      // bank scale turns with the horizon, the pointer stays with the aircraft
      ctx.save(); ctx.rotate(-(state.roll + state.spin) * DEG); ctx.strokeStyle = INK;
      for (const d of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) {
        const a = (d - 90) * DEG, l = d % 30 === 0 ? r * 0.12 : r * 0.07; ctx.lineWidth = d % 30 === 0 ? 3 : 2;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97); ctx.lineTo(Math.cos(a) * (r * 0.97 - l), Math.sin(a) * (r * 0.97 - l)); ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#e8a628'; ctx.beginPath(); ctx.moveTo(0, -r * 0.83); ctx.lineTo(-r * 0.055, -r * 0.72); ctx.lineTo(r * 0.055, -r * 0.72); ctx.closePath(); ctx.fill();
      // the little aircraft, fixed to the case
      ctx.strokeStyle = '#e8a628'; ctx.lineWidth = r * 0.045; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(-r * 0.62, 0); ctx.lineTo(-r * 0.24, 0); ctx.lineTo(-r * 0.12, r * 0.1); ctx.moveTo(r * 0.62, 0); ctx.lineTo(r * 0.24, 0); ctx.lineTo(r * 0.12, r * 0.1); ctx.stroke();
      ctx.fillStyle = '#e8a628'; ctx.beginPath(); ctx.arc(0, 0, r * 0.035, 0, Math.PI * 2); ctx.fill();
    });
    // altimeter: the long hand reads hundreds of feet, the short hand thousands
    dial(AL, () => {
      const r = AL.r; ctx.fillStyle = FACE; ctx.fillRect(-r, -r, r * 2, r * 2);
      ticks(r * 0.95, 50, i => (i % 5 ? r * 0.07 : r * 0.14), i => (i % 5 ? 1.5 : 3));
      ctx.fillStyle = INK; ctx.font = FONT(r * 0.2); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let n = 0; n < 10; n++) { const a = n / 10 * Math.PI * 2 - Math.PI / 2; ctx.fillText(String(n), Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66 + 1); }
      ctx.fillStyle = DIM; ctx.font = FONT(r * 0.1); ctx.fillText('ALT', 0, -r * 0.3); ctx.fillText('100 FT', 0, r * 0.32);
      needle(state.alt / 10000 * Math.PI * 2, r * 0.5, r * 0.085);
      needle(state.alt / 1000 * Math.PI * 2, r * 0.84, r * 0.05, r * 0.16);
      ctx.fillStyle = '#2a2b2c'; ctx.beginPath(); ctx.arc(0, 0, r * 0.075, 0, Math.PI * 2); ctx.fill();
    });
    // heading indicator: the card turns under a fixed aircraft
    dial(HD, () => {
      const r = HD.r; ctx.fillStyle = FACE; ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.save(); ctx.rotate(-state.heading * DEG);
      ticks(r * 0.95, 72, i => (i % 2 ? r * 0.07 : r * 0.13), i => (i % 6 ? 1.5 : 3));
      ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ['N', '3', '6', 'E', '12', '15', 'S', '21', '24', 'W', '30', '33'].forEach((t, i) => {
        ctx.save(); ctx.rotate(i * 30 * DEG); ctx.font = FONT(i % 3 ? r * 0.15 : r * 0.2); ctx.fillText(t, 0, -r * 0.66); ctx.restore();
      });
      ctx.restore();
      ctx.fillStyle = '#e8a628'; ctx.beginPath(); ctx.moveTo(0, -r * 0.97); ctx.lineTo(-r * 0.06, -r * 0.82); ctx.lineTo(r * 0.06, -r * 0.82); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = r * 0.035; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -r * 0.4); ctx.lineTo(0, r * 0.36); ctx.moveTo(-r * 0.34, -r * 0.02); ctx.lineTo(r * 0.34, -r * 0.02); ctx.moveTo(-r * 0.13, r * 0.3); ctx.lineTo(r * 0.13, r * 0.3); ctx.stroke();
    });
    texture.needsUpdate = true;
    drawn = { roll: state.roll + state.spin, pitch: state.pitch, heading: state.heading, alt: state.alt };
  }

  return {
    texture, state,
    /** x, y: where the pointer is, -1..1 from the centre of the view. still: no motion wanted. */
    update(now: number, dt: number, x: number, y: number, still: boolean) {
      const k = 1 - Math.exp(-3.2 * dt);
      const levelling = (now - levelAt) / 1400;                 // a press on the panel levels the wings and zeroes the dials
      if (still) { state.roll = 0; state.pitch = 0; state.spin = 0; }
      else if (levelling < 1) {
        const e = 1 - (1 - levelling) ** 3;
        state.roll += (0 - state.roll) * k; state.pitch += (0 - state.pitch) * k; state.spin = 360 * e;
        state.heading = from.heading * (1 - e); state.alt = from.alt * (1 - e);
      } else {
        state.spin = 0;
        state.roll += (x * 38 - state.roll) * k; state.pitch += (-y * 16 - state.pitch) * k;
        state.heading = (state.heading + state.roll * 0.55 * dt + 360) % 360;
        state.alt = Math.min(Math.max(state.alt + state.pitch * 34 * dt, 0), 9990);
      }
      const moved = Math.abs(state.roll + state.spin - drawn.roll) > 0.12 || Math.abs(state.pitch - drawn.pitch) > 0.06 || Math.abs(state.heading - drawn.heading) > 0.1 || Math.abs(state.alt - drawn.alt) > 1.5;
      if (moved) draw();
    },
    level(now: number) { levelAt = now; from = { heading: state.heading > 180 ? state.heading - 360 : state.heading, alt: state.alt }; },
    dispose() { texture.dispose(); },
  };
}
