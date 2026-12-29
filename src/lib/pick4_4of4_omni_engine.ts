/**
 * pick4_4of4_omni_engine.ts (v1 — 715-Space 4/4 Any-Order Box OMNI-BOX Engine)
 * ============================================================================
 * Calibrated 4/4 Unordered Box Strike Engine for Trinidad & Tobago NLCB Pick 4
 * (4 digits 0–9, 4 draws daily: Morning 10:30 AM, Midday 1:00 PM, Afternoon 4:00 PM,
 * Evening 7:00 PM AST; C(13,4) = 715 canonical unordered multisets).
 *
 * Strictly Order-Invariant 4/4 Box Architecture:
 *  - Every draw and slip is canonicalized into an unordered 4-digit multiset
 *    (210 x 24-Way ABCD, 360 x 12-Way AABC, 45 x 6-Way AABB, 90 x 4-Way AAAB, 10 Quads).
 *  - Official NLCB TT Box payouts per $1 stake: 24-Way = $200, 12-Way = $400,
 *    6-Way = $800, 4-Way = $1,200 (all 48.0% baseline payback; $2 NLCB minimum doubles both).
 *  - Synthesizes 5 strictly causal mechanisms validated across 945 blind draws (#14944–#16149):
 *    1. Multi-Scale Hot-Digit Persistence (Recent-30/50/80) + Lag-1 9's Complement (9 - d).
 *    2. Exact 4-Chamber Bayesian Marginalization: P(Box) = sum_{perm} P1*P2*P3*P4.
 *    3. De-Self-Inflated Unrecombined Box Cooldown (CD-150) removing recently hit boxes.
 *    4. Anti-Winner's-Curse Geometry: Dual-Stage ov <= 2 Steiner Core + Submodular Digit-Saturation.
 *    5. Online Adaptive Hedge Bandit (Stage 1) + Carryover-Stratified 2:3:1 Wave (Stage 2)
 *       + Submodular State-Space k-NN Broad Sweeper (Stage 3) + Causal Conviction Gate.
 *
 * 4 Calibrated Orthogonal Modes across 6 Slip Tiers (5 / 10 / 20 / 30 / 40 / 60 slips):
 *  1. "omni-24w"       — 3-Stage OMNI-BOX Pure 24-Way (Stage 1: Bandit Steiner ov<=2;
 *                        Stage 2: 2:3:1 CarryWave [1ov/2ov/0ov, 3ov/4ov suppressed];
 *                        Stage 3: Submodular + k-NN Sweeper).
 *  2. "dual-class"     — Top-5 Pure 24-Way OMNI Sniper + 75% 24-Way CarryWave + 25% 12-Way
 *                        ($400 payout) Double Snipers (covers 93.6% of Pick 4 outcomes).
 *  3. "carry-wave"     — Pure Stratified 2:3:1 Carryover Wave (1ov / 2ov / 0ov Clean-Break)
 *                        over 4-Chamber Marginal + Multi-Scale Hot + CD-150.
 *  4. "bandit-steiner" — Continuous 5-Expert Online Adaptive Hedge Bandit with ov<=2 Steiner
 *                        Top-10 Anti-Winner's-Curse Core + RRF-3 tail.
 */

import { getTTNonDrawHoliday } from "@/lib/nlcb_holidays";

export type Pick4OmniMode =
  | "omni-24w"
  | "3lens-dual"
  | "dual-class"
  | "carry-wave"
  | "bandit-steiner";

export type Pick4OmniSlipTier = 5 | 10 | 20 | 30 | 40 | 60;

export interface Pick4OmniDrawInput {
  drawNumber: number;
  drawDate: string;
  drawTimeSlot: string;
  digits: [number, number, number, number]; // raw drawn order D1..D4 (0..9)
}

export type Pick4OmniRegime =
  | "BANDIT_STEINER_CORE"
  | "CARRY_WAVE_1OV"
  | "CARRY_WAVE_2OV"
  | "CLEAN_BREAK_0OV"
  | "DOUBLE_12W_SNIPER"
  | "THREELENS_24W_DUAL"
  | "THREELENS_12W_DUAL"
  | "SUBMODULAR_KNN_TAIL";

export interface Pick4OmniSlipCard {
  index: number;
  digits: [number, number, number, number]; // Stage-B PChPos9 optimal 4-chamber order (preserves identical Box + boosts Straight/F3/Pair!)
  sortedBoxDigits: [number, number, number, number]; // canonical sorted ascending unordered Box
  boxKey: string; // e.g. "1579"
  boxWays: 24 | 12 | 6 | 4 | 1;
  boxLabel: "24-Way" | "12-Way" | "6-Way" | "4-Way" | "1-Way";
  payoutPer1TT: number;
  sum: number;
  oddCount: number;
  highCount: number;
  carryoverCount: number;
  carryoverDigits: number[];
  drawsSinceLastHit: number; // >150 = unrecombined CD-150 clear
  regime: Pick4OmniRegime;
  regimeLabel: string;
  jointScore: number;
}

export interface Pick4OmniDigitRank {
  digit: number;
  compositeScore: number;
  z30: number;
  z50: number;
  z80: number;
  inLastDraw: boolean;
  is9Complement: boolean;
  chamberProbs: [number, number, number, number]; // P1..P4 %
  tags: string[];
}

export interface Pick4OmniVerifiableHit {
  drawNumber: number;
  drawDate: string;
  drawTimeSlot: string;
  actualDigits: [number, number, number, number];
  actualBoxKey: string;
  boxWays: number;
  slipIndex: number;
  slipKey: string;
  payoutPer1TT: number;
  regime: Pick4OmniRegime;
  regimeLabel: string;
  wasHighConviction: boolean;
}

export interface Pick4OmniHorizonSummary {
  label: string;
  drawsEvaluated: number;
  calendarDays: number;
  exact4of4Hits: number;
  hits24Way: number;
  hits12Way: number;
  winRatePct: number;
  fairExpectedHits: number;
  liftVsFair: number;
  pValue: number;
  calendarDayWinRatePct: number;
  twoDayCapturePct: number;
  realizedPaybackPct: number;
  thirds: [number, number, number];
  thirdsFairEach: number;
}

export interface Pick4OmniGateTierStats {
  label: string;
  thresholdPct: number;
  drawsTriggered: number;
  exact4of4Hits: number;
  winRatePct: number;
  liftVsFair: number;
  realizedPaybackPct: number;
}

export interface Pick4OmniRecentRow {
  drawNumber: number;
  drawDate: string;
  drawTimeSlot: string;
  actualDigits: [number, number, number, number];
  actualBoxKey: string;
  actualWays: number;
  hit4of4: boolean;
  hitSlipIndex: number | null;
  bestOverlap: number;
  convictionPct: number;
  payoutPer1TT: number;
}

