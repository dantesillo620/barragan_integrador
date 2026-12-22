/**
 * Formato: the outfeed of a flow wrapper. The film tube comes in from the far
 * end, a rotary jaw drum seals and cuts it, and three finished bags ride the
 * discharge belt, their gaps widening as the belt pulls them away. The
 * pointer's x sets the bag length, as a servo does without changing gears:
 * the new length leaves the jaws and passes bag by bag down the belt. The
 * slider is the longest bag, in mm.
 *
 * The pattern: a continuous input on chained springs, so the answer spreads
 * out from the jaws; a hit test on the stage's own x, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, run, seg,
  spring, stepS, mk, pointer, put, register, disposer, solid,
} = HL;

const MM = 2.5, LMIN = 36, LREST = 48, ABS = 72;       // bag lengths in world units; MM mm per unit
const W0 = 2, W1 = 30, H = 15, F = 5, ZF = 8;          // bag width, height, fin length and fin height
const J = 52, T0 = 8, CUT = 3;                         // jaw line, start of the tube, gap after the cut
const R = 11, ZC = H + 1 + R, YD0 = -3, YD1 = 33;       // jaw drum
// the belt carries the bags at fixed centres, spaced for the longest; shorter bags leave wider gaps
const CENTRES = [J + CUT + ABS / 2, J + CUT + ABS * 1.5 + 7, J + CUT + ABS * 2.5 + 18];
const XE = CENTRES[2] + ABS / 2 + 7;

/** One pack: far fin, pillow body, the long seal on top, near fin. x0 is where its far fin starts. */
function pack(P, front, x0, len, tube) {
  const out = [];
  const fin = (a) => {
    const [r, i] = rings(a, W0 + 2, a + F, W1 - 2, 1.2, 0.5);
    out.push([prism(P, front, r, i, ZF - 0.7, ZF + 0.7), "fin"]);
    const xm = a + F / 2;
    out.push([seg(P(xm - 1.2, W0 + 4, ZF + 0.7), P(xm - 1.2, W1 - 4, ZF + 0.7)) + seg(P(xm + 1.2, W0 + 4, ZF + 0.7), P(xm + 1.2, W1 - 4, ZF + 0.7)), "crimp"]);
  };
  if (!tube) fin(x0);
  const b0 = tube ? x0 : x0 + F, b1 = x0 + len - F;
  // a pillow: the top is narrower than the foot, pinched towards the fins
  const pinch = tube ? 0 : 4, foot = rrect(b0, W0, b1, W1, tube ? 3 : 6, 4);
  const top = rrect(b0 + pinch, W0 + 2, b1 - pinch, W1 - 2, tube ? 2 : 5, 4);
  const inner = rrect(b0 + pinch + 1.4, W0 + 3.4, b1 - pinch - 1.4, W1 - 3.4, tube ? 1 : 3.6, 4);
  out.push([{ sil: poly(hull(ringAt(P, foot, 0).concat(ringAt(P, top, H)))), crease: open(ringAt(P, run(inner, front), H)) }, "body"]);
  // the long seal, folded flat along the top
  out.push([seg(P(b0 + pinch + 4, 16, H), P(b1 - pinch - 4, 16, H)), "crimp"]);
  fin(x0 + len - F);
  return out;
}

/** Paths for a pack, drawn into a fixed set of elements so a redraw only rewrites d. */
function packEls(g) {
  const els = [];
  const self = {
    body: null,
    write(parts) {
      parts.forEach(([p, kind], k) => {
        if (!els[k]) els[k] = kind === "crimp" ? { line: mk("path", { class: "nf lo" }, g) } : solid(g);
        if (kind === "crimp") els[k].line.setAttribute("d", p);
        else put(els[k], p);
        if (kind === "body") self.body = els[k];
      });
    },
  };
  return self;
}

/** The jaw drum, lying across the belt: its hull, its near face, and the sealing bar on top. */
function drum(P) {
  const ring = (y, r) => Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2; return P(J + r * Math.cos(a), y, ZC + r * Math.sin(a)); });
  const bar = [-0.16, 0.16].flatMap((a) => [YD0 + 1, YD1 - 1].flatMap((y) => [P(J + R * Math.sin(a), y, ZC + R * Math.cos(a)), P(J + (R + 2.6) * Math.sin(a), y, ZC + (R + 2.6) * Math.cos(a))]));
  return { sil: poly(hull(ring(YD0, R).concat(ring(YD1, R)))), face: poly(ring(YD1, R)), hub: poly(ring(YD1 + 0.01, 3.2)), bar: poly(hull(bar)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lmax = value / MM, over = false;

  const C = Cam(45, 0.5, 1.3);
  fit(C, [[T0 - 6, -12, -7], [XE, W1 + 4, -7], [XE, -12, -7], [T0 - 6, W1 + 4, -7], [J, YD0, ZC + R + 3]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the belt, then the frame behind the jaws, then the tube, the drum and the bags, far to near
  const [bed, bedI] = rings(T0 - 6, -4, XE, W1 + 4, 7, 1.8);
  put(solid(g), prism(P, front, bed, bedI, -7, 0));
  const [wall, wallI] = rings(J - 20, -12, J + 20, -8.5, 2.4, 0.7);
  put(solid(g), prism(P, front, wall, wallI, 0, ZC + R + 3));
  const tube = packEls(mk("g", {}, g));
  tube.write(pack(P, front, T0, J - T0, true));
  const d = drum(P), dg = mk("g", {}, g);
  const drumSil = mk("path", { d: d.sil, class: "sil hi" }, dg);
  mk("path", { d: d.face, class: "nf lo" }, dg);
  mk("path", { d: d.hub, class: "nf" }, dg);
  mk("path", { d: d.bar, class: "nf" }, dg);

  // three bags; each length is a spring that chases the one before it, so a new length travels down the belt
  const bags = [0, 1, 2].map((k) => ({ sp: spring(LREST - k * 0.01, { eps: 0.02 }), pe: packEls(mk("g", {}, g)), drawn: NaN }));
  function layout() {
    bags.forEach((b, k) => {
      const len = b.sp.x;
      if (Math.abs(len - b.drawn) <= 0.005) return;
      b.drawn = len;
      // the first bag hangs from the cut; the others ride their place on the belt
      b.pe.write(pack(P, front, k ? CENTRES[k] - len / 2 : J + CUT, len, false));
    });
  }
  layout();

  const lit = (on) => {
    drumSil.classList.toggle("hi", !on);
    bags[0].pe.body.sil.classList.toggle("hi", on);
  };

  const B = register(stage, (dt) => {
    let m = false;
    bags.forEach((b, k) => { if (k) b.sp.t = bags[k - 1].sp.x; if (stepS(b.sp, dt)) m = true; });
    layout();
    return m;
  });
  bag.add(B.unregister);

  let target = LREST;
  function retarget(px) {
    over = px !== null;
    target = over ? Math.round(lerp(LMIN, lmax, clamp((px - 90) / 230, 0, 1)) * MM / 5) * 5 / MM : LREST;
    bags[0].sp.t = target;
    read.textContent = over ? `${Math.round(target * MM)} mm` : "rest";
    lit(over);
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => retarget(p[0]), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { lmax = v / MM; if (over) retarget(lerp(90, 320, (target - LMIN) / (lmax - LMIN || 1))); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "formato",
  means: "A flow wrapper's jaws seal bag after bag; the pointer sets the bag length, and the new size travels down the belt.",
  rules: [1, 2, 3, 5],
  range: [130, 155, 180],
  tour: [[110, 180], [310, 220], [200, 200], null],
  mount,
});
