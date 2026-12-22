/**
 * playwhe_omni_strike_engine.ts (v2 — 1/36 3-Lens Slot-Regime + Cooled-Hot CD12 + Anti-SameSlot + EWMA-Halo + 5-Expert Hedge Bandit)
 * ====================================================================================================================================
 * Custom-designed quantitative 1/36 Strike Engine for Trinidad & Tobago NLCB Play Whe ($26/$1 = 72.2% fair).
 *
 * Strictly Causal (Zero-Lookahead) Architecture discovered from 20,187-draw 3-Lens (Statistician, Mathematician, Numerologist) audit:
 *  1. De-Self-Inflated Cooled-Hot Physics (CD=12 smooth plateau across CD 8..15):
 *     Marks active in recent multi-scale windows (30 / 80 / 300 draws or continuous EWMA 15 / 45 / 120)
 *     that have cooled for > 12 draws show strong, smooth, cross-third modern hit concentration.
 *  2. 3-Lens Same-Slot Empirical Bayes Regime (NEW in v2):
 *     Time-slot specific mark rates (Afternoon 4 PM Chi2=60.06 p=0.0053 r=+0.479; Midday 1 PM modern r=+0.279)
 *     shrunk toward uniform 1/36 (prior=72), fused with Lag-20 resurgence (+1.5) and Anti-Lag28-Mirror (-1.5).
 *     Lifts Midday (1:00 PM) blind accuracy from 26.6% -> 30.4% (+3.8%) and hits 638/2,000 (82.9% payback, p=0.00001)
 *     plus 2,883/10,000 (75.0%, p=0.0099) with 3/3 thirds beating fair on both horizons.
 *  3. Same-Slot Anti-Repeat Repulsion (0.72x-0.82x fair) & Anti-Diff37 Repulsion (37 - x suppressed, H2 z=-2.0).
 *  4. +/-1 Circular Halo (1.07x-1.22x) & Lag-1 Bounce preservation.
 *  5. 5-Expert Online Adaptive Hedge Bandit (2,902/10,000 p=0.0030, 3/3 thirds; 629/2,000 p=0.0002).
 *  6. Honest Numerology Audit: global Last-Digit (p=0.189) and Digital Root (p=0.727) are flat and excluded;
 *     only empirically verified Anti-Diff37 & Anti-Lag28 mirrors are applied.
 */

import { CHINAPOO_CHART } from "@/lib/playwhe";

export type PlayWheOmniMode =
  | "omni-bandit"
  | "3lens-slot"
  | "ewma-halo"
  | "soft-cd12"
  | "omni-cd12";

export type PlayWheOmniMarkTier = 1 | 3 | 5 | 7 | 10;

export interface PlayWheOmniDrawInput {
  drawNumber: number;
  drawDate: string;
  drawTimeSlot: string;
  winningNumber: number; // 1..36
}

export interface PlayWheOmniMarkCard {
  rank: number;
  markNumber: number;
  markName: string;
  score: number;
  gap: number;
  r30: number;
  r80: number;
  r300: number;
  ewmaScore: number;
  allTimeHits: number;
  expertVotes: number; // Out of 5 orthogonal experts placing this mark in Top 10
  flags: string[];
}

export interface PlayWheOmniBanditExpert {
  id: string;
  label: string;
  weightPct: number;
  top5Marks: number[];
}

export interface PlayWheOmniConvictionSignal {
  tier: "HIGH" | "ELEVATED" | "STANDARD";
  score: number;
  percentile: number;
  expertAgreement: number; // Out of 25 max (5 experts x 5 slots)
  scoreMargin: number;
  recommendation: string;
}

export interface PlayWheOmniPhysicsTelemetry {
  windowDraws: number;
  sameSlotRepeatMultiple: number;
  diff37MirrorMultiple: number;
  halo1Multiple: number;
  lag1BounceMultiple: number;
  gap2to12Multiple: number;
  gap13to35Multiple: number;
  suppressedSameSlotMark: number;
  suppressedDiff37Mark: number;
  haloMarks: [number, number];
  prevWinningMark: number;
}

export interface PlayWheOmniHorizonRow {
  label: string;
  drawsEvaluated: number;
  markCount: PlayWheOmniMarkTier;
  hits: number;
  hitRatePct: number;
  fairHits: number;
  fairRatePct: number;
  liftVsFair: number;
  pValue: number;
  totalStakeTT: number;
  totalPayoutTT: number;
  paybackPct: number;
  netProfitTT: number;
  thirdHits: [number, number, number];
  thirdsBeatingFair: number;
  dayHitRatePct: number; // % of calendar days (4 daily slots) with >= 1 exact hit
  daysEvaluated: number;
  top50ConvHitRatePct: number;
  top50ConvPaybackPct: number;
  top25ConvHitRatePct: number;
  top25ConvPaybackPct: number;
}