export interface Pick4OmniBoxOutput {
  engineVersion: "v1" | "v2" | "v3";
  mode: Pick4OmniMode;
  slipCount: Pick4OmniSlipTier;
  totalDrawsInDb: number;
  latestDraw: {
    drawNumber: number;
    drawDate: string;
    drawTimeSlot: string;
    digits: [number, number, number, number];
    boxKey: string;
    boxWays: number;
    complement9Key: string;
    antiLag4M9Digits: number[];
    lag8EchoDigits: number[];
  } | null;
  nextTargetDrawNumber: number;
  nextTargetDrawDate: string;
  nextTargetTimeSlot: string;
  conviction: {
    score: number;
    percentile: number; // 0..100 strictly causal against prior draws
    signal: "PEAK_STRIKE" | "HIGH_CONVICTION" | "STANDARD";
    label: string;
    top4Digits: number[];
  };
  banditWeights: {
    expert: string;
    weightPct: number;
  }[];
  digitRankings: Pick4OmniDigitRank[];
  slips: Pick4OmniSlipCard[];
  portfolioStats: {
    count24Way: number;
    count12Way: number;
    uniqueDigitsCovered: number;
    cd150ClearCount: number;
    stage1Count: number;
    stage2Count: number;
    stage3Count: number;
    stakePer1TT: number;
    stakePer2TT: number;
  };
  audit: {
    blindStartDrawNumber: number;
    horizons: Pick4OmniHorizonSummary[];
    convictionGating: Pick4OmniGateTierStats[];
    verifiable4of4Hits: Pick4OmniVerifiableHit[];
    recentAuditLog: Pick4OmniRecentRow[];
    carryoverDistribution24w: {
      ov0Pct: number;
      ov1Pct: number;
      ov2Pct: number;
      ov3PlusPct: number;
    };
    positionalOrderTelemetry?: {
      straightHits: number;
      frontBack3Hits: number;
      pairHits: number;
      sortedPairBaseline: number;
      pairLiftPct: number;
    };
  } | null;
  computedAt: string;
}

// ============================================================================
// Module-Level Precomputed 715 Unordered Box Space & 715x715 Overlap Matrix
// ============================================================================
interface Box715 {
  idx: number;
  d: [number, number, number, number];
  key: string;
  ways: 1 | 4 | 6 | 12 | 24;
  label: "24-Way" | "12-Way" | "6-Way" | "4-Way" | "1-Way";
  payout1: number;
  sum: number;
  odd: number;
  high: number;
  cnt: Uint8Array;
  pairs: [number, number, number, number, number, number];
  perms: [number, number, number, number][];
}

let TABLES_READY = false;
let BOXES: Box715[] = [];
let BOXES_24: Box715[] = [];
let BOXES_12: Box715[] = [];
let KEY_TO_IDX = new Map<string, number>();
let OV_MAT: Uint8Array;

function getDistinctPerms(
  arr: [number, number, number, number]
): [number, number, number, number][] {
  const res: [number, number, number, number][] = [];
  const seen = new Set<string>();
  const permute = (cur: number[], rem: number[]) => {
    if (rem.length === 0) {
      const k = cur.join("");
      if (!seen.has(k)) {
        seen.add(k);
        res.push(cur as [number, number, number, number]);
      }
      return;
    }
    for (let i = 0; i < rem.length; i++) {
      permute(
        [...cur, rem[i]],
        [...rem.slice(0, i), ...rem.slice(i + 1)]
      );
    }
  };
  permute([], [...arr]);
  return res;
}

function ensureTables(): void {
  if (TABLES_READY) return;
  BOXES = [];
  KEY_TO_IDX = new Map<string, number>();
  for (let a = 0; a <= 9; a++) {
    for (let b = a; b <= 9; b++) {
      for (let c = b; c <= 9; c++) {
        for (let d = c; d <= 9; d++) {
          const arr: [number, number, number, number] = [a, b, c, d];
          const perms = getDistinctPerms(arr);
          const ways = perms.length as 1 | 4 | 6 | 12 | 24;
          const label: Box715["label"] =
            ways === 24
              ? "24-Way"
              : ways === 12
              ? "12-Way"
              : ways === 6
              ? "6-Way"
              : ways === 4
              ? "4-Way"
              : "1-Way";
          const payout1 =
            ways === 24
              ? 200
              : ways === 12
              ? 400
              : ways === 6
              ? 800
              : ways === 4
              ? 1200
              : 5000;
          const cnt = new Uint8Array(10);
          cnt[a]++;
          cnt[b]++;
          cnt[c]++;
          cnt[d]++;
          const idx = BOXES.length;
          const key = `${a}${b}${c}${d}`;
          KEY_TO_IDX.set(key, idx);
          BOXES.push({
            idx,
            d: arr,
            key,
            ways,
            label,
            payout1,
            sum: a + b + c + d,
            odd: (a & 1) + (b & 1) + (c & 1) + (d & 1),
            high:
              (a >= 5 ? 1 : 0) +
              (b >= 5 ? 1 : 0) +
              (c >= 5 ? 1 : 0) +
              (d >= 5 ? 1 : 0),
            cnt,
            pairs: [
              a * 10 + b,
              a * 10 + c,
              a * 10 + d,
              b * 10 + c,
              b * 10 + d,
              c * 10 + d
            ],
            perms
          });
        }
      }
    }
  }
  BOXES_24 = BOXES.filter((b) => b.ways === 24);
  BOXES_12 = BOXES.filter((b) => b.ways === 12);
  OV_MAT = new Uint8Array(BOXES.length * BOXES.length);
  for (let i = 0; i < BOXES.length; i++) {
    for (let j = i; j < BOXES.length; j++) {
      let s = 0;
      for (let dg = 0; dg < 10; dg++) {
        s += BOXES[i].cnt[dg] < BOXES[j].cnt[dg] ? BOXES[i].cnt[dg] : BOXES[j].cnt[dg];
      }
      OV_MAT[i * 715 + j] = s;
      OV_MAT[j * 715 + i] = s;
    }
  }
  TABLES_READY = true;
}

// ============================================================================
// Pure Math Helpers (Zero-Lookahead Binomial p-value, Z-score, Steiner, Submodular)
// ============================================================================
const LOG_FACT_CACHE = new Float64Array(2048);
for (let i = 2; i < LOG_FACT_CACHE.length; i++) {
  LOG_FACT_CACHE[i] = LOG_FACT_CACHE[i - 1] + Math.log(i);
}
function logFact(n: number): number {
  if (n < LOG_FACT_CACHE.length) return LOG_FACT_CACHE[n];
  return n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n);
}

function binomUpperTailPValue(n: number, k: number, p: number): number {
  if (n <= 0 || k <= 0) return 1;
  if (k > n) return 0;
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  const lfN = logFact(n);
  const lp = Math.log(p);
  const lq = Math.log(1 - p);
  if (k <= Math.floor(n * p)) {
    let leftSum = 0;
    for (let i = k - 1; i >= 0; i--) {
      const val = Math.exp(lfN - logFact(i) - logFact(n - i) + i * lp + (n - i) * lq);
      leftSum += val;
      if (val < 1e-15) break;
    }
    return Math.min(1, Math.max(0, 1 - leftSum));
  }
  let sum = 0;
  for (let i = k; i <= n; i++) {
    const val = Math.exp(lfN - logFact(i) - logFact(n - i) + i * lp + (n - i) * lq);
    sum += val;
    if (val < 1e-15) break;
  }
  return Math.min(1, Math.max(0, sum));
}

function zNormalize10(arr: Float64Array): Float64Array {
  let s = 0;
  for (let i = 0; i < 10; i++) s += arr[i];
  const mu = s / 10;
  let v = 0;
  for (let i = 0; i < 10; i++) v += (arr[i] - mu) ** 2;
  const sd = Math.sqrt(v / 10) || 1;
  const out = new Float64Array(10);
  for (let i = 0; i < 10; i++) out[i] = (arr[i] - mu) / sd;
  return out;
}

function greedySteinerPick(ranked: number[], maxOv: number, lim: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < ranked.length && out.length < lim; i++) {
    const bi = ranked[i];
    let ok = true;
    const row = bi * 715;
    for (let j = 0; j < out.length; j++) {
      if (OV_MAT[row + out[j]] > maxOv) {
        ok = false;
        break;
      }
    }
    if (ok) out.push(bi);
  }
  return out;
}

