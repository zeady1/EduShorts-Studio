var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// ../../ThreeJS_ExternalProjects/cartoon-shorts-kit/examples/pirate_ship/checks.ts
var THREE3 = __toESM(require("three"), 1);

// ../../ThreeJS_ExternalProjects/cartoon-shorts-kit/checkers/camera_check.ts
var CAMERA_DEFAULTS = { maxCuts: 12, jumpMetres: 3, jumpDegrees: 20, stillPx: 0.5, maxStillPct: 8, maxRoll: 18, maxRollStep: 2, maxFov: 112 };
var sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
var len = (a) => Math.hypot(a[0], a[1], a[2]);
var dir = (t) => {
  const d = sub(t.target, t.pos), l = len(d) || 1;
  return [d[0] / l, d[1] / l, d[2] / l];
};
var ang = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 180 / Math.PI;
var ok = (b) => b ? "PASS" : "FAIL";
var n1 = (x) => x.toFixed(1);
function screenMotion(a, b, height = 1920) {
  const pxDeg = height / b.fov, turn = ang(dir(a), dir(b)) * pxDeg;
  const d = len(sub(b.target, b.pos)), v2 = dir(b), p = sub(b.pos, a.pos), fr = p[0] * v2[0] + p[1] * v2[1] + p[2] * v2[2];
  const per = len([p[0] - fr * v2[0], p[1] - fr * v2[1], p[2] - fr * v2[2]]);
  const lateral = per / Math.max(0.3, d) * (180 / Math.PI) * pxDeg * 0.5, zoom = (Math.abs(b.fov - a.fov) / b.fov + Math.abs(fr) / Math.max(0.3, d)) * (height / 4);
  return turn + lateral + zoom;
}
function checkCamera(spec) {
  const L = { ...CAMERA_DEFAULTS, ...spec.limits }, N = spec.frames, H = spec.height ?? 1920, cuts = spec.cuts ?? [], sweeps = spec.sweeps ?? [];
  const T = [];
  for (let F = 0; F <= N; F++) T.push(spec.shot(F));
  const out = [], verdicts = [], line = (s, pass) => {
    out.push(pass === void 0 ? s : `${s} \u2192 ${ok(pass)}`);
    if (pass !== void 0) verdicts.push(pass);
  };
  const nan = T.findIndex((t) => ![...t.pos, ...t.target, t.fov, t.roll ?? 0].every(Number.isFinite));
  line(`NaN: ${nan < 0 ? "none" : `at f${nan}`}`, nan < 0);
  if (nan >= 0) return { lines: out, pass: false };
  const inSweep = (F) => sweeps.some((s) => F > s.f0 && F <= s.f1);
  const jumps = [];
  for (let F = 1; F < N; F++) {
    if (inSweep(F)) continue;
    const a = T[F - 1], b = T[F];
    if (len(sub(b.pos, a.pos)) > L.jumpMetres || ang(dir(a), dir(b)) > L.jumpDegrees) jumps.push(F);
  }
  const same = jumps.length === cuts.length && jumps.every((f) => cuts.includes(f));
  line(`CUTS: ${jumps.length} jumps measured (${jumps.join(" ") || "-"}); declared ${cuts.length} (${cuts.join(" ") || "-"}); limit ${L.maxCuts}`, jumps.length <= L.maxCuts && same);
  const px = [];
  for (let F = 1; F < N; F++) if (!jumps.includes(F)) px.push(screenMotion(T[F - 1], T[F], H));
  const still = px.filter((x) => x < L.stillPx).length, pct = 100 * still / Math.max(1, px.length), sorted = [...px].sort((a, b) => a - b);
  line(`STILL: ${n1(pct)} % of frames < ${L.stillPx} px/f (limit ${L.maxStillPct} %); median ${n1(sorted[sorted.length >> 1] ?? 0)} px/f, p90 ${n1(sorted[Math.floor(sorted.length * 0.9)] ?? 0)}`, pct <= L.maxStillPct);
  let run = 0, worst = 0, where = 0;
  for (let F = 1; F < N; F++) {
    if (jumps.includes(F)) {
      run = 0;
      continue;
    }
    if (screenMotion(T[F - 1], T[F], H) < L.stillPx) {
      run++;
      if (run > worst) {
        worst = run;
        where = F;
      }
    } else run = 0;
  }
  line(`   longest still run: ${worst} f${worst ? ` (ends at f${where})` : ""}`);
  let rMax = 0, dMax = 0, dF = 0;
  for (let F = 0; F < N; F++) {
    const r = T[F].roll ?? 0;
    rMax = Math.max(rMax, Math.abs(r));
    if (F && !jumps.includes(F)) {
      const d = Math.abs(r - (T[F - 1].roll ?? 0));
      if (d > dMax) {
        dMax = d;
        dF = F;
      }
    }
  }
  line(`ROLL: max ${n1(rMax)}\xB0 (\u2264 ${L.maxRoll}) \xB7 fastest change ${dMax.toFixed(2)}\xB0/f at f${dF} (\u2264 ${L.maxRollStep})`, rMax <= L.maxRoll && dMax <= L.maxRollStep);
  const fovMax = Math.max(...T.slice(0, N).map((t) => t.fov)), fovMin = Math.min(...T.slice(0, N).map((t) => t.fov));
  line(`FIELD: ${n1(fovMin)}\xB0-${n1(fovMax)}\xB0 vertical (limit ${L.maxFov})`, fovMax <= L.maxFov + 0.01);
  if (L.wideFov && L.minWidePct !== void 0) {
    const [a, b] = L.wideFov, w = 100 * T.slice(0, N).filter((t) => t.fov >= a && t.fov <= b).length / N;
    line(`WIDE: ${n1(w)} % of frames with a ${a}-${b}\xB0 lens (goal \u2265 ${L.minWidePct} %)`, w >= L.minWidePct);
  }
  if (L.loop) {
    const gap = len(sub(T[N].pos, T[0].pos)) + ang(dir(T[N]), dir(T[0])) / 100;
    line(`LOOP: camera(${N}) vs camera(0) differ by ${gap.toFixed(4)}`, gap < 1e-3);
  }
  const edges = [0, ...jumps, N], pace = [];
  for (let i = 0; i < edges.length - 1; i++) {
    const v2 = [];
    for (let F = edges[i] + 1; F < edges[i + 1]; F++) v2.push(screenMotion(T[F - 1], T[F], H));
    v2.sort((a, b) => a - b);
    pace.push(`f${edges[i]}-${edges[i + 1]}: ${n1(v2[v2.length >> 1] ?? 0)}`);
  }
  line(`PACE (median px/f per shot): ${pace.join(" \xB7 ")}`);
  return { lines: out, pass: verdicts.every(Boolean) };
}