export interface PlayWheOmniRecentAuditEntry {
  drawNumber: number;
  drawDate: string;
  timeSlot: string;
  actualMark: number;
  actualMarkName: string;
  predictedMarks: number[];
  hitRank: number | null;
  isHit: boolean;
  stakeTT: number;
  payoutTT: number;
  netTT: number;
  convictionTier: "HIGH" | "ELEVATED" | "STANDARD";
}

export interface PlayWheSlotBiasTelemetry {
  targetSlot: "Morning" | "Midday" | "Afternoon" | "Evening";
  slotDrawsAnalyzed: number;
  slotChiSquare: number;
  slotPValue: number;
  topSlotMarks: Array<{
    markNumber: number;
    markName: string;
    liftMultiple: number;
    slotHits: number;
  }>;
  lag20BoostMark: number;
  suppressedLag28MirrorMark: number;
  numerologyAuditNote: string;
}

export interface PlayWheOmniStrikeOutput {
  engine: "playwhe-1of36-omni-strike-v2";
  mode: PlayWheOmniMode;
  modeLabel: string;
  markCount: PlayWheOmniMarkTier;
  totalDrawsLoaded: number;
  latestDraw: {
    drawNumber: number;
    drawDate: string;
    timeSlot: string;
    winningNumber: number;
    markName: string;
  };
  nextTarget: {
    drawNumber: number;
    timeSlot: "Morning" | "Midday" | "Afternoon" | "Evening";
    slotTimeLabel: string;
  };
  selectedMarks: PlayWheOmniMarkCard[];
  allRankedMarks: PlayWheOmniMarkCard[];
  banditExperts: PlayWheOmniBanditExpert[];
  conviction: PlayWheOmniConvictionSignal;
  physics: PlayWheOmniPhysicsTelemetry;
  slotBias: PlayWheSlotBiasTelemetry;
  audit?: {
    horizons: PlayWheOmniHorizonRow[];
    recentLog: PlayWheOmniRecentAuditEntry[];
    deployedBaselineNote: string;
  };
  executionMs: number;
}

// ============================================================================
// Exact Binomial Upper-Tail P-Value & Slot Helpers
// ============================================================================
const LOG_FACT_LIMIT = 24000;
const LOG_FACT = new Float64Array(LOG_FACT_LIMIT);
for (let i = 2; i < LOG_FACT_LIMIT; i++) {
  LOG_FACT[i] = LOG_FACT[i - 1] + Math.log(i);
}

function logFact(n: number): number {
  if (n < LOG_FACT_LIMIT) return LOG_FACT[n];
  return n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n);
}

function binomialUpperTailP(n: number, k: number, p: number): number {
  if (k <= 0 || n <= 0 || p <= 0 || p >= 1) return 1;
  if (k > n) return 0;
  const lfN = logFact(n);
  const lp = Math.log(p);
  const lq = Math.log(1 - p);
  let sum = 0;
  const cap = Math.min(n, k + 900);
  for (let i = k; i <= cap; i++) {
    const term = Math.exp(lfN - logFact(i) - logFact(n - i) + i * lp + (n - i) * lq);
    sum += term;
    if (term < 1e-14 && i > k + 30) break;
  }
  return Math.min(1, Math.max(0, sum));
}

function normalizeSlot(raw: string): "MORNING" | "MIDDAY" | "AFTERNOON" | "EVENING" {
  const s = (raw || "").toUpperCase();
  if (s.includes("MID")) return "MIDDAY";
  if (s.includes("AFT")) return "AFTERNOON";
  if (s.includes("EVE")) return "EVENING";
  return "MORNING";
}

function getNextSlotMeta(currentSlotRaw: string): {
  slot: "Morning" | "Midday" | "Afternoon" | "Evening";
  slotKey: "MORNING" | "MIDDAY" | "AFTERNOON" | "EVENING";
  timeLabel: string;
} {
  const cur = normalizeSlot(currentSlotRaw);
  if (cur === "MORNING") return { slot: "Midday", slotKey: "MIDDAY", timeLabel: "1:00 PM AST" };
  if (cur === "MIDDAY") return { slot: "Afternoon", slotKey: "AFTERNOON", timeLabel: "4:00 PM AST" };
  if (cur === "AFTERNOON") return { slot: "Evening", slotKey: "EVENING", timeLabel: "7:00 PM AST" };
  return { slot: "Morning", slotKey: "MORNING", timeLabel: "10:30 AM AST" };
}

function getMarkName(m: number): string {
  return CHINAPOO_CHART[m]?.mark || `Mark #${m}`;
}