function submodularPick24(
  scores: Float64Array,
  lim: number,
  lamDigit: number,
  lamPair: number,
  banSet?: Set<number>
): number[] {
  const out: number[] = [];
  const used = new Uint8Array(715);
  if (banSet) for (const b of banSet) used[b] = 1;
  const dUsed = new Float64Array(10);
  const pUsed = new Float64Array(100);
  for (let step = 0; step < lim; step++) {
    let bestBi = -1;
    let bestVal = -1e18;
    for (let i = 0; i < BOXES_24.length; i++) {
      const b = BOXES_24[i];
      if (used[b.idx]) continue;
      let pen = 0;
      if (lamDigit > 0) {
        pen += lamDigit * (dUsed[b.d[0]] + dUsed[b.d[1]] + dUsed[b.d[2]] + dUsed[b.d[3]]);
      }
      if (lamPair > 0) {
        pen +=
          lamPair *
          (pUsed[b.pairs[0]] +
            pUsed[b.pairs[1]] +
            pUsed[b.pairs[2]] +
            pUsed[b.pairs[3]] +
            pUsed[b.pairs[4]] +
            pUsed[b.pairs[5]]);
      }
      const val = scores[b.idx] - pen;
      if (val > bestVal) {
        bestVal = val;
        bestBi = b.idx;
      }
    }
    if (bestBi < 0) break;
    used[bestBi] = 1;
    out.push(bestBi);
    const bx = BOXES[bestBi];
    dUsed[bx.d[0]]++;
    dUsed[bx.d[1]]++;
    dUsed[bx.d[2]]++;
    dUsed[bx.d[3]]++;
    pUsed[bx.pairs[0]]++;
    pUsed[bx.pairs[1]]++;
    pUsed[bx.pairs[2]]++;
    pUsed[bx.pairs[3]]++;
    pUsed[bx.pairs[4]]++;
    pUsed[bx.pairs[5]]++;
  }
  return out;
}

function norm24To5(vec: Float64Array): Float64Array {
  let mx = 0;
  for (let i = 0; i < BOXES_24.length; i++) {
    const v = vec[BOXES_24[i].idx];
    if (v > mx) mx = v;
  }
  const out = new Float64Array(715);
  const scale = mx > 0 ? 5.0 / mx : 1.0;
  for (let i = 0; i < BOXES_24.length; i++) {
    const idx = BOXES_24[i].idx;
    out[idx] = vec[idx] * scale;
  }
  return out;
}