// ../../ThreeJS_ExternalProjects/cartoon-shorts-kit/checkers/contacts.ts
var THREE = __toESM(require("three"), 1);
var plane = (y0 = 0) => (p) => p[1] - y0;
var lathe = (base, top, radiusAt) => (p) => {
  const h = p[1] - base[1], rho = Math.hypot(p[0] - base[0], p[2] - base[2]);
  if (h >= 0 && h <= top) {
    const side = rho - radiusAt(h), cap = Math.max(-h, h - top);
    return side > 0 ? side : Math.max(side, cap);
  }
  const y = h < 0 ? 0 : top, edge = radiusAt(y), off = Math.max(0, rho - edge);
  return Math.hypot(off, h < 0 ? h : h - top);
};
var capsuleAir = (a, b) => a.y1 < b.y0 || b.y1 < a.y0 ? Infinity : Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r;
var ok2 = (b) => b ? "PASS" : "FAIL";
var cm = (m2) => `${(m2 * 100).toFixed(1)} cm`;
var mm = (m2) => `${(m2 * 1e3).toFixed(1)} mm`;
var span = (s, N) => [s.from ?? 0, Math.min(N - 1, s.to ?? N - 1)];
var noFrames = (kind, name, a, b) => `${kind} ${name} (f${a}-${b}): the span has no frames \u2192 FAIL`;
function checkContacts(spec) {
  const out = [], verdicts = [], N = spec.frames;
  for (const t of spec.touches ?? []) {
    const [a, b] = span(t, N);
    if (b < a) {
      verdicts.push(false);
      out.push(noFrames("TOUCH", t.name, a, b));
      continue;
    }
    const r = t.radius ?? 0, gapMax = t.maxGap ?? 0.01, biteMax = t.maxBite ?? 3e-3;
    let worstGap = -Infinity, gapF = a, worstBite = 0, biteF = a;
    for (let F = a; F <= b; F++) {
      const d = t.surface(t.point(F)) - r;
      if (d > worstGap) {
        worstGap = d;
        gapF = F;
      }
      if (-d > worstBite) {
        worstBite = -d;
        biteF = F;
      }
    }
    const pass = worstGap <= gapMax && worstBite <= biteMax;
    verdicts.push(pass);
    out.push(`TOUCH ${t.name} (f${a}-${b}): widest gap ${cm(worstGap)} at f${gapF} (\u2264 ${cm(gapMax)}) \xB7 deepest bite ${mm(worstBite)} at f${biteF} (\u2264 ${mm(biteMax)}) \u2192 ${ok2(pass)}`);
  }
  for (const p of spec.feet ?? []) {
    const [a, b] = span(p, N);
    if (b < a) {
      verdicts.push(false);
      out.push(noFrames("PLANTED", p.name, a, b));
      continue;
    }
    const g = p.ground ?? 0, tol = p.tol ?? 5e-3, slideMax = p.maxSlide ?? 2e-3, need = Math.ceil((p.minOnGround ?? 1) * (b - a + 1));
    let sink = 0, sinkF = a, slide = 0, slideF = a, planted2 = 0, lift = 0, liftF = a, prev = null;
    for (let F = a; F <= b; F++) {
      const q = p.foot(F), dy = q[1] - g;
      if (-dy > sink) {
        sink = -dy;
        sinkF = F;
      }
      if (dy > lift) {
        lift = dy;
        liftF = F;
      }
      const on = Math.abs(dy) <= tol;
      if (on) planted2++;
      if (on && prev) {
        const s = Math.hypot(q[0] - prev[0], q[2] - prev[2]);
        if (s > slide) {
          slide = s;
          slideF = F;
        }
      }
      prev = on ? q : null;
    }
    const pass = planted2 >= need && sink <= tol && slide <= slideMax;
    verdicts.push(pass);
    out.push(`PLANTED ${p.name} (f${a}-${b}): on the ground ${planted2}/${b - a + 1} f (\u2265 ${need}) \xB7 highest lift ${mm(Math.max(0, lift))} at f${liftF} \xB7 fastest slide ${mm(slide)}/f at f${slideF} (\u2264 ${mm(slideMax)}) \xB7 sinks ${mm(sink)} at f${sinkF} (\u2264 ${mm(tol)}) \u2192 ${ok2(pass)}`);
  }
  for (const c of spec.clear ?? []) {
    const [a, b] = span(c, N);
    if (b < a) {
      verdicts.push(false);
      out.push(noFrames("CLEAR", c.name, a, b));
      continue;
    }
    const min = c.minAir ?? 0.03;
    let worst = Infinity, wf = a;
    for (let F = a; F <= b; F++) {
      const d = c.air(F);
      if (d < worst) {
        worst = d;
        wf = F;
      }
    }
    const pass = worst >= min;
    verdicts.push(pass);
    out.push(`CLEAR ${c.name} (f${a}-${b}): least air ${Number.isFinite(worst) ? cm(worst) : "\u221E"} at f${wf} (\u2265 ${cm(min)}) \u2192 ${ok2(pass)}`);
  }
  if (!verdicts.length) {
    out.push("NOTHING CHECKED: the spec has no touches, feet or clearances \u2192 FAIL");
    verdicts.push(false);
  }
  return { lines: out, pass: verdicts.every(Boolean) };
}