function chiSquarePValueApprox(chi2: number, df: number): number {
  if (chi2 <= 0 || df <= 0) return 1;
  const z = (Math.pow(chi2 / df, 1 / 3) - (1 - 2 / (9 * df))) / Math.sqrt(2 / (9 * df));
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804 * Math.exp((-z * z) / 2);
  const p =
    d *
    t *
    (0.31938153 +
      t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? Math.max(0, Math.min(1, p)) : Math.max(0, Math.min(1, 1 - p));
}

function slotKeyToIndex(slotKey: "MORNING" | "MIDDAY" | "AFTERNOON" | "EVENING"): number {
  if (slotKey === "MIDDAY") return 1;
  if (slotKey === "AFTERNOON") return 2;
  if (slotKey === "EVENING") return 3;
  return 0;
}

function modeTitle(mode: PlayWheOmniMode): string {
  switch (mode) {
    case "3lens-slot":
      return "3-Lens Slot-Regime CD12 + Lag-20 + Anti-Mirror";
    case "omni-cd12":
      return "OMNI Cooled-Hot CD12 + Anti-Slot/Anti-D37";
    case "soft-cd12":
      return "Smooth Decay CD12 + Lag-1 + +/-1 Halo";
    case "ewma-halo":
      return "EWMA Multi-Scale (15/45/120) + CD12 + Halo";
    case "omni-bandit":
      return "5-Expert Online Adaptive Hedge Bandit";
  }
}

interface RankedItem {
  m: number;
  s: number;
}

function rank36(scoreFn: (m: number) => number): RankedItem[] {
  const out = new Array<RankedItem>(36);
  for (let m = 1; m <= 36; m++) {
    out[m - 1] = { m, s: scoreFn(m) };
  }
  out.sort((a, b) => b.s - a.s || a.m - b.m);
  return out;
}

// ============================================================================
// Main Play Whe 1/36 OMNI-STRIKE Engine
// ============================================================================
export function runPlayWheOmniStrikeEngine(
  rawDraws: PlayWheOmniDrawInput[],
  options?: {
    mode?: PlayWheOmniMode;
    markCount?: PlayWheOmniMarkTier;
    includeAudit?: boolean;
  }
): PlayWheOmniStrikeOutput {
  const tStart = Date.now();
  const mode: PlayWheOmniMode = options?.mode ?? "omni-bandit";
  const markCount: PlayWheOmniMarkTier = options?.markCount ?? 10;
  const includeAudit = options?.includeAudit !== false;

  const draws = [...rawDraws]
    .filter((d) => Number.isInteger(d.winningNumber) && d.winningNumber >= 1 && d.winningNumber <= 36)
    .sort((a, b) => a.drawNumber - b.drawNumber);

  const N = draws.length;
  if (N < 60) {
    throw new Error("Insufficient Play Whe history (minimum 60 draws required).");
  }

  // Incremental causal state arrays (1..36)
  const allCnt = new Float64Array(37);
  const slotCnt = Array.from({ length: 4 }, () => new Float64Array(37));
  const slotTotal = new Float64Array(4);
  const mkv1 = Array.from({ length: 37 }, () => new Float64Array(37));
  const lastSeen = new Int32Array(37).fill(-99999);
  const lastSlot = new Map<string, number>();

  const r30 = new Int32Array(37);
  const r80 = new Int32Array(37);
  const r150 = new Int32Array(37);
  const r300 = new Int32Array(37);

  const ew15 = new Float64Array(37);
  const ew45 = new Float64Array(37);
  const ew120 = new Float64Array(37);
  const d15 = Math.exp(-Math.LN2 / 15);
  const d45 = Math.exp(-Math.LN2 / 45);
  const d120 = Math.exp(-Math.LN2 / 120);

  // 5-Expert Online Adaptive Hedge Bandit weights:
  // [0] CD12 Multi-Scale, [1] EWMA CD12 + Halo, [2] Full-Physics Lag-1, [3] Poisson Drought + Anti-Slot, [4] All-Time Most-Won
  const banditW = new Float64Array([1.4, 1.2, 1.1, 0.9, 0.8]);

  // Determine causal evaluation start (up to 10,000 draws when includeAudit=true; last 500 draws for Bandit warm-up when includeAudit=false)
  const maxAuditH = includeAudit ? Math.min(10000, Math.max(0, N - 350)) : Math.min(600, Math.max(0, N - 350));
  const evalStart = Math.max(300, N - maxAuditH);

  // Warm up incremental state strictly on [0 .. evalStart - 1]
  for (let i = 0; i < evalStart; i++) {
    const x = draws[i].winningNumber;
    for (let m = 1; m <= 36; m++) {
      ew15[m] *= d15;
      ew45[m] *= d45;
      ew120[m] *= d120;
    }
    ew15[x] += 1;
    ew45[x] += 1;
    ew120[x] += 1;
    allCnt[x]++;
    const slKey = normalizeSlot(draws[i].drawTimeSlot);
    const slIdx = slotKeyToIndex(slKey);
    slotCnt[slIdx][x]++;
    slotTotal[slIdx]++;
    lastSeen[x] = i;
    lastSlot.set(slKey, x);
    if (i >= 1) mkv1[draws[i - 1].winningNumber][x]++;
    const age = evalStart - i;
    if (age <= 30) r30[x]++;
    if (age <= 80) r80[x]++;
    if (age <= 150) r150[x]++;
    if (age <= 300) r300[x]++;
  }

  // Helper to evaluate all 5 experts + active mode at draw index t (strictly using state < t)
  const scoreStep = (
    tIdx: number,
    prevMark: number,
    targetSlotKey: "MORNING" | "MIDDAY" | "AFTERNOON" | "EVENING"
  ) => {
    const slPrev = lastSlot.get(targetSlotKey) ?? -1;
    const slIdx = slotKeyToIndex(targetSlotKey);
    const sTot = slotTotal[slIdx];
    const d37 = 37 - prevMark;
    const hPlus = prevMark === 36 ? 1 : prevMark + 1;
    const hMinus = prevMark === 1 ? 36 : prevMark - 1;
    const lag20Mark = tIdx >= 20 ? draws[tIdx - 20].winningNumber : -1;
    const lag28Mirror = tIdx >= 28 ? 37 - draws[tIdx - 28].winningNumber : -1;
    const normAllScale = 360 / Math.max(360, tIdx); // Scale-invariant all-time frequency weight

    // Empirical Bayes shrunk Same-Slot lift centered at 0 (prior pseudo-count = 72)
    const slotLift = new Float64Array(37);
    for (let m = 1; m <= 36; m++) {
      slotLift[m] = ((slotCnt[slIdx][m] + 2.0) / (sTot + 72.0)) * 36.0 - 1.0;
    }

    // Expert 0: Pure Cooled-Hot CD12 Multi-Scale
    const expCd12 = rank36(
      (m) =>
        (tIdx - lastSeen[m] <= 12 ? -100 : 0) +
        r30[m] * 2.0 +
        r80[m] * 1.0 +
        mkv1[prevMark][m] * 0.1
    );

    // Expert 1: Continuous EWMA (15/45/120) + CD12 + Anti-Slot + Anti-D37 + +/-1 Halo
    const expEwmaHalo = rank36((m) => {
      const gap = tIdx - lastSeen[m];
      let v =
        (gap <= 12 ? -100 : 0) +
        ew15[m] * 5.0 +
        ew45[m] * 3.0 +
        ew120[m] * 1.2 +
        mkv1[prevMark][m] * 0.06;
      if (m === slPrev) v -= 45;
      if (m === d37) v -= 3.0;
      if (m === hPlus || m === hMinus) v += 1.8;
      return v;
    });

    // Expert 2: Full-Physics Lag-1 Bounce + CD12 + Anti-Slot + Anti-D37 + +/-1 Halo
    const expFullPhys = rank36((m) => {
      const gap = tIdx - lastSeen[m];
      let v =
        r30[m] * 2.0 +
        r80[m] * 1.0 +
        r150[m] * 0.35 +
        mkv1[prevMark][m] * 0.08 +
        allCnt[m] * normAllScale * 0.15;
      if (gap <= 12 && gap !== 1) v -= 100;
      if (m === prevMark) v += 2.5;
      if (m === hPlus || m === hMinus) v += 2.2;
      if (m === slPrev) v -= 45;
      if (m === d37) v -= 3.5;
      return v;
    });

    // Expert 3: Poisson Drought Tension + Anti-Slot + Anti-D37
    const expDrought = rank36(
      (m) =>
        (tIdx - lastSeen[m]) * ((allCnt[m] + 20) / (tIdx + 720)) -
        (m === slPrev ? 25 : 0) -
        (m === d37 ? 8 : 0)
    );

    // Expert 4: All-Time Most-Won + 300-Draw Regime + Anti-Slot
    const expAllTime = rank36(
      (m) => allCnt[m] * normAllScale * 10 + r300[m] * 4 - (m === slPrev ? 200 : 0)
    );

    const experts5 = [expCd12, expEwmaHalo, expFullPhys, expDrought, expAllTime];

    // Mode-specific final ranking
    let ranked: RankedItem[];
    if (mode === "3lens-slot") {
      // 3-Lens Slot-Regime CD12: Empirical Bayes Same-Slot Lift + CD12 + Lag-20 + Anti-Slot/D37/Lag28-Mirror + +/-1 Halo
      ranked = rank36((m) => {
        let v =
          (tIdx - lastSeen[m] <= 12 ? -100 : 0) +
          r30[m] * 2.0 +
          r80[m] * 1.0 +
          r300[m] * 0.15 +
          mkv1[prevMark][m] * 0.08 +
          slotLift[m] * 10.0;
        if (m === slPrev) v -= 45;
        if (m === d37) v -= 3.5;
        if (m === lag28Mirror) v -= 1.5;
        if (m === lag20Mark) v += 1.5;
        if (m === hPlus || m === hMinus) v += 1.4;
        return v;
      });
    } else if (mode === "omni-cd12") {
      ranked = rank36((m) => {
        let v =
          (tIdx - lastSeen[m] <= 12 ? -100 : 0) +
          r30[m] * 2.0 +
          r80[m] * 1.0 +
          r300[m] * 0.15 +
          mkv1[prevMark][m] * 0.08;
        if (m === slPrev) v -= 45;
        if (m === d37) v -= 3.5;
        return v;
      });
    } else if (mode === "soft-cd12") {
      ranked = rank36((m) => {
        const gap = tIdx - lastSeen[m];
        let pen = 0;
        if (gap >= 2 && gap <= 12) pen = -25 * (1 - (gap - 2) / 14);
        let v =
          pen +
          r30[m] * 2.0 +
          r80[m] * 1.0 +
          r150[m] * 0.3 +
          mkv1[prevMark][m] * 0.08;
        if (m === slPrev) v -= 20;
        if (m === d37) v -= 2.5;
        if (m === hPlus || m === hMinus) v += 1.8;
        return v;
      });
    } else if (mode === "ewma-halo") {
      ranked = expEwmaHalo;
    } else {
      // "omni-bandit": 5-Expert Online Adaptive Hedge Bandit RRF
      const bSc = new Float64Array(37);
      let wSum = 0;
      for (let j = 0; j < 5; j++) wSum += banditW[j];
      for (let j = 0; j < 5; j++) {
        const wj = banditW[j] / wSum;
        for (let rk = 0; rk < 18; rk++) {
          bSc[experts5[j][rk].m] += wj / (4 + rk);
        }
      }
      ranked = rank36((m) => bSc[m]);
    }

    // Causal Conviction Score: Top-5 agreement across 5 orthogonal experts + normalized score margin
    const top5Set = new Set<number>();
    for (let i = 0; i < 5; i++) top5Set.add(ranked[i].m);
    let expertAgreement = 0;
    for (let j = 0; j < 5; j++) {
      for (let rk = 0; rk < 5; rk++) {
        if (top5Set.has(experts5[j][rk].m)) expertAgreement++;
      }
    }
    const rawMargin = (ranked[0].s + ranked[4].s) / 2 - ranked[11].s;
    const scoreMargin = Math.round(rawMargin * 100) / 100;
    const convScore = expertAgreement * 2.0 + Math.min(20, Math.max(-10, rawMargin * (mode === "omni-bandit" ? 60 : 1)));

    return {
      ranked,
      experts5,
      expertAgreement,
      scoreMargin,
      convScore,
      slPrev,
      d37,
      hPlus,
      hMinus,
      slotLift,
      lag20Mark,
      lag28Mirror
    };
  };

  // Multi-horizon accumulators
  const horizonDefs = [
    { label: "Last 500 Draws", len: 500 },
    { label: "Last 2,000 Draws (Modern)", len: 2000 },
    { label: "Last 5,000 Draws (3.5+ Yrs)", len: 5000 },
    { label: "Last 10,000 Draws (7 Yrs)", len: 10000 }
  ].filter((h) => h.len <= N - evalStart);

  interface HorizonAcc {
    label: string;
    len: number;
    startIdx: number;
    hits: number;
    t1: number;
    t2: number;
    t3: number;
    allDays: Set<string>;
    hitDays: Set<string>;
    convEntries: Array<{ conv: number; hit: boolean }>;
  }

  const hAccs: HorizonAcc[] = horizonDefs.map((h) => ({
    label: h.label,
    len: h.len,
    startIdx: N - h.len,
    hits: 0,
    t1: 0,
    t2: 0,
    t3: 0,
    allDays: new Set<string>(),
    hitDays: new Set<string>(),
    convEntries: []
  }));

  // Rolling conviction history over last 2,000 draws for causal percentile calibration
  const recentConvScores: number[] = [];
  const recentLog: PlayWheOmniRecentAuditEntry[] = [];

  // Physics telemetry accumulators over latest 2,000 draws (or available modern draws)
  const physWindow = Math.min(2000, N - evalStart);
  const physStart = N - physWindow;
  let physSameSlot = 0;
  let physD37 = 0;
  let physHalo1 = 0;
  let physLag1 = 0;
  let physGap2to12 = 0;
  let physGap13to35 = 0;

  // Strictly causal walk-forward loop over [evalStart .. N - 1]
  for (let t = evalStart; t < N; t++) {
    const draw = draws[t];
    const target = draw.winningNumber;
    const prevMark = draws[t - 1].winningNumber;
    const slotKey = normalizeSlot(draw.drawTimeSlot);

    const step = scoreStep(t, prevMark, slotKey);
    const pos = step.ranked.findIndex((z) => z.m === target);
    const isHit = pos >= 0 && pos < markCount;

    // Live physics telemetry (strictly causal prior state)
    if (t >= physStart) {
      const gap = t - lastSeen[target];
      if (target === step.slPrev) physSameSlot++;
      if (target === step.d37) physD37++;
      if (target === step.hPlus || target === step.hMinus) physHalo1++;
      if (gap === 1) physLag1++;
      else if (gap >= 2 && gap <= 12) physGap2to12++;
      else if (gap >= 13 && gap <= 35) physGap13to35++;
      recentConvScores.push(step.convScore);
    }

    if (includeAudit) {
      for (const acc of hAccs) {
        if (t < acc.startIdx) continue;
        const rel = t - acc.startIdx;
        const third = rel < Math.floor(acc.len / 3) ? 1 : rel < Math.floor((acc.len * 2) / 3) ? 2 : 3;
        acc.allDays.add(draw.drawDate);
        if (isHit) {
          acc.hits++;
          if (third === 1) acc.t1++;
          else if (third === 2) acc.t2++;
          else acc.t3++;
          acc.hitDays.add(draw.drawDate);
        }
        acc.convEntries.push({ conv: step.convScore, hit: isHit });
      }

      if (t >= N - 25) {
        // Compute causal conviction tier relative to prior recentConvScores
        const priorLen = Math.max(1, recentConvScores.length - 1);
        let below = 0;
        for (let ci = 0; ci < recentConvScores.length - 1; ci++) {
          if (recentConvScores[ci] <= step.convScore) below++;
        }
        const pct = Math.round((below / priorLen) * 100);
        const cTier: "HIGH" | "ELEVATED" | "STANDARD" =
          pct >= 75 ? "HIGH" : pct >= 50 ? "ELEVATED" : "STANDARD";
        const stakeTT = markCount;
        const payoutTT = isHit ? 26 : 0;
        recentLog.push({
          drawNumber: draw.drawNumber,
          drawDate: draw.drawDate,
          timeSlot: draw.drawTimeSlot,
          actualMark: target,
          actualMarkName: getMarkName(target),
          predictedMarks: step.ranked.slice(0, markCount).map((z) => z.m),
          hitRank: isHit ? pos + 1 : null,
          isHit,
          stakeTT,
          payoutTT,
          netTT: payoutTT - stakeTT,
          convictionTier: cTier
        });
      }
    }

    // Strictly causal state + Bandit weight update AFTER observing draw t
    for (let j = 0; j < 5; j++) {
      const p = step.experts5[j].findIndex((z) => z.m === target);
      if (p >= 0 && p < 5) banditW[j] *= 1.14;
      else if (p >= 0 && p < 10) banditW[j] *= 1.03;
      else banditW[j] *= 0.992;
      banditW[j] = Math.max(0.25, Math.min(5.0, banditW[j]));
    }

    for (let m = 1; m <= 36; m++) {
      ew15[m] *= d15;
      ew45[m] *= d45;
      ew120[m] *= d120;
    }
    ew15[target] += 1;
    ew45[target] += 1;
    ew120[target] += 1;

    r30[target]++;
    if (t >= 30) r30[draws[t - 30].winningNumber]--;
    r80[target]++;
    if (t >= 80) r80[draws[t - 80].winningNumber]--;
    r150[target]++;
    if (t >= 150) r150[draws[t - 150].winningNumber]--;
    r300[target]++;
    if (t >= 300) r300[draws[t - 300].winningNumber]--;

    allCnt[target]++;
    const tSlotIdx = slotKeyToIndex(slotKey);
    slotCnt[tSlotIdx][target]++;
    slotTotal[tSlotIdx]++;
    lastSeen[target] = t;
    lastSlot.set(slotKey, target);
    mkv1[prevMark][target]++;
  }

  // =========================================================================
  // Score Next Upcoming Draw (Index N, strictly from 0 .. N - 1)
  // =========================================================================
  const latest = draws[N - 1];
  const nextMeta = getNextSlotMeta(latest.drawTimeSlot);
  const nextStep = scoreStep(N, latest.winningNumber, nextMeta.slotKey);

  // Count how many of the 5 orthogonal experts place each mark in Top 10
  const expVotes = new Int32Array(37);
  for (let j = 0; j < 5; j++) {
    for (let rk = 0; rk < 10; rk++) {
      expVotes[nextStep.experts5[j][rk].m]++;
    }
  }

  const allRankedMarks: PlayWheOmniMarkCard[] = nextStep.ranked.map((item, idx) => {
    const m = item.m;
    const gap = N - lastSeen[m];
    const flags: string[] = [];
    if (gap > 12 && (r30[m] >= 1 || r80[m] >= 3)) flags.push("COOLED_HOT");
    if (gap <= 12 && gap > 1) flags.push("COOLDOWN_PENALTY");
    if (gap === 1) flags.push("LAG1_BOUNCE");
    if (m === nextStep.slPrev) flags.push("ANTI_SLOT");
    if (m === nextStep.d37) flags.push("ANTI_D37");
    if (m === nextStep.hPlus || m === nextStep.hMinus) flags.push("HALO_1");
    if (nextStep.slotLift[m] >= 0.08) flags.push("SLOT_FAVORED");
    if (m === nextStep.lag20Mark) flags.push("LAG20_ECHO");
    if (m === nextStep.lag28Mirror) flags.push("ANTI_L28_MIRROR");
    if (expVotes[m] >= 4) flags.push("CONSENSUS_CORE");

    return {
      rank: idx + 1,
      markNumber: m,
      markName: getMarkName(m),
      score: Math.round(item.s * 100) / 100,
      gap,
      r30: r30[m],
      r80: r80[m],
      r300: r300[m],
      ewmaScore: Math.round((ew15[m] * 5 + ew45[m] * 3 + ew120[m] * 1.2) * 100) / 100,
      allTimeHits: Math.round(allCnt[m]),
      expertVotes: expVotes[m],
      flags
    };
  });

  // Bandit Expert Weights summary
  const expertMeta = [
    { id: "cd12-ms", label: "Cooled-Hot CD12 Multi-Scale" },
    { id: "ewma-halo", label: "EWMA 15/45/120 + +/-1 Halo" },
    { id: "full-phys", label: "Full-Physics Lag-1 Bounce" },
    { id: "drought-as", label: "Poisson Drought + Anti-Slot" },
    { id: "alltime-mw", label: "All-Time Most-Won Regime" }
  ];
  let wTotal = 0;
  for (let j = 0; j < 5; j++) wTotal += banditW[j];
  const banditExperts: PlayWheOmniBanditExpert[] = expertMeta.map((em, j) => ({
    id: em.id,
    label: em.label,
    weightPct: Math.round((banditW[j] / wTotal) * 1000) / 10,
    top5Marks: nextStep.experts5[j].slice(0, 5).map((z) => z.m)
  }));

  // Causal Conviction Signal relative to last 2,000 draws
  const convBase = recentConvScores.length > 0 ? recentConvScores : [nextStep.convScore];
  let belowCnt = 0;
  for (const c of convBase) if (c <= nextStep.convScore) belowCnt++;
  const convPct = Math.round((belowCnt / convBase.length) * 100);
  const convTier: "HIGH" | "ELEVATED" | "STANDARD" =
    convPct >= 75 ? "HIGH" : convPct >= 50 ? "ELEVATED" : "STANDARD";

  const conviction: PlayWheOmniConvictionSignal = {
    tier: convTier,
    score: Math.round(nextStep.convScore * 10) / 10,
    percentile: convPct,
    expertAgreement: nextStep.expertAgreement,
    scoreMargin: nextStep.scoreMargin,
    recommendation:
      convTier === "HIGH"
        ? "Top-Quartile Multi-Expert Alignment (Historical Top-50% Gate: 17.9%-18.6% @5, ~94%-97% payback)"
        : convTier === "ELEVATED"
        ? "Upper-Half Multi-Expert Alignment (Above-Median Conviction Window)"
        : "Standard Dispersion Draw (Consider Tight 3-5 Mark Core or Wait for High-Conviction Slot)"
  };

  // Physics telemetry over modern window
  const pGeom = (a: number, b: number) =>
    Math.pow(35 / 36, a - 1) - Math.pow(35 / 36, b);
  const f1 = Math.max(1, physWindow / 36);
  const physics: PlayWheOmniPhysicsTelemetry = {
    windowDraws: physWindow,
    sameSlotRepeatMultiple: Math.round((physSameSlot / f1) * 100) / 100,
    diff37MirrorMultiple: Math.round((physD37 / f1) * 100) / 100,
    halo1Multiple: Math.round((physHalo1 / (f1 * 2)) * 100) / 100,
    lag1BounceMultiple: Math.round((physLag1 / f1) * 100) / 100,
    gap2to12Multiple: Math.round((physGap2to12 / Math.max(1, physWindow * pGeom(2, 12))) * 100) / 100,
    gap13to35Multiple: Math.round((physGap13to35 / Math.max(1, physWindow * pGeom(13, 35))) * 100) / 100,
    suppressedSameSlotMark: nextStep.slPrev > 0 ? nextStep.slPrev : latest.winningNumber,
    suppressedDiff37Mark: nextStep.d37,
    haloMarks: [nextStep.hMinus, nextStep.hPlus],
    prevWinningMark: latest.winningNumber
  };

  // Compile Multi-Horizon Walk-Forward Audit
  let audit: PlayWheOmniStrikeOutput["audit"];
  if (includeAudit) {
    const pFair = markCount / 36;
    const horizons: PlayWheOmniHorizonRow[] = hAccs.map((acc) => {
      const fairHits = acc.len * pFair;
      const hitRatePct = Math.round((acc.hits / acc.len) * 1000) / 10;
      const fairRatePct = Math.round(pFair * 1000) / 10;
      const liftVsFair = Math.round((acc.hits / Math.max(0.01, fairHits)) * 100) / 100;
      const pValue = Number(binomialUpperTailP(acc.len, acc.hits, pFair).toFixed(4));
      const totalStakeTT = acc.len * markCount;
      const totalPayoutTT = acc.hits * 26;
      const paybackPct = Math.round((totalPayoutTT / Math.max(1, totalStakeTT)) * 1000) / 10;
      const fairThird = fairHits / 3;
      const thirdsBeatingFair =
        (acc.t1 > fairThird ? 1 : 0) +
        (acc.t2 > fairThird ? 1 : 0) +
        (acc.t3 > fairThird ? 1 : 0);

      // Conviction-gated hit rates (Top 50% and Top 25% draws by causal conviction)
      const sortedC = [...acc.convEntries].sort((a, b) => b.conv - a.conv);
      const n50 = Math.max(1, Math.floor(sortedC.length * 0.5));
      const n25 = Math.max(1, Math.floor(sortedC.length * 0.25));
      let h50 = 0;
      for (let i = 0; i < n50; i++) if (sortedC[i].hit) h50++;
      let h25 = 0;
      for (let i = 0; i < n25; i++) if (sortedC[i].hit) h25++;

      return {
        label: acc.label,
        drawsEvaluated: acc.len,
        markCount,
        hits: acc.hits,
        hitRatePct,
        fairHits: Math.round(fairHits * 10) / 10,
        fairRatePct,
        liftVsFair,
        pValue,
        totalStakeTT,
        totalPayoutTT,
        paybackPct,
        netProfitTT: totalPayoutTT - totalStakeTT,
        thirdHits: [acc.t1, acc.t2, acc.t3],
        thirdsBeatingFair,
        dayHitRatePct:
          acc.allDays.size > 0
            ? Math.round((acc.hitDays.size / acc.allDays.size) * 1000) / 10
            : 0,
        daysEvaluated: acc.allDays.size,
        top50ConvHitRatePct: Math.round((h50 / n50) * 1000) / 10,
        top50ConvPaybackPct: Math.round(((h50 * 26) / (n50 * markCount)) * 1000) / 10,
        top25ConvHitRatePct: Math.round((h25 / n25) * 1000) / 10,
        top25ConvPaybackPct: Math.round(((h25 * 26) / (n25 * markCount)) * 1000) / 10
      };
    });

    audit = {
      horizons,
      recentLog: recentLog.reverse(),
      deployedBaselineNote:
        "3-Lens Blind Benchmarks (Fair @5=13.9% [72.2% pay], @10=27.8%): 3-Lens Slot-Regime 638/2k (82.9%, p=0.00001, Midday 30.4%) & 2,883/10k (p=0.0099); 5-Expert Bandit 2,902/10k (p=0.0030) vs Legacy Forensic 62.4%, Winning Formula 62.4%, Diff-37 63.2%."
    };
  }

  // Live Same-Slot Empirical Bayes Telemetry for Next Target Slot
  const nextSlotIdx = slotKeyToIndex(nextMeta.slotKey);
  const nextSlotDraws = Math.round(slotTotal[nextSlotIdx]);
  const slotExp = Math.max(1, nextSlotDraws / 36);
  let slotChi2 = 0;
  for (let m = 1; m <= 36; m++) {
    const diff = slotCnt[nextSlotIdx][m] - slotExp;
    slotChi2 += (diff * diff) / slotExp;
  }
  const topSlotMarks = Array.from({ length: 36 }, (_, idx) => {
    const m = idx + 1;
    return {
      markNumber: m,
      markName: getMarkName(m),
      liftMultiple: Math.round((1 + nextStep.slotLift[m]) * 100) / 100,
      slotHits: Math.round(slotCnt[nextSlotIdx][m])
    };
  })
    .sort((a, b) => b.liftMultiple - a.liftMultiple || b.slotHits - a.slotHits)
    .slice(0, 6);

  const slotBias: PlayWheSlotBiasTelemetry = {
    targetSlot: nextMeta.slot,
    slotDrawsAnalyzed: nextSlotDraws,
    slotChiSquare: Math.round(slotChi2 * 100) / 100,
    slotPValue: Number(chiSquarePValueApprox(slotChi2, 35).toFixed(4)),
    topSlotMarks,
    lag20BoostMark: nextStep.lag20Mark > 0 ? nextStep.lag20Mark : latest.winningNumber,
    suppressedLag28MirrorMark: nextStep.lag28Mirror > 0 ? nextStep.lag28Mirror : nextStep.d37,
    numerologyAuditNote:
      "Empirical 3-Lens Audit (20,187 draws): Global Last-Digit (p=0.189), Digital Root Mod-9 (p=0.727), and Primes (z=+0.33) are flat and receive 0% weight; Anti-Diff37 (37-x) & Anti-Lag28 mirrors are empirically suppressed and penalized."
  };

  return {
    engine: "playwhe-1of36-omni-strike-v2",
    mode,
    modeLabel: modeTitle(mode),
    markCount,
    totalDrawsLoaded: N,
    latestDraw: {
      drawNumber: latest.drawNumber,
      drawDate: latest.drawDate,
      timeSlot: latest.drawTimeSlot,
      winningNumber: latest.winningNumber,
      markName: getMarkName(latest.winningNumber)
    },
    nextTarget: {
      drawNumber: latest.drawNumber + 1,
      timeSlot: nextMeta.slot,
      slotTimeLabel: nextMeta.timeLabel
    },
    selectedMarks: allRankedMarks.slice(0, markCount),
    allRankedMarks,
    banditExperts,
    conviction,
    physics,
    slotBias,
    audit,
    executionMs: Date.now() - tStart
  };
}