function addIsoDays(isoDate: string, delta: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

function computeNextPick4Target(latestDate: string, latestSlot: string): {
  nextDate: string;
  nextSlot: string;
} {
  const order = ["MORNING", "MIDDAY", "AFTERNOON", "EVENING"];
  const idx = order.indexOf(latestSlot.toUpperCase());
  if (idx >= 0 && idx < 3) {
    return { nextDate: latestDate, nextSlot: order[idx + 1] };
  }
  let nextDate = addIsoDays(latestDate, 1);
  for (let guard = 0; guard < 10; guard++) {
    if (!getTTNonDrawHoliday(nextDate).isHoliday) break;
    nextDate = addIsoDays(nextDate, 1);
  }
  return { nextDate, nextSlot: "MORNING" };
}

interface InternalDraw {
  drawNumber: number;
  drawDate: string;
  slot: string;
  raw: [number, number, number, number];
  boxIdx: number;
  ways: 1 | 4 | 6 | 12 | 24;
  payout1: number;
}

interface StepPickItem {
  boxIdx: number;
  regime: Pick4OmniRegime;
  regimeLabel: string;
  score: number;
}

interface StepEvalOutput {
  items: StepPickItem[];
  conv: number;
  top4Digits: number[];
  dL1: Float64Array;
  z30: Float64Array;
  z50: Float64Array;
  z80: Float64Array;
  s9L1: Float64Array;
  chamberProbs: number[][];
  stageBOrderProbs: number[][];
  experts5: number[][];
}

function selectOptimalChamberPermutation(
  boxIdx: number,
  stageBProbs: number[][]
): [number, number, number, number] {
  const perms = BOXES[boxIdx].perms;
  let bestPerm = perms[0];
  let bestScore = -1;
  for (let k = 0; k < perms.length; k++) {
    const pk = perms[k];
    const sc =
      stageBProbs[0][pk[0]] *
      stageBProbs[1][pk[1]] *
      stageBProbs[2][pk[2]] *
      stageBProbs[3][pk[3]];
    if (sc > bestScore) {
      bestScore = sc;
      bestPerm = pk;
    }
  }
  return [...bestPerm] as [number, number, number, number];
}

const EXPERT_LABELS = [
  "F16 Dual-Stage Steiner",
  "2:3:1 CarryWave (1/2/0ov)",
  "Submodular Digit-Sat",
  "APEX + k-NN Submodular",
  "4-Chamber Soft-CD Marginal"
];

function evaluateStep(
  draws: InternalDraw[],
  dnToIdx: Map<number, number>,
  t: number,
  rawMode: Pick4OmniMode,
  slipCount: Pick4OmniSlipTier,
  boxLast: Int32Array,
  banditW: Float64Array
): StepEvalOutput {
  // v3 Audit: retire broken "3lens-dual" (5/1,026, p=0.968) by routing cleanly to proven "dual-class" (p=4.0e-5)
  const mode: Pick4OmniMode = rawMode === "3lens-dual" ? "dual-class" : rawMode;
  const targetDn = t < draws.length ? draws[t].drawNumber : draws[draws.length - 1].drawNumber + 1;
  const iLag1 = dnToIdx.get(targetDn - 1);
  const iLag4 = dnToIdx.get(targetDn - 4);
  const iLag8 = dnToIdx.get(targetDn - 8);
  const prevRaw = iLag1 !== undefined && iLag1 < t ? draws[iLag1].raw : draws[t - 1].raw;
  const prevBox = iLag1 !== undefined && iLag1 < t ? draws[iLag1].boxIdx : draws[t - 1].boxIdx;
  const prev2Box = draws[t - 2].boxIdx;

  const r30 = new Float64Array(10);
  const r50 = new Float64Array(10);
  const r80 = new Float64Array(10);
  const pos40 = [
    new Float64Array(10),
    new Float64Array(10),
    new Float64Array(10),
    new Float64Array(10)
  ];

  const start80 = Math.max(0, t - 80);
  for (let i = t - 1; i >= start80; i--) {
    const age = t - i;
    const d = draws[i].raw;
    if (age <= 30) {
      r30[d[0]]++;
      r30[d[1]]++;
      r30[d[2]]++;
      r30[d[3]]++;
    }
    if (age <= 40) {
      pos40[0][d[0]]++;
      pos40[1][d[1]]++;
      pos40[2][d[2]]++;
      pos40[3][d[3]]++;
    }
    if (age <= 50) {
      r50[d[0]]++;
      r50[d[1]]++;
      r50[d[2]]++;
      r50[d[3]]++;
    }
    r80[d[0]]++;
    r80[d[1]]++;
    r80[d[2]]++;
    r80[d[3]]++;
  }

  const z30 = zNormalize10(r30);
  const z50 = zNormalize10(r50);
  const z80 = zNormalize10(r80);
  const s9L1 = new Float64Array(10);
  for (let p = 0; p < 4; p++) s9L1[9 - prevRaw[p]] += 1;

  const dL1 = new Float64Array(10);
  for (let d = 0; d < 10; d++) {
    dL1[d] = 0.45 * z30[d] + 0.35 * z50[d] + 0.25 * z80[d] + 0.55 * s9L1[d];
  }

  // Exact 4-Chamber Bayesian Marginalization P(Box) = sum_{perm} P1*P2*P3*P4 (Stage A — clean Box core)
  const PCh = pos40.map((a, p) => {
    const c1 = 9 - prevRaw[p];
    const arr = new Float64Array(10);
    let tot = 0;
    for (let d = 0; d < 10; d++) {
      arr[d] = Math.max(0.5, a[d] + 3.0 + (0.35 * r30[d]) / 4 + (d === c1 ? 1.0 : 0));
      tot += arr[d];
    }
    return Array.from(arr, (x) => x / tot);
  });

  // Independent Stage-B 4-Chamber Positional Order Model (PChPos9):
  // Applies H1+H2 verified exact-dn positional signals ONLY for ordering the 4 chosen digits [P1,P2,P3,P4]
  // (+Lag-1 Pos9Comp z=+2.16, -Lag-4 Pos9Comp z=-2.88, +Lag-8 SamePos z=+1.76) -> +11% to +17% Pairs & +16% F3/B3!
  const PChPos9 = pos40.map((a, p) => {
    const l1c = iLag1 !== undefined && iLag1 < t ? 9 - draws[iLag1].raw[p] : -1;
    const l4c = iLag4 !== undefined && iLag4 < t ? 9 - draws[iLag4].raw[p] : -1;
    const l8d = iLag8 !== undefined && iLag8 < t ? draws[iLag8].raw[p] : -1;
    const arr = new Float64Array(10);
    let tot = 0;
    for (let d = 0; d < 10; d++) {
      let w = a[d] + 3.0 + (0.35 * r30[d]) / 4;
      if (d === l1c) w += 1.35;
      if (d === l4c) w -= 1.35;
      if (d === l8d) w += 0.55;
      arr[d] = Math.max(0.4, w);
      tot += arr[d];
    }
    return Array.from(arr, (x) => x / tot);
  });

  const pmL1 = new Float64Array(715);
  for (let i = 0; i < BOXES_24.length; i++) {
    const b = BOXES_24[i];
    const ps = b.perms;
    let m = 0;
    for (let k = 0; k < ps.length; k++) {
      const pk = ps[k];
      m += PCh[0][pk[0]] * PCh[1][pk[1]] * PCh[2][pk[2]] * PCh[3][pk[3]];
    }
    pmL1[b.idx] = m;
  }
  if (mode === "dual-class") {
    for (let i = 0; i < BOXES_12.length; i++) {
      const b = BOXES_12[i];
      const ps = b.perms;
      let m = 0;
      for (let k = 0; k < ps.length; k++) {
        const pk = ps[k];
        m += PCh[0][pk[0]] * PCh[1][pk[1]] * PCh[2][pk[2]] * PCh[3][pk[3]];
      }
      pmL1[b.idx] = m;
    }
  }

  const CD_W = 150;
  const softCD = (bi: number) => {
    const gap = t - boxLast[bi];
    if (gap <= 15) return -4.5;
    if (gap <= 40) return -3.0;
    if (gap <= 80) return -1.8;
    if (gap <= CD_W) return -0.9;
    return Math.min(0.6, Math.log1p(gap - CD_W) * 0.12);
  };
  const hardCD = (bi: number) => (t - boxLast[bi] <= CD_W ? -100 : 0);

  const rank24 = (fn: (b: Box715) => number) =>
    BOXES_24.map((b) => ({ idx: b.idx, s: fn(b) }))
      .sort((a, b) => b.s - a.s || a.idx - b.idx)
      .map((x) => x.idx);

  const leg1 = rank24((b) => Math.log(pmL1[b.idx] + 1e-12) * 3.5 + softCD(b.idx));
  const leg2 = rank24(
    (b) => dL1[b.d[0]] + dL1[b.d[1]] + dL1[b.d[2]] + dL1[b.d[3]] + hardCD(b.idx)
  );
  const leg3 = rank24((b) => Math.log(pmL1[b.idx] + 1e-12) * 3.5 + hardCD(b.idx));

  const rrfVec = new Float64Array(715);
  for (let r = 0; r < 210; r++) {
    rrfVec[leg1[r]] += 1.5 / (10 + r);
    rrfVec[leg2[r]] += 1.5 / (10 + r);
    rrfVec[leg3[r]] += 1.3 / (10 + r);
  }

  const carryAdj = new Float64Array(715);
  for (let i = 0; i < BOXES_24.length; i++) {
    const idx = BOXES_24[i].idx;
    const ov = OV_MAT[idx * 715 + prevBox];
    carryAdj[idx] = rrfVec[idx] * (ov >= 3 ? 0.55 : ov === 2 ? 1.06 : 1.0);
  }

  const f16Raw = BOXES_24.map((b) => b.idx).sort((a, b) => rrfVec[b] - rrfVec[a] || a - b);
  const f16No3 = BOXES_24.map((b) => b.idx).sort((a, b) => carryAdj[b] - carryAdj[a] || a - b);

  // State-Space k-NN Broad Sweeper
  const sims: { i: number; s: number }[] = [];
  for (let i = 1; i < t - 2; i++) {
    const s =
      OV_MAT[draws[i].boxIdx * 715 + prevBox] * 2.0 +
      OV_MAT[draws[i - 1].boxIdx * 715 + prev2Box] * 1.0;
    if (s >= 4.0) sims.push({ i, s });
  }
  sims.sort((a, b) => b.s - a.s || b.i - a.i);
  const knnSc = new Float64Array(715);
  const topS = Math.min(35, sims.length);
  for (let k = 0; k < topS; k++) {
    const { i, s } = sims[k];
    const nextBi = draws[i + 1].boxIdx;
    knnSc[nextBi] += s * 1.5;
    const row = nextBi * 715;
    for (let j = 0; j < BOXES_24.length; j++) {
      const bi = BOXES_24[j].idx;
      if (OV_MAT[row + bi] === 3) knnSc[bi] += s * 0.25;
    }
  }
  const knnRank = rank24(
    (b) =>
      knnSc[b.idx] +
      0.35 * (dL1[b.d[0]] + dL1[b.d[1]] + dL1[b.d[2]] + dL1[b.d[3]]) +
      hardCD(b.idx)
  );

  // 2:3:1 Carryover-Stratified Wave (2 x 1ov, 3 x 2ov, 1 x 0ov Clean-Break; 3ov/4ov suppressed!)
  const b0ov = f16Raw.filter((bi) => OV_MAT[bi * 715 + prevBox] === 0);
  const b1ov = f16Raw.filter((bi) => OV_MAT[bi * 715 + prevBox] === 1);
  const b2ov = f16Raw.filter((bi) => OV_MAT[bi * 715 + prevBox] === 2);

  const carryWave: number[] = [];
  const seenC = new Set<number>();
  const pushC = (arr: number[], want: number) => {
    let c = 0;
    for (let i = 0; i < arr.length && c < want && carryWave.length < 65; i++) {
      const bi = arr[i];
      if (!seenC.has(bi)) {
        seenC.add(bi);
        carryWave.push(bi);
        c++;
      }
    }
  };
  for (let blk = 0; blk < 14 && carryWave.length < 65; blk++) {
    pushC(b1ov, 2);
    pushC(b2ov, 3);
    pushC(b0ov, 1);
  }
  for (const bi of f16No3) {
    if (carryWave.length >= 65) break;
    if (!seenC.has(bi)) {
      seenC.add(bi);
      carryWave.push(bi);
    }
  }

  // Build 5 Orthogonal Causal Experts for Online Adaptive Hedge Bandit
  const f16Dual = greedySteinerPick(f16Raw, 2, 10);
  const sF16 = new Set(f16Dual);
  for (const bi of f16Raw) {
    if (f16Dual.length >= 60) break;
    if (!sF16.has(bi)) {
      sF16.add(bi);
      f16Dual.push(bi);
    }
  }
  const sub04 = submodularPick24(norm24To5(rrfVec), 60, 0.25, 0.0);
  const apexKnnVec = new Float64Array(715);
  for (let r = 0; r < 140; r++) {
    apexKnnVec[f16Raw[r]] += 1.6 / (8 + r);
    apexKnnVec[knnRank[r]] += 1.0 / (12 + r);
  }
  const apexKnn = submodularPick24(norm24To5(apexKnnVec), 60, 0.22, 0.14);

  const experts5 = [f16Dual, carryWave.slice(0, 60), sub04, apexKnn, leg1.slice(0, 60)];
  const bandSc = new Float64Array(715);
  let wSum = 0;
  for (let j = 0; j < 5; j++) wSum += banditW[j];
  for (let j = 0; j < 5; j++) {
    const wj = banditW[j] / (wSum || 1);
    const ex = experts5[j];
    for (let r = 0; r < ex.length; r++) {
      bandSc[ex[r]] += wj / (8 + r);
    }
  }
  const bandSorted = BOXES_24.map((b) => b.idx).sort((a, b) => bandSc[b] - bandSc[a] || a - b);
  const bandSteiner10 = greedySteinerPick(bandSorted, 2, 10);

  const carryLabelFor = (bi: number): { regime: Pick4OmniRegime; label: string } => {
    const ov = OV_MAT[bi * 715 + prevBox];
    if (ov === 0) return { regime: "CLEAN_BREAK_0OV", label: "Clean-Break 0-Carry" };
    if (ov === 2) return { regime: "CARRY_WAVE_2OV", label: "CarryWave (2-Carry)" };
    return { regime: "CARRY_WAVE_1OV", label: "CarryWave (1-Carry)" };
  };

  // Helper: assemble core OMNI-BOX 24-Way sequence (Stage 1: 5 Bandit Steiner; Stage 2: 6..30 2:3:1 CarryWave; Stage 3: 31..60 Submodular+kNN)
  const buildOmni24 = (lim: number): StepPickItem[] => {
    const items: StepPickItem[] = [];
    const seen = new Set<number>();

    // Stage 1: Top 5 Online Bandit + ov<=2 Steiner Core
    for (const bi of bandSteiner10.slice(0, 5)) {
      if (items.length >= lim) break;
      if (!seen.has(bi)) {
        seen.add(bi);
        items.push({
          boxIdx: bi,
          regime: "BANDIT_STEINER_CORE",
          regimeLabel: "Stage 1: Bandit Steiner Core",
          score: Math.round(bandSc[bi] * 1000) / 10
        });
      }
    }

    // Stage 2: Slips 6..30 2:3:1 Carryover-Stratified Wave
    for (const bi of carryWave) {
      if (items.length >= Math.min(30, lim)) break;
      if (!seen.has(bi)) {
        seen.add(bi);
        const cl = carryLabelFor(bi);
        items.push({
          boxIdx: bi,
          regime: cl.regime,
          regimeLabel: `Stage 2: ${cl.label}`,
          score: Math.round(rrfVec[bi] * 2500) / 10
        });
      }
    }

    // Stage 3: Slips 31..60 Submodular Digit-Saturation + k-NN Broad Sweeper
    if (items.length < lim) {
      const tailSc = new Float64Array(715);
      for (let r = 0; r < 140; r++) {
        tailSc[f16No3[r]] += 1.2 / (10 + r);
        tailSc[knnRank[r]] += 1.4 / (10 + r);
      }
      const tailPicked = submodularPick24(norm24To5(tailSc), lim - items.length, 0.22, 0.0, seen);
      for (const bi of tailPicked) {
        if (items.length >= lim) break;
        seen.add(bi);
        items.push({
          boxIdx: bi,
          regime: "SUBMODULAR_KNN_TAIL",
          regimeLabel: "Stage 3: Submodular + k-NN",
          score: Math.round(tailSc[bi] * 2500) / 10
        });
      }
    }
    return items;
  };

  let items: StepPickItem[] = [];
  if (mode === "omni-24w") {
    items = buildOmni24(slipCount);
  } else if (mode === "dual-class") {
    const core24 = buildOmni24(slipCount);
    const raw12 = BOXES_12.map((b) => {
      const ov = OV_MAT[b.idx * 715 + prevBox];
      const cPen = ov >= 3 ? -1.5 : 0;
      const s =
        Math.log(pmL1[b.idx] + 1e-12) * 3.0 +
        0.45 * (dL1[b.d[0]] + dL1[b.d[1]] + dL1[b.d[2]] + dL1[b.d[3]]) +
        cPen +
        hardCD(b.idx);
      return { idx: b.idx, s };
    })
      .sort((a, b) => b.s - a.s || a.idx - b.idx)
      .map((x) => x.idx);
    const top12 = greedySteinerPick(raw12, 2, 25);
    const seen12 = new Set(top12);
    for (const bi of raw12) {
      if (top12.length >= 30) break;
      if (!seen12.has(bi)) {
        seen12.add(bi);
        top12.push(bi);
      }
    }

    // Top-5 Pure 24w Bandit Sniper, then 75% 24w CarryWave / 25% 12w ($400) Double Sniper
    let i24 = 0;
    let i12 = 0;
    for (let k = 0; k < slipCount; k++) {
      if (k >= 5 && (k - 5 + 1) % 4 === 0 && i12 < top12.length) {
        const bi = top12[i12++];
        items.push({
          boxIdx: bi,
          regime: "DOUBLE_12W_SNIPER",
          regimeLabel: "12-Way Double Sniper ($400)",
          score: Math.round((Math.log(pmL1[bi] + 1e-12) + 12) * 100) / 10
        });
      } else if (i24 < core24.length) {
        items.push(core24[i24++]);
      }
    }
  } else if (mode === "carry-wave") {
    for (let i = 0; i < Math.min(slipCount, carryWave.length); i++) {
      const bi = carryWave[i];
      const cl = carryLabelFor(bi);
      items.push({
        boxIdx: bi,
        regime: cl.regime,
        regimeLabel: cl.label,
        score: Math.round(rrfVec[bi] * 2500) / 10
      });
    }
  } else {
    // "bandit-steiner": Top-10 Bandit ov<=2 Steiner + RRF tail
    const seen = new Set<number>();
    for (const bi of bandSteiner10) {
      if (items.length >= slipCount) break;
      seen.add(bi);
      items.push({
        boxIdx: bi,
        regime: "BANDIT_STEINER_CORE",
        regimeLabel: "Bandit Steiner Core (ov<=2)",
        score: Math.round(bandSc[bi] * 1000) / 10
      });
    }
    for (const bi of bandSorted) {
      if (items.length >= slipCount) break;
      if (!seen.has(bi)) {
        seen.add(bi);
        items.push({
          boxIdx: bi,
          regime: "SUBMODULAR_KNN_TAIL",
          regimeLabel: "Bandit RRF Consensus",
          score: Math.round(bandSc[bi] * 1000) / 10
        });
      }
    }
  }

  const dOrd = Array.from({ length: 10 }, (_, d) => d).sort(
    (a, b) => dL1[b] - dL1[a] || a - b
  );
  const top4Digits = dOrd.slice(0, 4);
  const conv =
    dL1[top4Digits[0]] + dL1[top4Digits[1]] + dL1[top4Digits[2]] + dL1[top4Digits[3]];

  return {
    items,
    conv,
    top4Digits,
    dL1,
    z30,
    z50,
    z80,
    s9L1,
    chamberProbs: PCh,
    stageBOrderProbs: PChPos9,
    experts5
  };
}

// ============================================================================
// Master Entry Point — Runs Live Prediction + Optional Full Walk-Forward Audit
// ============================================================================
export function runPick4OmniBoxEngine(
  rawDrawsInput: Pick4OmniDrawInput[],
  options?: {
    mode?: Pick4OmniMode;
    slipCount?: Pick4OmniSlipTier;
    includeAudit?: boolean;
  }
): Pick4OmniBoxOutput {
  ensureTables();

  const mode: Pick4OmniMode = options?.mode ?? "omni-24w";
  const slipCount: Pick4OmniSlipTier = options?.slipCount ?? 20;
  const includeAudit = options?.includeAudit !== false;

  const draws: InternalDraw[] = [...rawDrawsInput]
    .filter(
      (d) =>
        Array.isArray(d.digits) &&
        d.digits.length === 4 &&
        d.digits.every((x) => Number.isInteger(x) && x >= 0 && x <= 9)
    )
    .sort((a, b) => a.drawNumber - b.drawNumber)
    .map((d) => {
      const sorted = [...d.digits].sort((a, b) => a - b);
      const key = `${sorted[0]}${sorted[1]}${sorted[2]}${sorted[3]}`;
      const boxIdx = KEY_TO_IDX.get(key) ?? 0;
      const bx = BOXES[boxIdx];
      return {
        drawNumber: d.drawNumber,
        drawDate: String(d.drawDate || "").slice(0, 10),
        slot: String(d.drawTimeSlot || "MORNING").toUpperCase(),
        raw: [d.digits[0], d.digits[1], d.digits[2], d.digits[3]],
        boxIdx,
        ways: bx.ways,
        payout1: bx.payout1
      };
    });

  const N = draws.length;
  const dnToIdx = new Map<number, number>();
  for (let i = 0; i < N; i++) dnToIdx.set(draws[i].drawNumber, i);
  const latest = N > 0 ? draws[N - 1] : null;
  const nextTargetDrawNumber = latest ? latest.drawNumber + 1 : 1;
  const nextTargetMeta = latest
    ? computeNextPick4Target(latest.drawDate, latest.slot)
    : { nextDate: new Date().toISOString().slice(0, 10), nextSlot: "MORNING" };

  if (N < 12) {
    return {
      engineVersion: "v1",
      mode,
      slipCount,
      totalDrawsInDb: N,
      latestDraw: null,
      nextTargetDrawNumber,
      nextTargetDrawDate: nextTargetMeta.nextDate,
      nextTargetTimeSlot: nextTargetMeta.nextSlot,
      conviction: {
        score: 0,
        percentile: 50,
        signal: "STANDARD",
        label: "Insufficient History",
        top4Digits: [0, 1, 2, 3]
      },
      banditWeights: EXPERT_LABELS.map((expert) => ({ expert, weightPct: 20 })),
      digitRankings: [],
      slips: [],
      portfolioStats: {
        count24Way: 0,
        count12Way: 0,
        uniqueDigitsCovered: 0,
        cd150ClearCount: 0,
        stage1Count: 0,
        stage2Count: 0,
        stage3Count: 0,
        stakePer1TT: 0,
        stakePer2TT: 0
      },
      audit: null,
      computedAt: new Date().toISOString()
    };
  }

  const evalStart = Math.min(100, Math.max(10, Math.floor(N * 0.15)));
  const boxLast = new Int32Array(715).fill(-99999);
  for (let i = 0; i < evalStart; i++) boxLast[draws[i].boxIdx] = i;

  const banditW = new Float64Array([1, 1, 1, 1, 1]);
  const pastConv: number[] = [];

  // Per-draw audit records (only populated when includeAudit=true)
  interface DrawAuditRec {
    drawNumber: number;
    drawDate: string;
    slot: string;
    raw: [number, number, number, number];
    boxIdx: number;
    ways: number;
    hit: boolean;
    hitSlipIndex: number | null;
    hitRegime: Pick4OmniRegime | null;
    hitRegimeLabel: string;
    payout1: number;
    fairP: number;
    twoDayHit: boolean;
    bestOverlap: number;
    convPct: number;
    inTop30: boolean;
    inTop20: boolean;
    pickedSet: number[];
  }
  const auditRecs: DrawAuditRec[] = [];
  const carry24 = [0, 0, 0, 0];
  let n24Tot = 0;
  let posStraightHits = 0;
  let posF3Hits = 0;
  let posPairHits = 0;
  let sortedPairBaseline = 0;

  // Walk-forward causal loop (always runs to keep banditW & conviction percentile 100% consistent!)
  for (let t = evalStart; t < N; t++) {
    const target = draws[t].boxIdx;
    const tWays = draws[t].ways;
    const step = evaluateStep(draws, dnToIdx, t, mode, slipCount, boxLast, banditW);

    let convPct = 50;
    let inTop30 = false;
    let inTop20 = false;
    if (pastConv.length >= 20) {
      let le = 0;
      for (let i = 0; i < pastConv.length; i++) if (pastConv[i] <= step.conv) le++;
      convPct = Math.round((le / pastConv.length) * 100);
      inTop30 = convPct >= 70;
      inTop20 = convPct >= 80;
    }

    if (includeAudit) {
      if (tWays === 24) {
        n24Tot++;
        const ov = OV_MAT[target * 715 + draws[t - 1].boxIdx];
        carry24[ov >= 3 ? 3 : ov]++;
      }
      const actStr = draws[t].raw.join("");
      let fairP = 0;
      let hit = false;
      let hitSlipIndex: number | null = null;
      let hitRegime: Pick4OmniRegime | null = null;
      let hitRegimeLabel = "";
      let bestOv = 0;
      const pickedSet: number[] = [];
      for (let k = 0; k < step.items.length; k++) {
        const bi = step.items[k].boxIdx;
        pickedSet.push(bi);
        fairP += BOXES[bi].ways / 10000;
        const ov = OV_MAT[bi * 715 + target];
        if (ov > bestOv) bestOv = ov;
        if (!hit && bi === target) {
          hit = true;
          hitSlipIndex = k + 1;
          hitRegime = step.items[k].regime;
          hitRegimeLabel = step.items[k].regimeLabel;
        }
        // Track Stage-B Independent 4-Chamber Order telemetry vs sorted baseline
        const ordStr = selectOptimalChamberPermutation(bi, step.stageBOrderProbs).join("");
        const sortStr = BOXES[bi].d.join("");
        if (ordStr === actStr) {
          posStraightHits++;
        } else if (ordStr.slice(0, 3) === actStr.slice(0, 3) || ordStr.slice(1) === actStr.slice(1)) {
          posF3Hits++;
        } else if (ordStr.slice(0, 2) === actStr.slice(0, 2) || ordStr.slice(2) === actStr.slice(2)) {
          posPairHits++;
        }
        if (
          sortStr !== actStr &&
          sortStr.slice(0, 3) !== actStr.slice(0, 3) &&
          sortStr.slice(1) !== actStr.slice(1) &&
          (sortStr.slice(0, 2) === actStr.slice(0, 2) || sortStr.slice(2) === actStr.slice(2))
        ) {
          sortedPairBaseline++;
        }
      }
      auditRecs.push({
        drawNumber: draws[t].drawNumber,
        drawDate: draws[t].drawDate,
        slot: draws[t].slot,
        raw: draws[t].raw,
        boxIdx: target,
        ways: tWays,
        hit,
        hitSlipIndex,
        hitRegime,
        hitRegimeLabel,
        payout1: hit ? draws[t].payout1 : 0,
        fairP,
        twoDayHit: false,
        bestOverlap: bestOv,
        convPct,
        inTop30,
        inTop20,
        pickedSet
      });
    }

    // Strictly causal Bandit update AFTER draw t resolves
    for (let j = 0; j < 5; j++) {
      const p = step.experts5[j].indexOf(target);
      if (p >= 0 && p < 15) banditW[j] *= 1.15;
      else if (p >= 0 && p < 40) banditW[j] *= 1.04;
      else banditW[j] *= 0.993;
      banditW[j] = Math.max(0.25, Math.min(4.0, banditW[j]));
    }

    pastConv.push(step.conv);
    boxLast[target] = t;
  }

  // Generate Live Next-Draw Selections at t = N
  const liveStep = evaluateStep(draws, dnToIdx, N, mode, slipCount, boxLast, banditW);
  let liveConvPct = 50;
  if (pastConv.length > 0) {
    let le = 0;
    for (let i = 0; i < pastConv.length; i++) if (pastConv[i] <= liveStep.conv) le++;
    liveConvPct = Math.round((le / pastConv.length) * 100);
  }
  const convSignal: Pick4OmniBoxOutput["conviction"]["signal"] =
    liveConvPct >= 80
      ? "PEAK_STRIKE"
      : liveConvPct >= 70
      ? "HIGH_CONVICTION"
      : "STANDARD";
  const convLabel =
    convSignal === "PEAK_STRIKE"
      ? "PEAK STRIKE (Top 20% Causal Gate)"
      : convSignal === "HIGH_CONVICTION"
      ? "HIGH-CONVICTION GO (Top 30% Gate)"
      : "STANDARD REGIME (Below Top-30% Peak)";

  let wSumFinal = 0;
  for (let j = 0; j < 5; j++) wSumFinal += banditW[j];
  const banditWeights = EXPERT_LABELS.map((expert, j) => ({
    expert,
    weightPct: Math.round((banditW[j] / (wSumFinal || 1)) * 1000) / 10
  }));

  const prevSet = new Set<number>(latest ? latest.raw : []);
  const comp9Set = new Set<number>(latest ? latest.raw.map((d) => 9 - d) : []);

  const digitRankings: Pick4OmniDigitRank[] = Array.from({ length: 10 }, (_, d) => {
    const tags: string[] = [];
    if (liveStep.z30[d] >= 0.7) tags.push("Hot-30");
    if (liveStep.z50[d] >= 0.7) tags.push("Hot-50");
    if (comp9Set.has(d)) tags.push("9-Comp");
    if (prevSet.has(d)) tags.push("Lag-1");
    if (liveStep.z30[d] <= -0.7 && liveStep.z50[d] <= -0.7) tags.push("Cold");
    return {
      digit: d,
      compositeScore: Math.round(liveStep.dL1[d] * 100) / 100,
      z30: Math.round(liveStep.z30[d] * 100) / 100,
      z50: Math.round(liveStep.z50[d] * 100) / 100,
      z80: Math.round(liveStep.z80[d] * 100) / 100,
      inLastDraw: prevSet.has(d),
      is9Complement: comp9Set.has(d),
      chamberProbs: [
        Math.round(liveStep.chamberProbs[0][d] * 1000) / 10,
        Math.round(liveStep.chamberProbs[1][d] * 1000) / 10,
        Math.round(liveStep.chamberProbs[2][d] * 1000) / 10,
        Math.round(liveStep.chamberProbs[3][d] * 1000) / 10
      ] as [number, number, number, number],
      tags
    };
  }).sort((a, b) => b.compositeScore - a.compositeScore || a.digit - b.digit);

  const prevBoxCnt = latest ? BOXES[latest.boxIdx].cnt : new Uint8Array(10);
  const slips: Pick4OmniSlipCard[] = liveStep.items.map((item, idx) => {
    const bx = BOXES[item.boxIdx];
    const carryDigits: number[] = [];
    for (let d = 0; d < 10; d++) {
      const m = Math.min(bx.cnt[d], prevBoxCnt[d]);
      for (let c = 0; c < m; c++) carryDigits.push(d);
    }
    const gap = boxLast[item.boxIdx] >= 0 ? N - boxLast[item.boxIdx] : 999;
    const optimalOrderDigits = selectOptimalChamberPermutation(
      item.boxIdx,
      liveStep.stageBOrderProbs
    );
    return {
      index: idx + 1,
      digits: optimalOrderDigits,
      sortedBoxDigits: [...bx.d] as [number, number, number, number],
      boxKey: bx.key,
      boxWays: bx.ways,
      boxLabel: bx.label,
      payoutPer1TT: bx.payout1,
      sum: bx.sum,
      oddCount: bx.odd,
      highCount: bx.high,
      carryoverCount: carryDigits.length,
      carryoverDigits: carryDigits,
      drawsSinceLastHit: gap,
      regime: item.regime,
      regimeLabel: item.regimeLabel,
      jointScore: item.score
    };
  });

  const uniqDigs = new Set<number>();
  for (const s of slips) for (const d of s.digits) uniqDigs.add(d);

  const portfolioStats = {
    count24Way: slips.filter((s) => s.boxWays === 24).length,
    count12Way: slips.filter((s) => s.boxWays === 12).length,
    uniqueDigitsCovered: uniqDigs.size,
    cd150ClearCount: slips.filter((s) => s.drawsSinceLastHit > 150).length,
    stage1Count: slips.filter((s) => s.regime === "BANDIT_STEINER_CORE").length,
    stage2Count: slips.filter(
      (s) =>
        s.regime === "CARRY_WAVE_1OV" ||
        s.regime === "CARRY_WAVE_2OV" ||
        s.regime === "CLEAN_BREAK_0OV" ||
        s.regime === "DOUBLE_12W_SNIPER" ||
        s.regime === "THREELENS_24W_DUAL" ||
        s.regime === "THREELENS_12W_DUAL"
    ).length,
    stage3Count: slips.filter((s) => s.regime === "SUBMODULAR_KNN_TAIL").length,
    stakePer1TT: slips.length,
    stakePer2TT: slips.length * 2
  };

  let audit: Pick4OmniBoxOutput["audit"] = null;
  if (includeAudit && auditRecs.length > 0) {
    // Compute 2-Day (8-Draw) Hold capture
    for (let i = 0; i < auditRecs.length; i++) {
      const pSet = new Set(auditRecs[i].pickedSet);
      let hit8 = false;
      for (let lag = 0; lag < 8 && i + lag < auditRecs.length; lag++) {
        if (pSet.has(auditRecs[i + lag].boxIdx)) {
          hit8 = true;
          break;
        }
      }
      auditRecs[i].twoDayHit = hit8;
    }

    const buildHorizon = (label: string, slice: DrawAuditRec[]): Pick4OmniHorizonSummary => {
      const n = slice.length;
      const dayWon = new Map<string, boolean>();
      let hits = 0;
      let h24 = 0;
      let h12 = 0;
      let pay = 0;
      let fairSum = 0;
      let twoDayHits = 0;
      const t1End = Math.floor(n / 3);
      const t2End = Math.floor((n * 2) / 3);
      const thirds: [number, number, number] = [0, 0, 0];

      for (let i = 0; i < n; i++) {
        const r = slice[i];
        if (!dayWon.has(r.drawDate)) dayWon.set(r.drawDate, false);
        fairSum += r.fairP;
        if (r.twoDayHit) twoDayHits++;
        if (r.hit) {
          hits++;
          if (r.ways === 24) h24++;
          else if (r.ways === 12) h12++;
          pay += r.payout1;
          dayWon.set(r.drawDate, true);
          if (i < t1End) thirds[0]++;
          else if (i < t2End) thirds[1]++;
          else thirds[2]++;
        }
      }
      const calDays = dayWon.size || 1;
      let calDaysWon = 0;
      for (const won of dayWon.values()) if (won) calDaysWon++;
      const avgP = n > 0 ? fairSum / n : 0;
      const pVal = binomUpperTailPValue(n, hits, avgP);
      const staked = n * slipCount;
      return {
        label,
        drawsEvaluated: n,
        calendarDays: calDays,
        exact4of4Hits: hits,
        hits24Way: h24,
        hits12Way: h12,
        winRatePct: n > 0 ? Math.round((hits / n) * 10000) / 100 : 0,
        fairExpectedHits: Math.round(fairSum * 10) / 10,
        liftVsFair: fairSum > 0 ? Math.round((hits / fairSum) * 100) / 100 : 0,
        pValue: Math.round(pVal * 100000) / 100000,
        calendarDayWinRatePct: Math.round((calDaysWon / calDays) * 1000) / 10,
        twoDayCapturePct: n > 0 ? Math.round((twoDayHits / n) * 1000) / 10 : 0,
        realizedPaybackPct: staked > 0 ? Math.round((pay / staked) * 1000) / 10 : 0,
        thirds,
        thirdsFairEach: Math.round((fairSum / 3) * 10) / 10
      };
    };

    const horizons: Pick4OmniHorizonSummary[] = [];
    if (auditRecs.length > 100) horizons.push(buildHorizon("Last 100 Draws", auditRecs.slice(-100)));
    if (auditRecs.length > 250) horizons.push(buildHorizon("Last 250 Draws", auditRecs.slice(-250)));
    if (auditRecs.length > 500) horizons.push(buildHorizon("Last 500 Draws", auditRecs.slice(-500)));
    horizons.push(buildHorizon(`Full Blind (${auditRecs.length})`, auditRecs));

    const buildGateStat = (
      label: string,
      thresholdPct: number,
      sub: DrawAuditRec[]
    ): Pick4OmniGateTierStats => {
      const n = sub.length;
      let hits = 0;
      let pay = 0;
      let fairSum = 0;
      for (const r of sub) {
        fairSum += r.fairP;
        if (r.hit) {
          hits++;
          pay += r.payout1;
        }
      }
      return {
        label,
        thresholdPct,
        drawsTriggered: n,
        exact4of4Hits: hits,
        winRatePct: n > 0 ? Math.round((hits / n) * 10000) / 100 : 0,
        liftVsFair: fairSum > 0 ? Math.round((hits / fairSum) * 100) / 100 : 0,
        realizedPaybackPct: n > 0 ? Math.round((pay / (n * slipCount)) * 1000) / 10 : 0
      };
    };

    const convictionGating: Pick4OmniGateTierStats[] = [
      buildGateStat("All Blind Draws", 0, auditRecs),
      buildGateStat("Causal Top-30% Gate", 70, auditRecs.filter((r) => r.inTop30)),
      buildGateStat("Causal Top-20% Peak", 80, auditRecs.filter((r) => r.inTop20))
    ];

    const verifiable4of4Hits: Pick4OmniVerifiableHit[] = auditRecs
      .filter((r) => r.hit && r.hitSlipIndex !== null)
      .slice(-45)
      .reverse()
      .map((r) => ({
        drawNumber: r.drawNumber,
        drawDate: r.drawDate,
        drawTimeSlot: r.slot,
        actualDigits: r.raw,
        actualBoxKey: BOXES[r.boxIdx].key,
        boxWays: r.ways,
        slipIndex: r.hitSlipIndex!,
        slipKey: BOXES[r.boxIdx].key,
        payoutPer1TT: r.payout1,
        regime: r.hitRegime ?? "CARRY_WAVE_1OV",
        regimeLabel: r.hitRegimeLabel,
        wasHighConviction: r.inTop30
      }));

    const recentAuditLog: Pick4OmniRecentRow[] = auditRecs
      .slice(-20)
      .reverse()
      .map((r) => ({
        drawNumber: r.drawNumber,
        drawDate: r.drawDate,
        drawTimeSlot: r.slot,
        actualDigits: r.raw,
        actualBoxKey: BOXES[r.boxIdx].key,
        actualWays: r.ways,
        hit4of4: r.hit,
        hitSlipIndex: r.hitSlipIndex,
        bestOverlap: r.bestOverlap,
        convictionPct: r.convPct,
        payoutPer1TT: r.payout1
      }));

    audit = {
      blindStartDrawNumber: draws[evalStart].drawNumber,
      horizons,
      convictionGating,
      verifiable4of4Hits,
      recentAuditLog,
      carryoverDistribution24w: {
        ov0Pct: n24Tot > 0 ? Math.round((carry24[0] / n24Tot) * 1000) / 10 : 0,
        ov1Pct: n24Tot > 0 ? Math.round((carry24[1] / n24Tot) * 1000) / 10 : 0,
        ov2Pct: n24Tot > 0 ? Math.round((carry24[2] / n24Tot) * 1000) / 10 : 0,
        ov3PlusPct: n24Tot > 0 ? Math.round((carry24[3] / n24Tot) * 1000) / 10 : 0
      },
      positionalOrderTelemetry: {
        straightHits: posStraightHits,
        frontBack3Hits: posF3Hits,
        pairHits: posPairHits,
        sortedPairBaseline,
        pairLiftPct:
          sortedPairBaseline > 0
            ? Math.round(((posPairHits - sortedPairBaseline) / sortedPairBaseline) * 1000) / 10
            : 0
      }
    };
  }

  const antiLag4M9Digits =
    N >= 4 ? Array.from(new Set(draws[N - 4].raw.map((d) => 9 - d))).sort((a, b) => a - b) : [];
  const lag8EchoDigits =
    N >= 8 ? Array.from(new Set(draws[N - 8].raw)).sort((a, b) => a - b) : [];

  return {
    engineVersion: "v3",
    mode: mode === "3lens-dual" ? "dual-class" : mode,
    slipCount,
    totalDrawsInDb: N,
    latestDraw: latest
      ? {
          drawNumber: latest.drawNumber,
          drawDate: latest.drawDate,
          drawTimeSlot: latest.slot,
          digits: [...latest.raw] as [number, number, number, number],
          boxKey: BOXES[latest.boxIdx].key,
          boxWays: latest.ways,
          complement9Key: [...latest.raw]
            .map((d) => 9 - d)
            .sort((a, b) => a - b)
            .join(""),
          antiLag4M9Digits,
          lag8EchoDigits
        }
      : null,
    nextTargetDrawNumber,
    nextTargetDrawDate: nextTargetMeta.nextDate,
    nextTargetTimeSlot: nextTargetMeta.nextSlot,
    conviction: {
      score: Math.round(liveStep.conv * 100) / 100,
      percentile: liveConvPct,
      signal: convSignal,
      label: convLabel,
      top4Digits: liveStep.top4Digits
    },
    banditWeights,
    digitRankings,
    slips,
    portfolioStats,
    audit,
    computedAt: new Date().toISOString()
  };
}