// ../../ThreeJS_ExternalProjects/cartoon-shorts-kit/kit/character/skeleton.ts
var THREE2 = __toESM(require("three"), 1);
var DIM = {
  spineLen: 1.28,
  // length of the bean's spine (the top part stays inside the head)
  chin: 1.08,
  // from the shirt hem to the chin (sheet §2)
  rmax: 0.365,
  rtop: 0.31,
  sb: 0.3,
  st: 1.06,
  // bean profile: 0.73 D at the bottom (round seat) and 0.57 D under the chin
  headR: 0.5,
  headH: 0.93,
  thigh: 0.65,
  shin: 0.65,
  // leg 1.30 D (sheet §4: 1.05-1.4)
  upperArm: 0.66,
  forearm: 0.46,
  // arm 1.12 D (sheet §4: 1.1-1.5); short forearm: the arm bends in a J
  stroke: 0.031,
  // stroke radius: thickness 0.062 D (sheet §3: 0.055-0.065)
  hand: 0.08,
  // hand-ball radius: 0.16 D (sheet §5: 0.13-0.2)
  foot: 0.22,
  // hook (sheet §4: 0.15-0.25)
  inkHead: 0.055,
  inkTorso: 0.045,
  shoulderS: 0.97,
  shoulderX: 0.235,
  hipS: 0.07,
  hipX: 0.13
};
var v = (a) => new THREE2.Vector3(a[0], a[1], a[2]);
function ik2(root, target, l1, l2, pole) {
  const d = target.clone().sub(root);
  let L = d.length();
  const dir2 = L > 1e-5 ? d.clone().divideScalar(L) : new THREE2.Vector3(0, -1, 0);
  L = Math.min(Math.max(L, Math.abs(l1 - l2) + 0.02), (l1 + l2) * 0.985);
  const tip = root.clone().addScaledVector(dir2, L);
  const cosA = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L);
  const m2 = l1 * cosA, h = l1 * Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const perp = pole.clone().addScaledVector(dir2, -pole.dot(dir2));
  if (perp.lengthSq() < 1e-8) perp.set(dir2.y, -dir2.x, 0.3);
  perp.normalize();
  const joint = root.clone().addScaledVector(dir2, m2).addScaledVector(perp, h);
  return { joint, tip };
}
function solvePose(pose, toCam) {
  const M = DIM;
  const P0 = v(pose.hips);
  const [ax, az] = pose.lean ?? [0, 0];
  const dir2 = new THREE2.Vector3(Math.sin(ax), Math.cos(ax) * Math.cos(az), Math.sin(az) * Math.cos(ax)).normalize();
  const [cx, cz] = pose.bend ?? [0, 0];
  const P2 = P0.clone().addScaledVector(dir2, M.spineLen);
  const P1 = P0.clone().addScaledVector(dir2, M.spineLen / 2).add(new THREE2.Vector3(cx, 0, cz));
  const spine = (t) => {
    const u = 1 - t;
    const p = P0.clone().multiplyScalar(u * u).addScaledVector(P1, 2 * u * t).addScaledVector(P2, t * t);
    const tan = P1.clone().sub(P0).multiplyScalar(2 * u).addScaledVector(P2.clone().sub(P1), 2 * t).normalize();
    return { p, tan };
  };
  const g = pose.turn;
  const front = new THREE2.Vector3(Math.sin(g), 0, Math.cos(g));
  const right = new THREE2.Vector3(-Math.cos(g), 0, Math.sin(g));
  const chin = spine(M.chin / M.spineLen).p;
  const c = pose.head ?? {};
  const headAxis = spine(1).tan.clone().multiplyScalar(0.8).add(new THREE2.Vector3(0, 0.2, 0)).normalize().applyAxisAngle(toCam, c.tilt ?? 0);
  const head = chin.clone().addScaledVector(headAxis, 0.455).add(new THREE2.Vector3(c.dx ?? 0, c.dy ?? 0, 0));
  const es = spine(M.shoulderS / M.spineLen), eh = spine(M.hipS / M.spineLen);
  const shoulderR = es.p.clone().addScaledVector(right, M.shoulderX), shoulderL = es.p.clone().addScaledVector(right, -M.shoulderX);
  const hipR = eh.p.clone().addScaledVector(right, M.hipX), hipL = eh.p.clone().addScaledVector(right, -M.hipX);
  const down = new THREE2.Vector3(0, -0.4, 0);
  const poleER = pose.elbowPoleR ? v(pose.elbowPoleR) : front.clone().multiplyScalar(-0.7).addScaledVector(right, 0.6).add(down);
  const poleEL = pose.elbowPoleL ? v(pose.elbowPoleL) : front.clone().multiplyScalar(-0.7).addScaledVector(right, -0.6).add(down);
  const poleKR = pose.kneePoleR ? v(pose.kneePoleR) : front.clone().addScaledVector(right, 0.3);
  const poleKL = pose.kneePoleL ? v(pose.kneePoleL) : front.clone().addScaledVector(right, -0.3);
  const aR = ik2(shoulderR, v(pose.handR), M.upperArm, M.forearm, poleER), aL = ik2(shoulderL, v(pose.handL), M.upperArm, M.forearm, poleEL);
  const lR = ik2(hipR, v(pose.footR.p), M.thigh, M.shin, poleKR), lL = ik2(hipL, v(pose.footL.p), M.thigh, M.shin, poleKL);
  const toe = (t, foot) => {
    const k = foot.toe ?? 0;
    return t.clone().add(new THREE2.Vector3(Math.sin(foot.heading) * Math.cos(k), -Math.sin(k), Math.cos(foot.heading) * Math.cos(k)).multiplyScalar(M.foot));
  };
  return {
    spine,
    front,
    right,
    chin,
    head,
    headAxis,
    shoulderR,
    shoulderL,
    elbowR: aR.joint,
    elbowL: aL.joint,
    handR: aR.tip,
    handL: aL.tip,
    hipR,
    hipL,
    kneeR: lR.joint,
    kneeL: lL.joint,
    ankleR: lR.tip,
    ankleL: lL.tip,
    toeR: toe(lR.tip, pose.footR),
    toeL: toe(lL.tip, pose.footL)
  };
}
function local(hips, turn, right, up, front) {
  return [hips[0] - Math.cos(turn) * right + Math.sin(turn) * front, hips[1] + up, hips[2] + Math.sin(turn) * right + Math.cos(turn) * front];
}

// ../../ThreeJS_ExternalProjects/cartoon-shorts-kit/examples/pirate_ship/layout.ts
var FRAMES = 300;
var HEIGHT = 1920;
var D_SCALE = 0.5;
var m2D = (m2) => m2 / D_SCALE;
var BARREL = { at: [2.35, -1.25], height: 0.9 };
var barrelRadius = (y, H = BARREL.height) => {
  const u = Math.min(0.5, Math.max(-0.5, y / H - 0.5)), R = H * 0.34;
  return R * (1 - 0.56 * u * u);
};
var barrelLid = (H = BARREL.height) => H - 0.015;
var CAPTAIN_AT = [1.95, -0.8];
var DECKHAND_FROM = [-1.55, 1];
var DECKHAND_TO = [0.95, -0.02];
var MAST_AT = [-0.75, 0];
var MAST_R = 0.17;
var BEATS = {
  walkStart: 18,
  // the deckhand starts walking
  captainTurns: 70,
  // the captain turns his head from the sea to the deckhand
  captainTalks: [92, 168],
  point: [112, 128],
  // the captain raises his arm to point at the sea (anticipation before, hold after)
  deckhandGrins: 172,
  deckhandTalks: [196, 236],
  salute: [238, 252]
};
var CAPTAIN_WORDS = [
  { t: "The", f0: 92, f1: 97 },
  { t: "wind", f0: 97, f1: 106 },
  { t: "is", f0: 106, f1: 110 },
  { t: "ours,", f0: 110, f1: 124 },
  { t: "lad!", f0: 126, f1: 138 },
  { t: "Hoist", f0: 144, f1: 154 },
  { t: "the", f0: 154, f1: 158 },
  { t: "sail!", f0: 158, f1: 168 }
];
var DECKHAND_WORDS = [{ t: "Aye,", f0: 196, f1: 208 }, { t: "aye,", f0: 208, f1: 218 }, { t: "captain!", f0: 218, f1: 236 }];
var lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
var shipCam = (F) => {
  const k = Math.min(1, Math.max(0, F / (FRAMES - 1))), e = k * (1.2 - 0.2 * k);
  const pos = lerp3([5.7, 2.05, 1.45], [3.9, 1.7, 1.25], e);
  pos[2] += 0.3 * Math.sin(Math.PI * e);
  const target = lerp3([0.9, 0.75, -1], [1.35, 0.85, -0.6], e);
  return { pos, target, fov: 50 - 6 * e, roll: 1.2 * Math.sin(k * Math.PI) };
};

// ../../ThreeJS_ExternalProjects/cartoon-shorts-kit/kit/character/motion.ts
var clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
var smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
var ramp = (f, a, b) => smooth((f - a) / (b - a));
var mix = (a, b, t) => a + (b - a) * t;
var mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
var STEP_F = 10.6;
var ANKLE = 0.034;
function swingFoot(q, a, b, ra, rb, lift) {
  const e = smooth(q);
  const y = ANKLE + lift * Math.sin(Math.PI * Math.pow(clamp(q), 0.8));
  const toe = 1 * Math.sin(Math.PI * q) * (1 - q) - 0.45 * Math.sin(Math.PI * clamp((q - 0.62) / 0.38));
  return { p: [mix(a[0], b[0], e), y, mix(a[1], b[1], e)], heading: mix(ra, rb, e), toe };
}
var planted = (a, r) => ({ p: [a[0], ANKLE, a[1]], heading: r, toe: 0 });
function blinkAt(f, when) {
  for (const c of when) {
    const d = f - c;
    if (d >= 0 && d < 4) return [0.65, 1, 1, 0.5][Math.floor(d)];
  }
  return 0;
}
function faceChange(a, b, q) {
  if (q <= 0) return a;
  if (q >= 1) return b;
  const blink = q < 0.25 ? 0 : q < 0.42 ? (q - 0.25) / 0.17 : q < 0.6 ? 1 - (q - 0.42) / 0.18 : 0;
  const eyes = q < 0.42 ? a : b, mouth = q < 0.68 ? a : b;
  return {
    ...eyes,
    blink: Math.max(blink, eyes.blink ?? 0),
    mouth: mouth.mouth,
    mouthTilt: mouth.mouthTilt,
    mouthX: mouth.mouthX,
    mouthScale: q < 0.68 ? 1 - 0.4 * ramp(q, 0.5, 0.68) : 0.55 + 0.45 * ramp(q, 0.68, 0.9),
    mouthOpen: q < 0.68 ? mouth.mouthOpen : mix(0.35, mouth.mouthOpen ?? 1, ramp(q, 0.68, 0.95))
  };
}
function stepWalk(pl, f) {
  const T = STEP_F, n = pl.steps, tau = clamp(f - pl.f0, 0, n * T), k = Math.min(n - 1, Math.floor(tau / T)), q = clamp(tau / T - k);
  const u = [Math.sin(pl.heading), Math.cos(pl.heading)], r = [-Math.cos(pl.heading), Math.sin(pl.heading)];
  const splay = pl.splay ?? 0.4, end = (n - 1) * pl.L + (pl.close ?? 0.14);
  const st = (side, j) => {
    const mine = side > 0 ? Math.ceil(j / 2) : Math.floor(j / 2), total = side > 0 ? Math.ceil(n / 2) : Math.floor(n / 2);
    const lastIsMine = side > 0 ? (n - 1) % 2 === 0 : (n - 1) % 2 === 1, done = mine >= total;
    let s = mine === 0 ? side > 0 ? -0.08 : 0.06 : side > 0 ? (2 * mine - 1) * pl.L : 2 * mine * pl.L;
    if (done && lastIsMine) s = end;
    const lat = side * pl.width * (done ? 1.5 : 1);
    return { p: [pl.origin[0] + u[0] * s + r[0] * lat, pl.origin[1] + u[1] * s + r[1] * lat], hd: pl.heading - (done ? side * splay : 0) };
  };
  const foot = (side) => {
    const a = st(side, k), b = st(side, k + 1), moves = side > 0 ? k % 2 === 0 : k % 2 === 1;
    return moves ? swingFoot(q, a.p, b.p, a.hd, b.hd, k === n - 1 ? 0.26 : k % 2 ? 0.42 : 0.34) : planted(a.p, a.hd);
  };
  const knot = (j) => {
    const a = st(1, j).p, b = st(-1, j).p;
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  const n0 = knot(k), n12 = knot(k + 1);
  const env = ramp(tau, 0, T / 2) * (1 - ramp(tau, (n - 0.5) * T, n * T)), phi = Math.PI * tau / T;
  return { hips: [mix(n0[0], n12[0], q), pl.height - pl.drop * Math.pow(Math.cos(phi), 2) * env, mix(n0[1], n12[1], q)], footR: foot(1), footL: foot(-1), env, phi, forwardR: -Math.cos(phi) * env };
}
var MOUTHS = {
  closed: { w: 0.12, h: 0 },
  M: { w: 0.085, h: 0 },
  A: { w: 0.2, h: 0.17, teeth: 1, tongue: 1 },
  E: { w: 0.24, h: 0.09, teeth: 1 },
  I: { w: 0.2, h: 0.055, teeth: 1 },
  O: { w: 0.12, h: 0.14, round: 1 },
  U: { w: 0.075, h: 0.08, round: 1 },
  L: { w: 0.16, h: 0.12, tongue: 1 },
  F: { w: 0.15, h: 0.04, teeth: 1 }
};
function syllables(t) {
  const out = [], re = /([^aeiouy]*)([aeiouy]+)/g, w = t.toLowerCase();
  let m2;
  while (m2 = re.exec(w)) {
    const c = m2[1], v2 = m2[2][0];
    out.push({ vowel: v2 === "a" ? "A" : v2 === "e" ? "E" : v2 === "i" || v2 === "y" ? "I" : v2 === "o" ? "O" : "U", close: /[mbp]/.test(c) ? "M" : /[fv]/.test(c) ? "F" : /[lntd]/.test(c) ? "L" : void 0 });
  }
  return out.length ? out : [{ vowel: "E" }];
}
function talk(f, words) {
  for (const p of words) {
    if (f < p.f0 || f >= p.f1) continue;
    const syl = syllables(p.t), n = syl.length, dur = (p.f1 - p.f0) / n, i = Math.min(n - 1, Math.floor((f - p.f0) / dur)), s = syl[i];
    const shape = s.close && dur >= 2 && f - (p.f0 + i * dur) < 1 ? s.close : s.vowel;
    return { shape, mouth: MOUTHS[shape], talking: true };
  }
  return { shape: "closed", mouth: MOUTHS.closed, talking: false };
}

// ../../ThreeJS_ExternalProjects/cartoon-shorts-kit/examples/pirate_ship/cast.ts
var SKIN = "#FFF3E3";
var SHIRT = "#F8EEDF";
var BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6", skin: SKIN, skinShade: [0.82, 0.78, 0.94] };
var RED = "#E3352B";
var BLUE = "#2F62C9";
var NAVY = "#27409A";
var GOLD = "#F2B92E";
var CAPTAIN = {
  id: "captain",
  style: {
    ...BASE,
    width: 1.14,
    clothes: [
      { t: "plain", color: NAVY },
      { t: "open", s0: 0.46, s1: 1.28, a0: 0.1, a1: 0.3, inner: SHIRT },
      { t: "buttons", ang: 0.5, s0: 0.62, s1: 0.94, n: 3, r: 0.04, color: GOLD },
      { t: "buttons", ang: -0.5, s0: 0.62, s1: 0.94, n: 3, r: 0.04, color: GOLD },
      { t: "band", s0: 0.28, s1: 0.46, color: RED }
    ],
    hat: { t: "tricorn", color: "#22306B", trim: GOLD },
    hair: { color: "#3B2A26", theta: 0.75 },
    // from the front it stays inside the tricorn; from behind it covers the head down to the nape
    mark: { t: "mustache" }
  },
  face: { eyes: "moon", lid: 0.42, mouth: "teeth", mouthTilt: -0.12, mouthScale: 1.05, brows: { ang: -0.14, height: 0 }, eyesY: 0.035 }
};
var DECKHAND = {
  id: "deckhand",
  style: { ...BASE, stripeA: BLUE, stripeB: "#F7F0E8", bandana: "#F5B72A", dots: "#FFF6E2" },
  face: { eyes: "O", mouth: "smile", eyesY: 0.02 }
};
var DECKHAND_GRIN = { eyes: "arc", mouth: "laugh", mouthOpen: 0.8, brows: { ang: 0.16, height: 0.05 }, eyesY: 0.02 };

// ../../ThreeJS_ExternalProjects/cartoon-shorts-kit/examples/pirate_ship/acting.ts
var HAND_R = 0.08 * D_SCALE;
var D2 = (p) => [m2D(p[0]), m2D(p[1])];
var CAM_MID = shipCam(150).pos.map(m2D);
var towards = (p, q) => Math.atan2(q[0] - p[0], q[1] - p[1]);
var dl = (turn, right, up, front) => local([0, 0, 0], turn, right, up, front);
var FREE_TOE = 0.45;
var FREE_TOE_LIFT = DIM.foot * Math.sin(FREE_TOE);
function stance(o) {
  const g = o.turn, w = o.weight ?? 1, c = local([o.at[0], 1.21, o.at[1]], g, 0.1 * w, 0, 0), floor = [o.at[0], 0.034, o.at[1]];
  const support = { p: local(floor, g, 0.3 * w, 0, 0), heading: g - 0.6 * w }, free = { p: local(floor, g, -(0.36 + (o.open ?? 0)) * w, FREE_TOE_LIFT, 0.22), heading: g + 0.55 * w, toe: FREE_TOE };
  const kneeA = dl(g, 0.9 * w, 0, 0.45), kneeB = dl(g, -0.25 * w, 0, 1);
  return {
    hips: c,
    turn: g,
    lean: o.lean,
    bend: o.bend,
    head: o.head,
    footR: w > 0 ? support : free,
    footL: w > 0 ? free : support,
    kneePoleR: w > 0 ? kneeA : kneeB,
    kneePoleL: w > 0 ? kneeB : kneeA,
    handR: o.handRAt ?? local(c, g, ...o.handR),
    handL: o.handLAt ?? local(c, g, ...o.handL),
    elbowPoleR: o.elbowR,
    elbowPoleL: o.elbowL,
    face: o.face
  };
}
var speaking = (base, f, words) => {
  const s = talk(f, words);
  return s.talking ? { ...base, mouth: "talk", talk: s.mouth } : base;
};
var CAP = D2(CAPTAIN_AT);
var CAP_TURN = towards(CAP, [CAM_MID[0], CAM_MID[2]]) + 0.25;
var CAPTAIN_HAND_ON_LID = (() => {
  const b = BARREL.at, d = [CAPTAIN_AT[0] - b[0], CAPTAIN_AT[1] - b[1]], l = Math.hypot(d[0], d[1]);
  return [m2D(b[0] + d[0] / l * 0.12), m2D(barrelLid() + HAND_R + 1e-3), m2D(b[1] + d[1] / l * 0.12)];
})();
function captainPose(f) {
  const B = BEATS, look = ramp(f, B.captainTurns, B.captainTurns + 8);
  const rest = [0.55, 0.4, 0.15], back = [0.5, 0.22, -0.08], out = [0.95, 1.35, 0.55];
  const a = ramp(f, B.point[0] - 8, B.point[0]), s = ramp(f, B.point[0], B.point[1]), r = ramp(f, B.captainTalks[1] - 6, B.captainTalks[1] + 10);
  const handR = mix3(mix3(mix3(rest, back, a), out, s), rest, r);
  const talking = f >= B.captainTalks[0] && f < B.captainTalks[1];
  const face = speaking({ ...CAPTAIN.face, blink: blinkAt(f, [40, 86, 178, 262]) }, f, CAPTAIN_WORDS);
  return stance({
    at: CAP,
    turn: CAP_TURN,
    weight: 1,
    open: 0.1,
    lean: [-0.03, -0.04 + 0.03 * s * (1 - r)],
    bend: [0.03, -0.02],
    head: { turn: mix(0.2, -0.35, look), tilt: -0.05 + 0.06 * look, dy: talking ? 0.015 * Math.sin(f * 0.9) : 0 },
    handR,
    handL: [-0.52, 0.36, 0.1],
    handLAt: CAPTAIN_HAND_ON_LID,
    elbowR: dl(CAP_TURN, 1, -0.2, -0.3),
    elbowL: dl(CAP_TURN, -1, -0.2, -0.3),
    face
  });
}
var FROM = D2(DECKHAND_FROM);
var TO = D2(DECKHAND_TO);
var HEADING = towards(FROM, TO);
var STEPS = 6;
var STRIDE = (Math.hypot(TO[0] - FROM[0], TO[1] - FROM[1]) - 0.07) / (STEPS - 1);
var DECKHAND_WALK = { f0: BEATS.walkStart, origin: FROM, heading: HEADING, L: STRIDE, width: 0.17, steps: STEPS, height: 1.21, drop: 0.12 };
var WALK_END = BEATS.walkStart + Math.ceil(STEPS * 10.6);
var DH_FACE_TURN = mix(towards(TO, CAP), towards(TO, [CAM_MID[0], CAM_MID[2]]), 0.6);
function deckhandPose(f) {
  const B = BEATS, w = stepWalk(DECKHAND_WALK, f), turn = mix(HEADING, DH_FACE_TURN, ramp(f, WALK_END - 4, WALK_END + 10));
  const sw = 0.28 * w.forwardR;
  let handR = local(w.hips, turn, 0.5, 0.3, 0.12 - sw), handL = local(w.hips, turn, -0.5, 0.3, 0.12 + sw);
  const up = ramp(f, B.salute[0], B.salute[1]), down = ramp(f, B.salute[1] + 22, B.salute[1] + 36), sal = up * (1 - down);
  handR = mix3(handR, local(w.hips, turn, 0.32, 1.78, 0.34), sal);
  const q = ramp(f, B.deckhandGrins, B.deckhandGrins + 10);
  let face = faceChange(DECKHAND.face, DECKHAND_GRIN, q);
  face = { ...face, blink: Math.max(face.blink ?? 0, blinkAt(f, [8, 128, 268])) };
  face = speaking(face, f, DECKHAND_WORDS);
  const nod = Math.sin(Math.PI * ramp(f, B.deckhandGrins + 4, B.deckhandGrins + 18));
  return {
    hips: w.hips,
    turn,
    lean: [0, 0.04 * w.env],
    footR: w.footR,
    footL: w.footL,
    handR,
    handL,
    elbowPoleR: dl(turn, 1, -0.3, -0.4),
    elbowPoleL: dl(turn, -1, -0.3, -0.4),
    kneePoleR: dl(turn, 0.2, 0, 1),
    kneePoleL: dl(turn, -0.2, 0, 1),
    head: { turn: mix(0.1, 0.3, ramp(f, WALK_END, WALK_END + 12)), tilt: 0.05 * nod, dy: -0.06 * nod },
    face
  };
}
var POSES = [{ id: "captain", pose: captainPose, style: CAPTAIN.style }, { id: "deckhand", pose: deckhandPose, style: DECKHAND.style }];

// ../../ThreeJS_ExternalProjects/cartoon-shorts-kit/examples/pirate_ship/checks.ts
if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.log(`checks.ts: measures the pirate ship shot without rendering it.
  CAMERA  : cuts, still frames, roll, field of view and pace of the camera path (layout.ts shipCam)
  CONTACTS: the captain's hand on the barrel lid, planted feet on the deck, and air between bodies, barrels and the mast
Usage: npm run check   (exit 0 = all PASS, 1 = something FAILS)`);
  process.exit(0);
}
var m = (p) => Array.isArray(p) ? [p[0] * D_SCALE, p[1] * D_SCALE, p[2] * D_SCALE] : [p.x * D_SCALE, p.y * D_SCALE, p.z * D_SCALE];
var joints = (pose, F) => {
  const c = shipCam(F).pos.map((v2) => v2 / D_SCALE);
  return solvePose(pose, new THREE3.Vector3(c[0] - pose.hips[0], c[1] - pose.hips[1] - 1.5, c[2] - pose.hips[2]).normalize());
};
var body = (pose, width = 1) => {
  const x = pose.hips[0] * D_SCALE, z = pose.hips[2] * D_SCALE, y = pose.hips[1];
  const hr = DIM.headR + DIM.inkHead;
  return [
    { x, z, y0: y * D_SCALE, y1: (y + 1.3) * D_SCALE, r: 0.365 * width * D_SCALE },
    { x, z, y0: (y + 1.5) * D_SCALE, y1: (y + 2.2 - hr) * D_SCALE, r: hr * D_SCALE }
  ];
};
var air = (A, B) => {
  let w = Infinity;
  for (const a of [A].flat()) for (const b of [B].flat()) w = Math.min(w, capsuleAir(a, b));
  return w;
};
var barrelBody = { x: BARREL.at[0], z: BARREL.at[1], y0: 0, y1: BARREL.height, r: barrelRadius(BARREL.height / 2) };
var mast = { x: MAST_AT[0], z: MAST_AT[1], y0: 0, y1: 12, r: MAST_R };
var ANKLE2 = 0.034 * D_SCALE;
var cam = checkCamera({ frames: FRAMES, height: HEIGHT, shot: shipCam, cuts: [], limits: { maxCuts: 0 } });
var con = checkContacts({
  frames: FRAMES,
  touches: [
    {
      name: "captain's left hand on the barrel lid",
      point: (F) => m(joints(captainPose(F), F).handL),
      radius: HAND_R,
      surface: lathe([BARREL.at[0], 0, BARREL.at[1]], barrelLid(), (h) => barrelRadius(h))
    },
    // the captain's free leg is relaxed: heel up, resting on the TOE, so its toe tip is what must touch the deck
    { name: "captain left toe on the deck", point: (F) => m(joints(captainPose(F), F).toeL), surface: plane(ANKLE2), maxGap: 0.01 }
  ],
  feet: [
    { name: "captain right foot (weight)", foot: (F) => m(captainPose(F).footR.p), ground: ANKLE2 },
    // walking: each foot lifts between steps, so during the walk it only has to be down at least half the time
    { name: "deckhand right foot, walking", to: WALK_END, minOnGround: 0.5, foot: (F) => m(deckhandPose(F).footR.p), ground: ANKLE2 },
    { name: "deckhand left foot, walking", to: WALK_END, minOnGround: 0.5, foot: (F) => m(deckhandPose(F).footL.p), ground: ANKLE2 },
    { name: "deckhand right foot, standing", from: WALK_END + 1, foot: (F) => m(deckhandPose(F).footR.p), ground: ANKLE2 },
    { name: "deckhand left foot, standing", from: WALK_END + 1, foot: (F) => m(deckhandPose(F).footL.p), ground: ANKLE2 }
  ],
  clear: [
    { name: "captain \u2194 barrel", air: (F) => air(body(captainPose(F), CAPTAIN.style.width), barrelBody) },
    { name: "deckhand \u2194 captain", air: (F) => air(body(deckhandPose(F), DECKHAND.style.width), body(captainPose(F), CAPTAIN.style.width)), minAir: 0.1 },
    { name: "deckhand \u2194 barrel", air: (F) => air(body(deckhandPose(F), DECKHAND.style.width), barrelBody) },
    { name: "deckhand \u2194 mast", air: (F) => air(body(deckhandPose(F), DECKHAND.style.width), mast) }
  ]
});
console.log(["CAMERA", ...cam.lines, "", "CONTACTS", ...con.lines, "", `RESULT: ${cam.pass && con.pass ? "PASS" : "FAIL"}`].join("\n"));
process.exit(cam.pass && con.pass ? 0 : 1);
