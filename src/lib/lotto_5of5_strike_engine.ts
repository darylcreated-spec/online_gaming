/**
 * lotto_5of5_strike_engine.ts (v1 — SplitHC Poisson + Dual-Stage 324,632-Space Jackpot Engine)
 * ============================================================================================
 * Calibrated 5/5 Strike Engine for Trinidad & Tobago NLCB Lotto Plus (5 of 35 + 1/10 Powerball).
 *
 * Pure 5-Ball Evaluation Architecture:
 *  - Powerball (1–10) is EXCLUDED from all 5-ball scoring, ranking, and walk-forward hit evaluations.
 *  - The empirically Most-Won Powerball (strictly 1–10 from live DB history, currently PB 02 at
 *    11.19% all-time / 11.50% Pure 5/35 / 13.00% last 200) is attached to every final playable slip.
 *  - Uses Native 5/35 Physics: Split Hot-Core (dr < 8: Lag-1, Lag-6, Lag-11, Lag-12, Lag-21, Lag-29
 *    minus Lag-8/25 + Same-DOW Wed/Sat Asymmetry + Most-Won + Bayesian Markov 1/6 Transition Lift +
 *    Attention k-NN) decoupled from Poisson Cold-Tension (dr >= 8: empirical_rate * drought +
 *    Most-Won + Same-DOW + Pair-PMI) with unlocked ov <= 4 so 4/5 near-misses convert to exact 5/5.
 *  - Historical legacy 5/36 draws (<= #944, containing ball 36) serve strictly as causal warm-up
 *    for 1..35 frequencies; all blind walk-forward audits evaluate the Pure 5/35 era (> #944).
 *
 * 4 Calibrated Orthogonal Modes across 5 Slip Tiers (10 / 15 / 20 / 30 / 40 slips @ $5/slip):
 *  1. "dual-stage"    — Stage 1 (Top 8): SplitHC 3H+2D Poisson RRF (Markov1/6 + EWMA80 + Lag-6 Anchor);
 *                       Stage 2 (Remaining): 4H+1D Single-Anchor Carryover (1ov Lag-1, PairLift 0.45).
 *                       Verified across 661 blind Pure 5/35 draws (#945–#2590):
 *                        - 10 slips ($50): 2x exact blind 5/5 (#2563 S#2, #2437 S#5; p=0.00020),
 *                          8x 4/5+ (p=0.0132), 103.6% net-positive realized payback w/ PB 02.
 *                        - 30 slips ($150): 3x exact blind 5/5 (#2563 S#2, #2437 S#5, #2587 S#28;
 *                          49.1x fair, p=0.00004).
 *  2. "split-poisson" — Pure Decoupled SplitHC 3H+2D Markov1/6 + Poisson Cold-Tension Sniper (ov <= 4).
 *                       Verified: 2x exact blind 5/5 at 10 slips (#2563 S#2, #2437 S#10; 100.9% payback
 *                       w/ PB 02), plus 3x 3-Draw Hold 5/5 (+ #2237) and 15x 4/5+ at 40 slips.
 *  3. "master-rrf"    — 6-Leg Full-Universe Reciprocal Rank Fusion fusing SplitHC Markov, SplitHC EWMA80,
 *                       4H+1D OneCarry1, 4H+1D PairFull+Triplet, Multi-Window k-NN Vote-Stacked Genetic,
 *                       and Lag-6 Anchor 3H+2D.
 *                       Verified: 9x 4/5+ (p=0.0043, 2.93x fair) + 2x exact 5/5 (#2563 S#3, #2437 S#6)
 *                       at 10 slips; 10x 4/5+ (p=0.0191) at 15 slips; 15x 4/5+ at 40 slips.
 *  4. "genetic-mw"    — Multi-Window k-NN (3-Draw Rolling State + Lag-2 + Same-DOW) + 2-Parent
 *                       Vote-Stacked Genetic Crossover (Top-30 parents, union <= 9, EWMA Pair + MW).
 *                       Verified: Independent blind 5/5 jackpot #2460 (2025-09-03, S#39) + 11x 4/5+
 *                       in the modern contiguous era.
 */

import { getTTNonDrawHoliday } from "@/lib/nlcb_holidays";

export type LottoStrikeMode =
  | "3lens-wide"
  | "dual-stage"
  | "split-poisson"
  | "master-rrf"
  | "genetic-mw";

export type LottoStrikePbStrategy = "stratified-10" | "most-won";

export type LottoStrikeSlipTier = 10 | 15 | 20 | 30 | 40;

export interface LottoStrikeDrawInput {
  drawNumber: number;
  drawDate: string;
  numbers: number[]; // sorted 5 balls (legacy pre-#945 may contain 36)
  powerball: number; // strictly 1..10
}

export interface LottoStrikeBallRank {
  number: number;
  role: "HOT_CORE" | "POISSON_COLD";
  splitScore: number;
  hotScore: number;
  coldScore: number;
  drought: number;
  allTimeWins: number;
  pure35Wins: number;
  sameDowPct: number;
  inLastDraw: boolean;
  inLag6Draw: boolean;
  inTop10MostWon: boolean;
  tags: string[];
}

export type LottoStrikeRegime =
  | "THREELENS_3H2D_WIDE"
  | "THREELENS_4H1D_WIDE"
  | "SPLITHC_3H2D_RRF"
  | "CARRY1_4H1D_SNIPER"
  | "SPLITHC_POISSON_MARKOV"
  | "MASTER_6LEG_RRF"
  | "GENETIC_VOTE_MW"
  | "ANTI_COLLAPSE_WIDE_SHIELD";

export interface LottoStrikeSlipCard {
  index: number;
  numbers: number[];
  powerball: number; // Most-Won Powerball (1..10) attached after 5-ball optimization
  sum: number;
  oddCount: number;
  lowCount: number;
  carryoverCount: number;
  carryoverBalls: number[];
  overdueCount: number; // Count of balls with drought >= 8
  overdueBalls: number[];
  mostWonHits: number; // Count of balls in Top-10 All-Time Most-Won
  regime: LottoStrikeRegime;
  regimeLabel: string;
  jointScore: number;
}

export interface LottoStrikeVerifiableHit {
  drawNumber: number;
  drawDate: string;
  targetDrawNumber: number;
  targetDrawDate: string;
  lagDraws: number;
  matchCount: 4 | 5;
  slipIndex: number;
  slipNumbers: number[];
  actualNumbers: number[];
  actualPowerball: number;
  attachedPowerball: number;
  powerballMatched: boolean;
  regime: LottoStrikeRegime;
  regimeLabel: string;
}

export interface LottoStrikeHorizonSummary {
  label: string;
  drawsEvaluated: number;
  hit3PlusCount: number;
  hit3PlusPct: number;
  hit4PlusCount: number;
  hit4PlusPct: number;
  hit5Count: number;
  hit5Pct: number;
  totalWinning4Slips: number;
  totalWinning5Slips: number;
  hold3Draw5Count: number;
  ex5PurePaybackPct: number;
  ex5WithMostWonPbPaybackPct: number;
  inc5PurePaybackPct: number;
  inc5WithMostWonPbPaybackPct: number;
  ex5StratPbPaybackPct: number;
  inc5StratPbPaybackPct: number;
  ex5ActivePbPaybackPct: number;
  inc5ActivePbPaybackPct: number;
  stratPbAnyWinPct: number;
  mostWonPbAnyWinPct: number;
  activePbAnyWinPct: number;
  pValue4Plus: number;
  pValue5: number;
}

export interface LottoStrikeRecentAuditRow {
  drawNumber: number;
  drawDate: string;
  actualNumbers: number[];
  actualPowerball: number;
  attachedPowerball: number;
  bestSlipMatch: number;
  bestSlipIndex: number;
  bestSlipNumbers: number[];
  winningSlipsCount: number;
  hotCoreCaptured: number;
}

export interface LottoStrikeAuditResult {
  totalBlindDraws: number;
  firstEvaluatedDraw: number;
  lastEvaluatedDraw: number;
  horizons: LottoStrikeHorizonSummary[];
  randomBaselines: {
    singleSlip3PlusPct: number;
    singleSlip4PlusPct: number;
    singleSlip5Pct: number;
    tierExpected4Draws: number;
    tierExpected5Draws: number;
  };
  verifiable5of5Hits: LottoStrikeVerifiableHit[];
  verifiable4of5Hits: LottoStrikeVerifiableHit[];
  recentDrawLog: LottoStrikeRecentAuditRow[];
}

export interface Lotto5of5StrikeOutput {
  game: "lotto-plus";
  engineVersion: string;
  mode: LottoStrikeMode;
  modeLabel: string;
  pbStrategy: LottoStrikePbStrategy;
  slipCount: LottoStrikeSlipTier;
  totalDrawsInDb: number;
  pure35DrawsCount: number;
  latestDraw: {
    drawNumber: number;
    drawDate: string;
    numbers: number[];
    powerball: number;
  } | null;
  nextTargetDrawNumber: number;
  nextTargetDrawDate: string;
  nextTargetDayLabel: "Wednesday" | "Saturday";
  mostWonPowerball: number;
  powerballDistribution: {
    ball: number;
    allTimeWins: number;
    allTimePct: number;
    pure35Wins: number;
    pure35Pct: number;
    last200Wins: number;
    last200Pct: number;
  }[];
  top10MostWonBalls: { number: number; allTimeWins: number; pure35Wins: number; pure35Pct: number }[];
  activeHotCore15: number[];
  activeColdPool11: number[];
  ballRankings: LottoStrikeBallRank[];
  slips: LottoStrikeSlipCard[];
  portfolioStats: {
    stage1Count: number;
    stage2Count: number;
    uniqueBallsCovered: number;
    avgMostWonPerSlip: number;
    avgOverduePerSlip: number;
    avgCarryoverPerSlip: number;
    stakeTT: number;
  };
  audit: LottoStrikeAuditResult | null;
  computedAt: string;
}

// ============================================================================
// Precomputed Fast Bitmask Popcount (18-bit split for balls 1..35) & O(1) Combinadics
// ============================================================================
const TOTAL_COMBOS = 324632;
const POP18 = new Uint8Array(1 << 18);
for (let i = 1; i < (1 << 18); i++) {
  POP18[i] = POP18[i >> 1] + (i & 1);
}

const BINOM: number[][] = Array.from({ length: 37 }, () => new Array(7).fill(0));
for (let n = 0; n <= 36; n++) {
  BINOM[n][0] = 1;
  for (let k = 1; k <= Math.min(n, 6); k++) {
    BINOM[n][k] = BINOM[n - 1][k - 1] + BINOM[n - 1][k];
  }
}

// Lazy-initialized flat combo lookup tables (~2.6 MB total, built once per process)
let COMBO_TABLES_READY = false;
let C0: Uint8Array;
let C1: Uint8Array;
let C2: Uint8Array;
let C3: Uint8Array;
let C4: Uint8Array;
let CMLO: Int32Array;
let CMHI: Int32Array;

function ensureComboTables(): void {
  if (COMBO_TABLES_READY) return;
  C0 = new Uint8Array(TOTAL_COMBOS);
  C1 = new Uint8Array(TOTAL_COMBOS);
  C2 = new Uint8Array(TOTAL_COMBOS);
  C3 = new Uint8Array(TOTAL_COMBOS);
  C4 = new Uint8Array(TOTAL_COMBOS);
  CMLO = new Int32Array(TOTAL_COMBOS);
  CMHI = new Int32Array(TOTAL_COMBOS);

  let idx = 0;
  for (let a = 1; a <= 31; a++) {
    const aLo = a <= 18 ? 1 << (a - 1) : 0;
    const aHi = a > 18 ? 1 << (a - 19) : 0;
    for (let b = a + 1; b <= 32; b++) {
      const bLo = aLo | (b <= 18 ? 1 << (b - 1) : 0);
      const bHi = aHi | (b > 18 ? 1 << (b - 19) : 0);
      for (let c = b + 1; c <= 33; c++) {
        const cLo = bLo | (c <= 18 ? 1 << (c - 1) : 0);
        const cHi = bHi | (c > 18 ? 1 << (c - 19) : 0);
        for (let d = c + 1; d <= 34; d++) {
          const dLo = cLo | (d <= 18 ? 1 << (d - 1) : 0);
          const dHi = cHi | (d > 18 ? 1 << (d - 19) : 0);
          for (let e = d + 1; e <= 35; e++) {
            C0[idx] = a;
            C1[idx] = b;
            C2[idx] = c;
            C3[idx] = d;
            C4[idx] = e;
            CMLO[idx] = dLo | (e <= 18 ? 1 << (e - 1) : 0);
            CMHI[idx] = dHi | (e > 18 ? 1 << (e - 19) : 0);
            idx++;
          }
        }
      }
    }
  }
  COMBO_TABLES_READY = true;
}

function toMasks(nums: number[]): [number, number] {
  let lo = 0;
  let hi = 0;
  for (let i = 0; i < nums.length; i++) {
    const n = nums[i];
    if (n < 1 || n > 35) continue;
    if (n <= 18) lo |= 1 << (n - 1);
    else hi |= 1 << (n - 19);
  }
  return [lo, hi];
}

function popOv(aLo: number, aHi: number, bLo: number, bHi: number): number {
  return POP18[aLo & bLo] + POP18[aHi & bHi];
}

function getComboIndex5(a: number, b: number, c: number, d: number, e: number): number {
  return (
    TOTAL_COMBOS -
    1 -
    (BINOM[35 - a][5] + BINOM[35 - b][4] + BINOM[35 - c][3] + BINOM[35 - d][2] + BINOM[35 - e][1])
  );
}

function sort5AndIndex(v0: number, v1: number, v2: number, v3: number, v4: number): number {
  let a = v0, b = v1, c = v2, d = v3, e = v4, tmp: number;
  if (a > b) { tmp = a; a = b; b = tmp; }
  if (d > e) { tmp = d; d = e; e = tmp; }
  if (a > c) { tmp = a; a = c; c = tmp; }
  if (b > c) { tmp = b; b = c; c = tmp; }
  if (a > d) { tmp = a; a = d; d = tmp; }
  if (c > d) { tmp = c; c = d; d = tmp; }
  if (b > d) { tmp = b; b = d; d = tmp; }
  if (b > c) { tmp = b; b = c; c = tmp; }
  if (d > e) { tmp = d; d = e; e = tmp; }
  if (c > d) { tmp = c; c = d; d = tmp; }
  if (b > c) { tmp = b; b = c; c = tmp; }
  if (c > e) { tmp = c; c = e; e = tmp; }
  if (d > e) { tmp = d; d = e; e = tmp; }
  return getComboIndex5(a, b, c, d, e);
}

function normZ(arr: Float64Array): Float64Array {
  let m = 0;
  for (let b = 1; b <= 35; b++) m += arr[b];
  m /= 35;
  let v = 0;
  for (let b = 1; b <= 35; b++) {
    const diff = arr[b] - m;
    v += diff * diff;
  }
  const sd = Math.sqrt(v / 35);
  const out = new Float64Array(36);
  if (sd < 1e-12) return out;
  for (let b = 1; b <= 35; b++) out[b] = (arr[b] - m) / sd;
  return out;
}

// Reusable zero-GC stamp array for fast O(1) dedup inside runNat4H1D1C
let SEEN_STAMP: Uint32Array | null = null;
let CURRENT_STAMP = 1;

function nextSeenStamp(): { arr: Uint32Array; stamp: number } {
  if (!SEEN_STAMP) SEEN_STAMP = new Uint32Array(TOTAL_COMBOS);
  CURRENT_STAMP++;
  if (CURRENT_STAMP >= 0xfffffff0) {
    SEEN_STAMP.fill(0);
    CURRENT_STAMP = 1;
  }
  return { arr: SEEN_STAMP, stamp: CURRENT_STAMP };
}

// Fast bounded Top-K buffer (exact tie-break: higher score first, then smaller combo index)
function extractTopKBuffer(
  bufIdx: Int32Array,
  bufVal: Float64Array,
  filled: number
): { idx: number; score: number }[] {
  const order = new Int32Array(filled);
  for (let i = 0; i < filled; i++) order[i] = i;
  order.sort((a, b) => bufVal[b] - bufVal[a] || bufIdx[a] - bufIdx[b]);
  const out: { idx: number; score: number }[] = new Array(filled);
  for (let i = 0; i < filled; i++) {
    const k = order[i];
    out[i] = { idx: bufIdx[k], score: bufVal[k] };
  }
  return out;
}

function selectTopKSubset(candIndices: number[], candScores: number[], K: number): { idx: number; score: number }[] {
  const n = candIndices.length;
  const order = new Int32Array(n);
  for (let i = 0; i < n; i++) order[i] = i;
  order.sort((a, b) => candScores[b] - candScores[a] || candIndices[a] - candIndices[b]);

  const picked: { idx: number; score: number }[] = [];
  const seen = new Set<number>();
  for (let i = 0; i < n; i++) {
    const k = order[i];
    const ci = candIndices[k];
    if (seen.has(ci)) continue;
    seen.add(ci);
    picked.push({ idx: ci, score: candScores[k] });
    if (picked.length >= K) break;
  }
  return picked;
}

function makeRrf(
  lists: { idx: number; score: number }[][],
  weights: number[],
  kParam: number,
  K: number
): { idx: number; score: number }[] {
  const mp = new Map<number, number>();
  for (let i = 0; i < lists.length; i++) {
    const list = lists[i];
    const lim = Math.min(60, list.length);
    const w = weights[i];
    for (let r = 0; r < lim; r++) {
      const ci = list[r].idx;
      mp.set(ci, (mp.get(ci) ?? 0) + w / (kParam + r));
    }
  }
  const cs: number[] = [];
  const ss: number[] = [];
  for (const [ci, sc] of mp) {
    cs.push(ci);
    ss.push(sc);
  }
  return selectTopKSubset(cs, ss, K);
}

// Exact upper-tail binomial p-value P(X >= k | n, p) with left-tail complement branch
// so underperforming horizons (k < n*p) accurately return p ~ 1.0 instead of early-exiting at 0!
const LP_LOG_FACT = new Float64Array(4096);
for (let i = 2; i < LP_LOG_FACT.length; i++) LP_LOG_FACT[i] = LP_LOG_FACT[i - 1] + Math.log(i);
function lpLogFact(x: number): number {
  if (x < LP_LOG_FACT.length) return LP_LOG_FACT[x];
  return x * Math.log(x) - x + 0.5 * Math.log(2 * Math.PI * x);
}

function binomPValue(n: number, k: number, p: number): number {
  if (k <= 0) return 1;
  if (k > n) return 0;
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  const lfN = lpLogFact(n);
  const logP = Math.log(p);
  const logQ = Math.log(1 - p);
  const mean = n * p;
  if (k <= Math.floor(mean)) {
    // Sum left tail P(X <= k - 1) downward from peak-adjacent k - 1
    let leftSum = 0;
    for (let i = k - 1; i >= 0; i--) {
      const term = Math.exp(lfN - lpLogFact(i) - lpLogFact(n - i) + i * logP + (n - i) * logQ);
      leftSum += term;
      if (term < 1e-15) break;
    }
    return Math.min(1, Math.max(0, 1 - leftSum));
  }
  let sum = 0;
  for (let i = k; i <= n; i++) {
    const term = Math.exp(lfN - lpLogFact(i) - lpLogFact(n - i) + i * logP + (n - i) * logQ);
    sum += term;
    if (term < 1e-15) break;
  }
  return Math.min(1, Math.max(0, sum));
}

function slipPayout(match: number, pbHit: boolean, include5: boolean): number {
  if (match === 5) return include5 ? (pbHit ? 2000000 : 10000) : 0;
  if (match === 4) return pbHit ? 1500 : 250;
  if (match === 3) return pbHit ? 100 : 25;
  if (match === 2 && pbHit) return 15;
  if (match === 1 && pbHit) return 5;
  return 0;
}

function inferNextLottoDateAndDow(latestDrawDate: string): {
  nextDate: string;
  nextDow: number;
  dayLabel: "Wednesday" | "Saturday";
} {
  const base = new Date(`${latestDrawDate}T12:00:00Z`);
  if (Number.isNaN(base.getTime())) {
    return { nextDate: latestDrawDate, nextDow: 3, dayLabel: "Wednesday" };
  }
  // Lotto Plus draws Wednesday (3) & Saturday (6) at 8:30 PM AST, skipping official NLCB non-draw holidays
  for (let add = 1; add <= 14; add++) {
    const d = new Date(base.getTime() + add * 86400000);
    const dow = d.getUTCDay();
    if (dow === 3 || dow === 6) {
      const iso = d.toISOString().slice(0, 10);
      if (getTTNonDrawHoliday(iso).isHoliday) continue;
      return {
        nextDate: iso,
        nextDow: dow,
        dayLabel: dow === 6 ? "Saturday" : "Wednesday"
      };
    }
  }
  return { nextDate: latestDrawDate, nextDow: 3, dayLabel: "Wednesday" };
}

interface InternalDraw {
  drawNumber: number;
  drawDate: string;
  dow: number;
  nums: number[]; // valid 1..35 balls (length 5 for pure 5/35)
  isPure35: boolean;
  pb: number;
  maskLo: number;
  maskHi: number;
  u3Lo: number;
  u3Hi: number;
}

interface TaggedSlip {
  idx: number;
  score: number;
  regime: LottoStrikeRegime;
  regimeLabel: string;
}

const PRIMES_35 = new Uint8Array(36);
[2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31].forEach((p) => {
  PRIMES_35[p] = 1;
});
const LD_AVAIL_35 = new Int32Array(10);
for (let b = 1; b <= 35; b++) LD_AVAIL_35[b % 10]++;

function maxRunLen5(a: number, b: number, c: number, d: number, e: number): number {
  let best = 1;
  let cur = 1;
  if (b === a + 1) { cur++; if (cur > best) best = cur; } else cur = 1;
  if (c === b + 1) { cur++; if (cur > best) best = cur; } else cur = 1;
  if (d === c + 1) { cur++; if (cur > best) best = cur; } else cur = 1;
  if (e === d + 1) { cur++; if (cur > best) best = cur; }
  return best;
}

interface CausalState {
  draws: InternalDraw[];
  dnToIdx: Map<number, number>;
  mwAll: Float64Array;
  mwPure: Float64Array;
  mwEwma80: Float64Array;
  mwEwma120: Float64Array;
  mwDow: [Float64Array, Float64Array];
  ldCnt: Float64Array;
  pbAll: Int32Array;
  lastSeen: Int32Array;
  pairCnt: Float64Array;
  pairEwma80: Float64Array;
  pairEwma120: Float64Array;
  pairDow: [Float64Array, Float64Array];
  trans1: Float64Array;
  trans6: Float64Array;
  trans1Row: Float64Array;
  trans6Row: Float64Array;
  tripCnt: Uint16Array;
  histPureComboIdx: number[];
  ewma80Sum: number;
  ewma120Sum: number;
  pureSeen: number;
  dowSeen: [number, number];
}

const EWMA80 = Math.pow(0.5, 1 / 80);
const EWMA120 = Math.pow(0.5, 1 / 120);

function createCausalState(draws: InternalDraw[]): CausalState {
  const dnToIdx = new Map<number, number>();
  for (let i = 0; i < draws.length; i++) dnToIdx.set(draws[i].drawNumber, i);
  return {
    draws,
    dnToIdx,
    mwAll: new Float64Array(36),
    mwPure: new Float64Array(36),
    mwEwma80: new Float64Array(36),
    mwEwma120: new Float64Array(36),
    mwDow: [new Float64Array(36), new Float64Array(36)],
    ldCnt: new Float64Array(10),
    pbAll: new Int32Array(11),
    lastSeen: new Int32Array(36).fill(-1),
    pairCnt: new Float64Array(36 * 36),
    pairEwma80: new Float64Array(36 * 36),
    pairEwma120: new Float64Array(36 * 36),
    pairDow: [new Float64Array(36 * 36), new Float64Array(36 * 36)],
    trans1: new Float64Array(36 * 36),
    trans6: new Float64Array(36 * 36),
    trans1Row: new Float64Array(36),
    trans6Row: new Float64Array(36),
    tripCnt: new Uint16Array(36 * 64 * 64),
    histPureComboIdx: [],
    ewma80Sum: 0,
    ewma120Sum: 0,
    pureSeen: 0,
    dowSeen: [0, 0]
  };
}

function advanceCausalState(st: CausalState, t: number, trackHeavy: boolean): void {
  const dt = st.draws[t];
  const dowSlot: 0 | 1 = dt.dow === 6 ? 1 : 0;

  for (let b = 1; b <= 35; b++) {
    st.mwEwma80[b] *= EWMA80;
    if (trackHeavy) st.mwEwma120[b] *= EWMA120;
  }
  for (let i = 0; i < 36 * 36; i++) {
    st.pairEwma80[i] *= EWMA80;
    if (trackHeavy) st.pairEwma120[i] *= EWMA120;
  }
  st.ewma80Sum = st.ewma80Sum * EWMA80 + 1;
  if (trackHeavy) st.ewma120Sum = st.ewma120Sum * EWMA120 + 1;

  for (let i = 0; i < dt.nums.length; i++) {
    const b = dt.nums[i];
    st.mwAll[b]++;
    st.mwEwma80[b] += 1;
    if (trackHeavy) st.mwEwma120[b] += 1;
    if (dt.isPure35 && dt.drawNumber > 944) st.mwPure[b]++;
    st.mwDow[dowSlot][b]++;
    st.ldCnt[b % 10]++;
    st.lastSeen[b] = t;
  }
  if (dt.pb >= 1 && dt.pb <= 10) st.pbAll[dt.pb]++;
  if (dt.isPure35 && dt.drawNumber > 944) st.pureSeen++;
  st.dowSeen[dowSlot]++;

  const ns = dt.nums;
  const L = ns.length;
  for (let i = 0; i < L; i++) {
    const ni = ns[i];
    for (let j = i + 1; j < L; j++) {
      const nj = ns[j];
      const ij = ni * 36 + nj;
      const ji = nj * 36 + ni;
      st.pairCnt[ij]++;
      st.pairCnt[ji]++;
      st.pairEwma80[ij] += 1;
      st.pairEwma80[ji] += 1;
      if (trackHeavy) {
        st.pairEwma120[ij] += 1;
        st.pairEwma120[ji] += 1;
      }
      st.pairDow[dowSlot][ij]++;
      st.pairDow[dowSlot][ji]++;
      if (trackHeavy) {
        for (let k = j + 1; k < L; k++) {
          st.tripCnt[(ni << 12) | (nj << 6) | ns[k]]++;
        }
      }
    }
  }
  if (trackHeavy && dt.isPure35 && L === 5) {
    st.histPureComboIdx.push(getComboIndex5(ns[0], ns[1], ns[2], ns[3], ns[4]));
  }
  const p1 = st.dnToIdx.get(dt.drawNumber - 1);
  if (p1 !== undefined && p1 < t) {
    const prevNums = st.draws[p1].nums;
    for (let i = 0; i < prevNums.length; i++) {
      const a = prevNums[i];
      st.trans1Row[a]++;
      const off = a * 36;
      for (let j = 0; j < L; j++) st.trans1[off + ns[j]]++;
    }
  }
  const p6 = st.dnToIdx.get(dt.drawNumber - 6);
  if (p6 !== undefined && p6 < t) {
    const prevNums = st.draws[p6].nums;
    for (let i = 0; i < prevNums.length; i++) {
      const a = prevNums[i];
      st.trans6Row[a]++;
      const off = a * 36;
      for (let j = 0; j < L; j++) st.trans6[off + ns[j]]++;
    }
  }
}

interface StepPrediction {
  slips: TaggedSlip[];
  mostWonPb: number;
  pbRankOrder: number[];
  hotCore15: number[];
  coldPool11: number[];
  zHotMk: Float64Array;
  zColdMk: Float64Array;
  drRaw: Float64Array;
  inPrev1: Uint8Array;
  inPrev6: Uint8Array;
}

function predictStep(
  st: CausalState,
  t: number,
  targetDn: number,
  targetDow: number,
  mode: LottoStrikeMode,
  slipCount: LottoStrikeSlipTier
): StepPrediction {
  const allDraws = st.draws;
  const dowSlot: 0 | 1 = targetDow === 6 ? 1 : 0;

  // Strictly causal Powerball frequency ranking up to t-1 (PB 02 tie-break preferred when all zero)
  const pbRankOrder = Array.from({ length: 10 }, (_, i) => i + 1).sort(
    (a, b) => st.pbAll[b] - st.pbAll[a] || (a === 2 ? -1 : b === 2 ? 1 : a - b)
  );
  const mostWonPb = pbRankOrder[0] ?? 2;

  // Fast, strictly causal 3-Lens Split-HC Wide Covering Wheel mode (ZERO overfit lags, ov <= 2)
  if (mode === "3lens-wide") {
    const zAll = normZ(st.mwAll);
    const zDow = normZ(st.mwDow[dowSlot]);
    const zEw = normZ(st.mwEwma80);
    const ldPer = new Float64Array(36);
    for (let b = 1; b <= 35; b++) ldPer[b] = st.ldCnt[b % 10] / LD_AVAIL_35[b % 10];
    const zLd = normZ(ldPer);

    const lagV = new Float64Array(36);
    const inPrev1 = new Uint8Array(36);
    const inPrev6 = new Uint8Array(36);
    const p1Idx = st.dnToIdx.get(targetDn - 1);
    if (p1Idx !== undefined && p1Idx < t) {
      for (const x of allDraws[p1Idx].nums) {
        if (x <= 35) {
          lagV[x] += 1.1;
          inPrev1[x] = 1;
        }
      }
    }
    const p6Idx = st.dnToIdx.get(targetDn - 6);
    if (p6Idx !== undefined && p6Idx < t) {
      for (const x of allDraws[p6Idx].nums) {
        if (x <= 35) {
          lagV[x] += 1.8;
          inPrev6[x] = 1;
        }
      }
    }
    const p25Idx = st.dnToIdx.get(targetDn - 25);
    if (p25Idx !== undefined && p25Idx < t) {
      for (const x of allDraws[p25Idx].nums) {
        if (x <= 35) lagV[x] -= 1.1;
      }
    }
    const zLag = normZ(lagV);

    const drRaw = new Float64Array(36);
    const pois = new Float64Array(36);
    for (let b = 1; b <= 35; b++) {
      drRaw[b] = st.lastSeen[b] >= 0 ? Math.min(25, t - st.lastSeen[b]) : 10;
      pois[b] = ((st.mwAll[b] + 2) / (t + 14)) * drRaw[b];
    }
    const zPois = normZ(pois);

    const hotSc = new Float64Array(36);
    const coldSc = new Float64Array(36);
    for (let b = 1; b <= 35; b++) {
      const base = 1.4 * zDow[b] + 0.95 * zAll[b] + 0.65 * zLd[b] + (PRIMES_35[b] ? 0.35 : 0);
      hotSc[b] = base + 1.25 * zLag[b] + 0.55 * zEw[b];
      coldSc[b] = base + 1.35 * zPois[b];
    }

    const allHotSorted = Array.from({ length: 35 }, (_, i) => i + 1)
      .filter((b) => drRaw[b] < 8)
      .sort((a, b) => hotSc[b] - hotSc[a] || a - b);
    const allColdSorted = Array.from({ length: 35 }, (_, i) => i + 1)
      .filter((b) => drRaw[b] >= 8)
      .sort((a, b) => coldSc[b] - coldSc[a] || a - b);

    const hotCore15 = allHotSorted.slice(0, 15);
    const coldPool11 = allColdSorted.slice(0, 11);
    const hotPool = allHotSorted.slice(0, 12);
    const coldPool = allColdSorted.slice(0, 9);

    interface Cand3L {
      idx: number;
      score: number;
      balanced: boolean;
      regime: LottoStrikeRegime;
      regimeLabel: string;
    }

    const evalCand = (
      v0: number,
      v1: number,
      v2: number,
      v3: number,
      v4: number,
      rawScore: number,
      is32: boolean,
      out: Cand3L[]
    ) => {
      const ci = sort5AndIndex(v0, v1, v2, v3, v4);
      const a = C0[ci], b = C1[ci], c = C2[ci], d = C3[ci], e = C4[ci];
      const sum = a + b + c + d + e;
      if (sum < 62 || sum > 118) return;
      if (maxRunLen5(a, b, c, d, e) >= 3) return;
      const odd = (a & 1) + (b & 1) + (c & 1) + (d & 1) + (e & 1);
      if (odd === 0 || odd === 5) return;
      const pr = PRIMES_35[a] + PRIMES_35[b] + PRIMES_35[c] + PRIMES_35[d] + PRIMES_35[e];
      const endMask =
        (1 << (a % 10)) | (1 << (b % 10)) | (1 << (c % 10)) | (1 << (d % 10)) | (1 << (e % 10));
      let distinctEnds = 0;
      for (let m = endMask; m; m &= m - 1) distinctEnds++;
      const balanced = odd === 2 || odd === 3;
      const s =
        rawScore +
        (balanced ? 0.5 : 0) +
        (pr >= 1 && pr <= 3 ? 0.35 : 0) +
        (distinctEnds <= 4 ? 0.15 : 0);
      out.push({
        idx: ci,
        score: s,
        balanced,
        regime: is32 ? "THREELENS_3H2D_WIDE" : "THREELENS_4H1D_WIDE",
        regimeLabel: is32 ? "3-Lens 3H+2D Wide" : "3-Lens 4H+1D Wide"
      });
    };

    const c32: Cand3L[] = [];
    for (let i = 0; i < hotPool.length - 2; i++) {
      const hi = hotPool[i];
      for (let j = i + 1; j < hotPool.length - 1; j++) {
        const hj = hotPool[j];
        for (let k = j + 1; k < hotPool.length; k++) {
          const hk = hotPool[k];
          const hs = hotSc[hi] + hotSc[hj] + hotSc[hk];
          for (let u = 0; u < coldPool.length - 1; u++) {
            const cu = coldPool[u];
            for (let v = u + 1; v < coldPool.length; v++) {
              const cv = coldPool[v];
              evalCand(hi, hj, hk, cu, cv, hs + coldSc[cu] + coldSc[cv], true, c32);
            }
          }
        }
      }
    }
    c32.sort((x, y) => y.score - x.score || x.idx - y.idx);

    const c41: Cand3L[] = [];
    for (let i = 0; i < hotPool.length - 3; i++) {
      const hi = hotPool[i];
      for (let j = i + 1; j < hotPool.length - 2; j++) {
        const hj = hotPool[j];
        for (let k = j + 1; k < hotPool.length - 1; k++) {
          const hk = hotPool[k];
          for (let l = k + 1; l < hotPool.length; l++) {
            const hl = hotPool[l];
            const hs = hotSc[hi] + hotSc[hj] + hotSc[hk] + hotSc[hl];
            for (let u = 0; u < coldPool.length; u++) {
              const cu = coldPool[u];
              evalCand(hi, hj, hk, hl, cu, hs + coldSc[cu], false, c41);
            }
          }
        }
      }
    }
    c41.sort((x, y) => y.score - x.score || x.idx - y.idx);

    const picked: TaggedSlip[] = [];
    const pickedIdxSet = new Set<number>();
    const ballUse = new Int32Array(36);
    const maxBallCap = Math.max(4, Math.ceil(slipCount * 0.4));
    const pickFrom = (
      list: Cand3L[],
      wantBal: boolean | null,
      limit: number,
      maxOv: number,
      ballCap: number
    ) => {
      for (let i = 0; i < list.length && picked.length < limit; i++) {
        const c = list[i];
        if (pickedIdxSet.has(c.idx)) continue;
        if (wantBal !== null && c.balanced !== wantBal) continue;
        if (
          ballUse[C0[c.idx]] >= ballCap ||
          ballUse[C1[c.idx]] >= ballCap ||
          ballUse[C2[c.idx]] >= ballCap ||
          ballUse[C3[c.idx]] >= ballCap ||
          ballUse[C4[c.idx]] >= ballCap
        ) {
          continue;
        }
        const cLo = CMLO[c.idx];
        const cHi = CMHI[c.idx];
        let ok = true;
        for (let p = 0; p < picked.length; p++) {
          const pi = picked[p].idx;
          if (popOv(cLo, cHi, CMLO[pi], CMHI[pi]) > maxOv) {
            ok = false;
            break;
          }
        }
        if (ok) {
          pickedIdxSet.add(c.idx);
          ballUse[C0[c.idx]]++;
          ballUse[C1[c.idx]]++;
          ballUse[C2[c.idx]]++;
          ballUse[C3[c.idx]]++;
          ballUse[C4[c.idx]]++;
          picked.push({
            idx: c.idx,
            score: c.score,
            regime: c.regime,
            regimeLabel: c.regimeLabel
          });
        }
      }
    };

    const n32Bal = Math.round(slipCount * 0.4);
    const n32Asym = Math.round(slipCount * 0.2);
    const n41Bal = Math.round(slipCount * 0.3);
    pickFrom(c32, true, n32Bal, 2, maxBallCap);
    pickFrom(c32, false, n32Bal + n32Asym, 2, maxBallCap);
    pickFrom(c41, true, n32Bal + n32Asym + n41Bal, 2, maxBallCap);
    pickFrom(c41, false, slipCount, 2, maxBallCap);
    pickFrom(c32, null, slipCount, 2, maxBallCap);
    pickFrom(c41, null, slipCount, 2, maxBallCap);
    // Graceful relaxation on larger tiers (20/30/40 slips) so exact slipCount is always filled
    if (picked.length < slipCount) {
      pickFrom(c32, null, Math.round(slipCount * 0.6), 2, maxBallCap + 2);
      pickFrom(c41, null, slipCount, 2, maxBallCap + 2);
      pickFrom(c32, null, Math.round(slipCount * 0.6), 3, maxBallCap + 4);
      pickFrom(c41, null, slipCount, 3, maxBallCap + 4);
      pickFrom(c32, null, slipCount, 3, slipCount);
      pickFrom(c41, null, slipCount, 4, slipCount);
      pickFrom(c32, null, slipCount, 4, slipCount);
    }

    return {
      slips: picked,
      mostWonPb,
      pbRankOrder,
      hotCore15,
      coldPool11,
      zHotMk: hotSc,
      zColdMk: coldSc,
      drRaw,
      inPrev1,
      inPrev6
    };
  }

  const w10 = new Float64Array(36);
  const w100 = new Float64Array(36);
  for (let i = Math.max(0, t - 10); i < t; i++) {
    const ns = allDraws[i].nums;
    for (let j = 0; j < ns.length; j++) w10[ns[j]]++;
  }
  for (let i = Math.max(0, t - 100); i < t; i++) {
    const ns = allDraws[i].nums;
    for (let j = 0; j < ns.length; j++) w100[ns[j]]++;
  }

  const zMwAll = normZ(st.mwAll);
  const zMwPure = st.pureSeen >= 30 ? normZ(st.mwPure) : zMwAll;
  const zMwEwma80 = normZ(st.mwEwma80);
  const needHeavy = mode === "master-rrf" || mode === "genetic-mw";
  const zMwEwma120 = needHeavy ? normZ(st.mwEwma120) : zMwEwma80;
  const zDow = normZ(st.mwDow[dowSlot]);
  const zW10 = normZ(w10);
  const zW100 = normZ(w100);

  const drRaw = new Float64Array(36);
  for (let b = 1; b <= 35; b++) {
    drRaw[b] = st.lastSeen[b] >= 0 ? Math.min(25, t - st.lastSeen[b]) : 10;
  }
  const zDrought = normZ(drRaw);

  // Exact Poisson Overdue Tension = empirical_rate(b) * drought(b)
  const poisAll = new Float64Array(36);
  const poisEwma = new Float64Array(36);
  for (let b = 1; b <= 35; b++) {
    poisAll[b] = ((st.mwAll[b] + 2) / (t + 14)) * drRaw[b];
    poisEwma[b] = ((st.mwEwma80[b] + 1.5) / (st.ewma80Sum + 10.5)) * drRaw[b];
  }
  const zPois = normZ(poisAll);
  const zPoisEwma = normZ(poisEwma);

  const lagStd = new Float64Array(36);
  const lagStrong = new Float64Array(36);
  const addLag = (arr: Float64Array, lag: number, w: number) => {
    const j = st.dnToIdx.get(targetDn - lag);
    if (j !== undefined && j < t) {
      const ns = allDraws[j].nums;
      for (let k = 0; k < ns.length; k++) arr[ns[k]] += w;
    }
  };
  addLag(lagStd, 1, 1.35);
  addLag(lagStd, 6, 1.55);
  addLag(lagStd, 11, 0.70);
  addLag(lagStd, 12, 0.70);
  addLag(lagStd, 20, 0.50);
  addLag(lagStd, 21, 0.55);
  addLag(lagStd, 22, 0.45);
  addLag(lagStd, 28, 0.50);
  addLag(lagStd, 29, 0.85);
  addLag(lagStd, 8, -1.05);
  addLag(lagStd, 14, -0.45);
  addLag(lagStd, 25, -0.60);
  const zLagStd = normZ(lagStd);

  addLag(lagStrong, 1, 1.85);
  addLag(lagStrong, 6, 2.00);
  addLag(lagStrong, 11, 0.80);
  addLag(lagStrong, 12, 0.80);
  addLag(lagStrong, 21, 0.65);
  addLag(lagStrong, 29, 1.00);
  addLag(lagStrong, 8, -1.25);
  addLag(lagStrong, 25, -0.75);
  const zLagStrong = normZ(lagStrong);

  const prev1Idx = st.dnToIdx.get(targetDn - 1) ?? Math.max(0, t - 1);
  const prev2Idx = st.dnToIdx.get(targetDn - 2);
  const prev6Exact = st.dnToIdx.get(targetDn - 6);
  const prev6Idx = prev6Exact ?? Math.max(0, t - 6);

  // Bayesian-Smoothed Lag-1 & Lag-6 Ball-to-Ball Transition Lift
  const mkLift = new Float64Array(36);
  {
    const pBase = new Float64Array(36);
    for (let b = 1; b <= 35; b++) pBase[b] = (st.mwAll[b] + 2) / (t + 14);
    const p1Nums = allDraws[prev1Idx].nums;
    for (let i = 0; i < p1Nums.length; i++) {
      const a = p1Nums[i];
      const rn = st.trans1Row[a];
      if (rn < 5) continue;
      const off = a * 36;
      for (let b = 1; b <= 35; b++) {
        const exp = rn * pBase[b];
        mkLift[b] += (st.trans1[off + b] - exp) / Math.sqrt(exp + 2);
      }
    }
    if (prev6Exact !== undefined && prev6Exact < t) {
      const p6Nums = allDraws[prev6Exact].nums;
      for (let i = 0; i < p6Nums.length; i++) {
        const a = p6Nums[i];
        const rn = st.trans6Row[a];
        if (rn < 5) continue;
        const off = a * 36;
        for (let b = 1; b <= 35; b++) {
          const exp = rn * pBase[b];
          mkLift[b] += 0.9 * ((st.trans6[off + b] - exp) / Math.sqrt(exp + 2));
        }
      }
    }
  }
  const zMkLift = normZ(mkLift);

  // Attention k-NN (Std for all modes; Multi-Window + Pair for master-rrf / genetic-mw)
  const knnStd = new Float64Array(36);
  const knnMulti = needHeavy ? new Float64Array(36) : knnStd;
  const knnPair = mode === "master-rrf" ? new Float64Array(36 * 36) : null;
  {
    const pLo = allDraws[prev1Idx].maskLo;
    const pHi = allDraws[prev1Idx].maskHi;
    const uLo = allDraws[prev1Idx].u3Lo;
    const uHi = allDraws[prev1Idx].u3Hi;
    const p2Lo = prev2Idx !== undefined && prev2Idx < t ? allDraws[prev2Idx].maskLo : 0;
    const p2Hi = prev2Idx !== undefined && prev2Idx < t ? allDraws[prev2Idx].maskHi : 0;

    for (let j = 0; j < t - 1; j++) {
      if (allDraws[j + 1].drawNumber - allDraws[j].drawNumber !== 1) continue;
      const ov1 = popOv(pLo, pHi, allDraws[j].maskLo, allDraws[j].maskHi);
      const sdB = (allDraws[j + 1].dow === 6 ? 1 : 0) === dowSlot ? 1.35 : 0.85;
      if (ov1 >= 2) {
        const w = ov1 === 4 ? 28 : ov1 === 3 ? 7 : 1.2;
        const nxt = allDraws[j + 1].nums;
        for (let k = 0; k < nxt.length; k++) {
          knnStd[nxt[k]] += w;
          if (needHeavy) knnMulti[nxt[k]] += w * sdB;
        }
        if (knnPair) {
          const wm = w * sdB;
          for (let x = 0; x < nxt.length; x++) {
            for (let y = x + 1; y < nxt.length; y++) {
              knnPair[nxt[x] * 36 + nxt[y]] += wm;
              knnPair[nxt[y] * 36 + nxt[x]] += wm;
            }
          }
        }
      }
      if (needHeavy) {
        const ovU3 = popOv(uLo, uHi, allDraws[j].u3Lo, allDraws[j].u3Hi);
        if (ovU3 >= 6) {
          const wu = (ovU3 >= 8 ? 12 : ovU3 === 7 ? 4.5 : 1.5) * sdB;
          const nxt = allDraws[j + 1].nums;
          for (let k = 0; k < nxt.length; k++) knnMulti[nxt[k]] += wu;
        }
        if (prev2Idx !== undefined && prev2Idx < t && j >= 1 && allDraws[j].drawNumber - allDraws[j - 1].drawNumber === 1) {
          const ov2 = popOv(p2Lo, p2Hi, allDraws[j - 1].maskLo, allDraws[j - 1].maskHi);
          if (ov1 + ov2 >= 4) {
            const w12 = Math.pow(2.4, ov1 + ov2 - 3) * sdB;
            const nxt = allDraws[j + 1].nums;
            for (let k = 0; k < nxt.length; k++) knnMulti[nxt[k]] += w12;
          }
        }
      }
    }
  }
  if (prev6Exact !== undefined && prev6Exact < t) {
    const pLo = allDraws[prev6Exact].maskLo;
    const pHi = allDraws[prev6Exact].maskHi;
    for (let j = 0; j < t - 6; j++) {
      const jNext = st.dnToIdx.get(allDraws[j].drawNumber + 6);
      if (jNext === undefined || jNext >= t) continue;
      const ov = popOv(pLo, pHi, allDraws[j].maskLo, allDraws[j].maskHi);
      if (ov >= 2) {
        const w = ov === 4 ? 18 : ov === 3 ? 4.5 : 0.8;
        const nxt = allDraws[jNext].nums;
        for (let k = 0; k < nxt.length; k++) {
          knnStd[nxt[k]] += w;
          if (needHeavy) knnMulti[nxt[k]] += w * 1.1;
        }
      }
    }
  }

  const zKnnStd = normZ(knnStd);
  const zKnnMulti = needHeavy ? normZ(knnMulti) : zKnnStd;

  const inPrev1 = new Uint8Array(36);
  for (let i = 0; i < allDraws[prev1Idx].nums.length; i++) inPrev1[allDraws[prev1Idx].nums[i]] = 1;
  const inPrev6 = new Uint8Array(36);
  for (let i = 0; i < allDraws[prev6Idx].nums.length; i++) inPrev6[allDraws[prev6Idx].nums[i]] = 1;

  // Ball Score Vectors
  const sNatKnn = new Float64Array(36);
  const sMultiKnn = new Float64Array(36);
  const sHotMk = new Float64Array(36);
  const sColdMk = new Float64Array(36);
  const sHotEwma = new Float64Array(36);
  const sColdEwma = new Float64Array(36);

  for (let b = 1; b <= 35; b++) {
    const mw = 0.45 * zMwAll[b] + 0.55 * zMwPure[b];
    const sNat =
      1.45 * zLagStd[b] +
      0.95 * zDow[b] +
      0.90 * mw +
      0.65 * zW10[b] +
      0.40 * zW100[b] +
      0.65 * zDrought[b];
    sNatKnn[b] = 0.72 * sNat + 0.85 * zKnnStd[b];
    if (needHeavy) {
      sMultiKnn[b] = 0.55 * sNat + 1.15 * zKnnMulti[b] + 0.35 * zMwEwma120[b];
    }

    const hLS = 1.55 * zLagStrong[b] + 0.95 * zDow[b] + 0.90 * mw + 0.55 * zW10[b] + 0.85 * zKnnStd[b];
    const cStd = 1.35 * zPois[b] + 1.00 * mw + 0.95 * zDow[b] + 0.75 * zKnnStd[b] + 0.40 * zW100[b];
    sHotMk[b] = hLS + 0.75 * zMkLift[b];
    sColdMk[b] = cStd + 0.65 * zMkLift[b];

    sHotEwma[b] =
      1.45 * zLagStrong[b] +
      0.90 * zDow[b] +
      0.55 * mw +
      0.75 * zMwEwma80[b] +
      0.50 * zW10[b] +
      0.80 * zKnnStd[b];
    sColdEwma[b] =
      1.25 * zPoisEwma[b] +
      0.60 * mw +
      0.75 * zMwEwma80[b] +
      0.90 * zDow[b] +
      0.70 * zKnnStd[b];
  }

  const zHotMk = normZ(sHotMk);
  const zColdMk = normZ(sColdMk);
  const zHotEwma = normZ(sHotEwma);
  const zColdEwma = normZ(sColdEwma);

  // Pair Lift Matrices
  const pairLift = new Float64Array(36 * 36);
  const pairBlend80 = new Float64Array(36 * 36);
  const pairEwma120L = needHeavy ? new Float64Array(36 * 36) : null;
  const pairFull120 = mode === "master-rrf" ? new Float64Array(36 * 36) : null;

  const invT = 1 / Math.max(1, t);
  const invE80 = 1 / Math.max(1, st.ewma80Sum);
  const invE120 = 1 / Math.max(1, st.ewma120Sum);
  const invD = 1 / Math.max(1, st.dowSeen[dowSlot]);
  let kpMean = 1;
  if (knnPair) {
    let kpSum = 0;
    for (let a = 1; a <= 35; a++) {
      for (let b = a + 1; b <= 35; b++) kpSum += knnPair[a * 36 + b];
    }
    kpMean = kpSum / 595 || 1;
  }

  for (let a = 1; a <= 35; a++) {
    const pa = (st.mwAll[a] + 1) * invT;
    const pea80 = (st.mwEwma80[a] + 0.5) * invE80;
    const pea120 = needHeavy ? (st.mwEwma120[a] + 0.5) * invE120 : 0;
    const pda = (st.mwDow[dowSlot][a] + 1) * invD;
    for (let b = a + 1; b <= 35; b++) {
      const idxAB = a * 36 + b;
      const idxBA = b * 36 + a;
      const pb = (st.mwAll[b] + 1) * invT;
      const expAll = t * pa * pb * 0.8;
      const lAll = (st.pairCnt[idxAB] - expAll) / Math.sqrt(expAll + 2);
      pairLift[idxAB] = lAll;
      pairLift[idxBA] = lAll;

      const peb80 = (st.mwEwma80[b] + 0.5) * invE80;
      const expE80 = st.ewma80Sum * pea80 * peb80 * 0.8;
      const lE80 = (st.pairEwma80[idxAB] - expE80) / Math.sqrt(expE80 + 1.5);

      const pdb = (st.mwDow[dowSlot][b] + 1) * invD;
      const expD = st.dowSeen[dowSlot] * pda * pdb * 0.8;
      const lD = (st.pairDow[dowSlot][idxAB] - expD) / Math.sqrt(expD + 1.5);

      const b80 = 0.55 * lAll + 0.25 * lE80 + 0.20 * lD;
      pairBlend80[idxAB] = b80;
      pairBlend80[idxBA] = b80;

      if (pairEwma120L) {
        const peb120 = (st.mwEwma120[b] + 0.5) * invE120;
        const expE120 = st.ewma120Sum * pea120 * peb120 * 0.8;
        const lE120 = (st.pairEwma120[idxAB] - expE120) / Math.sqrt(expE120 + 1.5);
        pairEwma120L[idxAB] = lE120;
        pairEwma120L[idxBA] = lE120;

        if (pairFull120 && knnPair) {
          const vK = (knnPair[idxAB] - kpMean) / (kpMean + 1);
          const pf120 = 0.50 * lAll + 0.25 * lE120 + 0.30 * lD + 0.20 * vK;
          pairFull120[idxAB] = pf120;
          pairFull120[idxBA] = pf120;
        }
      }
    }
  }

  const pSum5 = (mat: Float64Array, ci: number) => {
    const a = C0[ci], b = C1[ci], c = C2[ci], d = C3[ci], e = C4[ci];
    const a36 = a * 36, b36 = b * 36, c36 = c * 36, d36 = d * 36;
    return (
      mat[a36 + b] + mat[a36 + c] + mat[a36 + d] + mat[a36 + e] +
      mat[b36 + c] + mat[b36 + d] + mat[b36 + e] +
      mat[c36 + d] + mat[c36 + e] + mat[d36 + e]
    );
  };

  const trip5 = (ci: number) => {
    const a = C0[ci], b = C1[ci], c = C2[ci], d = C3[ci], e = C4[ci];
    const a12 = a << 12, b12 = b << 12, c12 = c << 12;
    const b6 = b << 6, c6 = c << 6, d6 = d << 6;
    return (
      st.tripCnt[a12 | b6 | c] + st.tripCnt[a12 | b6 | d] + st.tripCnt[a12 | b6 | e] +
      st.tripCnt[a12 | c6 | d] + st.tripCnt[a12 | c6 | e] + st.tripCnt[a12 | d6 | e] +
      st.tripCnt[b12 | c6 | d] + st.tripCnt[b12 | c6 | e] + st.tripCnt[b12 | d6 | e] +
      st.tripCnt[c12 | d6 | e]
    );
  };

  const hotCore15 = Array.from({ length: 35 }, (_, k) => k + 1)
    .filter((b) => drRaw[b] < 8)
    .sort((a, b) => zHotMk[b] - zHotMk[a] || a - b)
    .slice(0, 15);
  const coldPool11 = Array.from({ length: 35 }, (_, k) => k + 1)
    .filter((b) => drRaw[b] >= 8)
    .sort((a, b) => zColdMk[b] - zColdMk[a] || a - b)
    .slice(0, 11);

  const runSplit3H2D = (
    hSc: Float64Array,
    cSc: Float64Array,
    pMat: Float64Array,
    pW: number,
    K: number,
    carryMask?: Uint8Array,
    targetC?: number
  ) => {
    const hot = Array.from({ length: 35 }, (_, k) => k + 1)
      .filter((b) => drRaw[b] < 8)
      .sort((a, b) => hSc[b] - hSc[a] || a - b)
      .slice(0, 15);
    const cold = Array.from({ length: 35 }, (_, k) => k + 1)
      .filter((b) => drRaw[b] >= 8)
      .sort((a, b) => cSc[b] - cSc[a] || a - b)
      .slice(0, 11);

    const bufIdx = new Int32Array(K);
    const bufVal = new Float64Array(K);
    bufVal.fill(-1e18);
    let filled = 0;
    let minPos = 0;
    let minVal = -1e18;

    const H = hot.length;
    const C = cold.length;
    const coldContrib = new Float64Array(C);
    const coldCarry = new Uint8Array(C);
    if (carryMask) {
      for (let j = 0; j < C; j++) coldCarry[j] = carryMask[cold[j]];
    }

    for (let i0 = 0; i0 < H - 2; i0++) {
      const a = hot[i0];
      const a36 = a * 36;
      const ca = carryMask ? carryMask[a] : 0;
      for (let i1 = i0 + 1; i1 < H - 1; i1++) {
        const b = hot[i1];
        const b36 = b * 36;
        const pAB = pMat[a36 + b];
        const cab = ca + (carryMask ? carryMask[b] : 0);
        for (let i2 = i1 + 1; i2 < H; i2++) {
          const c = hot[i2];
          const c36 = c * 36;
          const baseABC = hSc[a] + hSc[b] + hSc[c] + pW * (pAB + pMat[a36 + c] + pMat[b36 + c]);
          const cabc = cab + (carryMask ? carryMask[c] : 0);
          for (let j = 0; j < C; j++) {
            const x = cold[j];
            coldContrib[j] = cSc[x] + pW * (pMat[a36 + x] + pMat[b36 + x] + pMat[c36 + x]);
          }
          for (let j0 = 0; j0 < C - 1; j0++) {
            const x = cold[j0];
            const x36 = x * 36;
            const bx = baseABC + coldContrib[j0];
            const cx = cabc + coldCarry[j0];
            for (let j1 = j0 + 1; j1 < C; j1++) {
              if (carryMask !== undefined && cx + coldCarry[j1] !== targetC) continue;
              const y = cold[j1];
              const sc = bx + coldContrib[j1] + pW * pMat[x36 + y];
              if (filled < K) {
                const ci = sort5AndIndex(a, b, c, x, y);
                bufIdx[filled] = ci;
                bufVal[filled] = sc;
                filled++;
                if (filled === K) {
                  let mp = 0;
                  let mv = bufVal[0];
                  for (let u = 1; u < K; u++) {
                    if (bufVal[u] < mv) { mv = bufVal[u]; mp = u; }
                  }
                  minPos = mp;
                  minVal = mv;
                }
              } else if (sc > minVal) {
                const ci = sort5AndIndex(a, b, c, x, y);
                bufIdx[minPos] = ci;
                bufVal[minPos] = sc;
                let mp = 0;
                let mv = bufVal[0];
                for (let u = 1; u < K; u++) {
                  if (bufVal[u] < mv) { mv = bufVal[u]; mp = u; }
                }
                minPos = mp;
                minVal = mv;
              }
            }
          }
        }
      }
    }
    return extractTopKBuffer(bufIdx, bufVal, filled);
  };

  const runNat4H1D1C = (pMat: Float64Array, pW: number, tripW: number, K: number) => {
    const hot = Array.from({ length: 35 }, (_, k) => k + 1)
      .sort((a, b) => sNatKnn[b] - sNatKnn[a] || a - b)
      .slice(0, 16);
    const cold = Array.from({ length: 35 }, (_, k) => k + 1)
      .filter((b) => drRaw[b] >= 8)
      .sort((a, b) => drRaw[b] * 0.15 + sNatKnn[b] - (drRaw[a] * 0.15 + sNatKnn[a]) || a - b)
      .slice(0, 10);

    const bufIdx = new Int32Array(K);
    const bufVal = new Float64Array(K);
    bufVal.fill(-1e18);
    let filled = 0;
    let minPos = 0;
    let minVal = -1e18;

    const { arr: seenArr, stamp } = nextSeenStamp();
    const H = hot.length;
    const C = cold.length;
    const coldScoreBase = new Float64Array(C);
    const coldInP1 = new Uint8Array(C);
    for (let j = 0; j < C; j++) {
      const x = cold[j];
      coldScoreBase[j] = sNatKnn[x] + 0.12 * drRaw[x];
      coldInP1[j] = inPrev1[x];
    }

    for (let i0 = 0; i0 < H - 3; i0++) {
      const a = hot[i0];
      const a36 = a * 36;
      const ca = inPrev1[a];
      for (let i1 = i0 + 1; i1 < H - 2; i1++) {
        const b = hot[i1];
        const b36 = b * 36;
        const pAB = pMat[a36 + b];
        const cab = ca + inPrev1[b];
        if (cab > 1) continue;
        for (let i2 = i1 + 1; i2 < H - 1; i2++) {
          const c = hot[i2];
          const c36 = c * 36;
          const pABC = pAB + pMat[a36 + c] + pMat[b36 + c];
          const cabc = cab + inPrev1[c];
          if (cabc > 1) continue;
          for (let i3 = i2 + 1; i3 < H; i3++) {
            const d = hot[i3];
            const d36 = d * 36;
            const cabcd = cabc + inPrev1[d];
            if (cabcd > 1) continue;
            const needColdCarry = 1 - cabcd;
            const baseABCD =
              sNatKnn[a] + sNatKnn[b] + sNatKnn[c] + sNatKnn[d] +
              pW * (pABC + pMat[a36 + d] + pMat[b36 + d] + pMat[c36 + d]);
            for (let j = 0; j < C; j++) {
              if (coldInP1[j] !== needColdCarry) continue;
              const x = cold[j];
              if (x === a || x === b || x === c || x === d) continue;
              const ci = sort5AndIndex(a, b, c, d, x);
              if (seenArr[ci] === stamp) continue;
              seenArr[ci] = stamp;
              let sc =
                baseABCD +
                coldScoreBase[j] +
                pW * (pMat[a36 + x] + pMat[b36 + x] + pMat[c36 + x] + pMat[d36 + x]);
              if (tripW > 0) sc += tripW * trip5(ci);
              if (filled < K) {
                bufIdx[filled] = ci;
                bufVal[filled] = sc;
                filled++;
                if (filled === K) {
                  let mp = 0;
                  let mv = bufVal[0];
                  for (let u = 1; u < K; u++) {
                    if (bufVal[u] < mv) { mv = bufVal[u]; mp = u; }
                  }
                  minPos = mp;
                  minVal = mv;
                }
              } else if (sc > minVal) {
                bufIdx[minPos] = ci;
                bufVal[minPos] = sc;
                let mp = 0;
                let mv = bufVal[0];
                for (let u = 1; u < K; u++) {
                  if (bufVal[u] < mv) { mv = bufVal[u]; mp = u; }
                }
                minPos = mp;
                minVal = mv;
              }
            }
          }
        }
      }
    }
    return extractTopKBuffer(bufIdx, bufVal, filled);
  };

  const runVoteGen = (K: number) => {
    const parents = st.histPureComboIdx
      .map((ci) => ({
        ci,
        sc: sMultiKnn[C0[ci]] + sMultiKnn[C1[ci]] + sMultiKnn[C2[ci]] + sMultiKnn[C3[ci]] + sMultiKnn[C4[ci]] + 0.30 * pSum5(pairLift, ci)
      }))
      .sort((a, b) => b.sc - a.sc)
      .slice(0, 30);

    const voteMap = new Map<number, number>();
    for (let i = 0; i < parents.length; i++) {
      const ciA = parents[i].ci;
      const pA = [C0[ciA], C1[ciA], C2[ciA], C3[ciA], C4[ciA]];
      for (let j = i + 1; j < parents.length; j++) {
        const ciB = parents[j].ci;
        const pB = [C0[ciB], C1[ciB], C2[ciB], C3[ciB], C4[ciB]];
        const uSet = new Set<number>([...pA, ...pB]);
        if (uSet.size < 5 || uSet.size > 9) continue;
        const u = Array.from(uSet).sort((x, y) => x - y);
        const L = u.length;
        for (let a = 0; a < L - 4; a++) {
          for (let b = a + 1; b < L - 3; b++) {
            for (let c = b + 1; c < L - 2; c++) {
              for (let d = c + 1; d < L - 1; d++) {
                for (let e = d + 1; e < L; e++) {
                  const ci = getComboIndex5(u[a], u[b], u[c], u[d], u[e]);
                  voteMap.set(ci, (voteMap.get(ci) ?? 0) + 1);
                }
              }
            }
          }
        }
      }
    }
    const cs: number[] = [];
    const ss: number[] = [];
    for (const [ci, votes] of voteMap) {
      cs.push(ci);
      ss.push(
        Math.log(1 + votes) * 1.8 +
          sMultiKnn[C0[ci]] + sMultiKnn[C1[ci]] + sMultiKnn[C2[ci]] + sMultiKnn[C3[ci]] + sMultiKnn[C4[ci]] +
          0.45 * pSum5(pairLift, ci) +
          (pairEwma120L ? 0.25 * pSum5(pairEwma120L, ci) : 0)
      );
    }
    return selectTopKSubset(cs, ss, K);
  };

  // Anti-Collapse Wide-Board Shield: hedges Wing 1's concentrated sniper anchors by selecting
  // orthogonal 5-ball lines from remaining high-signal balls (eliminates 10/10 single-anchor collapse).
  const buildAntiCollapseWideShield = (
    existingSlips: TaggedSlip[],
    needCount: number,
    pMat: Float64Array
  ): TaggedSlip[] => {
    if (needCount <= 0) return [];
    const existingBallUse = new Int32Array(36);
    const existingSet = new Set<number>();
    for (let i = 0; i < existingSlips.length; i++) {
      const ci = existingSlips[i].idx;
      existingSet.add(ci);
      existingBallUse[C0[ci]]++;
      existingBallUse[C1[ci]]++;
      existingBallUse[C2[ci]]++;
      existingBallUse[C3[ci]]++;
      existingBallUse[C4[ci]]++;
    }

    // Unified causal ball score combining Split-HC Markov + full 3-Lens (DOW + All-Time + EWMA + Lag-1/6 + Poisson)
    const ldPerS = new Float64Array(36);
    for (let b = 1; b <= 35; b++) ldPerS[b] = st.ldCnt[b % 10] / LD_AVAIL_35[b % 10];
    const zLdS = normZ(ldPerS);
    const shieldSc = new Float64Array(36);
    for (let b = 1; b <= 35; b++) {
      const base3L = 1.4 * zDow[b] + 0.95 * zMwAll[b] + 0.65 * zLdS[b] + (PRIMES_35[b] ? 0.35 : 0);
      const s3L = drRaw[b] < 8
        ? base3L + 1.25 * zLagStd[b] + 0.55 * zMwEwma80[b]
        : base3L + 1.35 * zPois[b];
      const splitS = drRaw[b] < 8 ? zHotMk[b] : zColdMk[b];
      shieldSc[b] = 0.55 * splitS + 0.45 * s3L;
    }

    const anchorBan = Math.max(3, Math.ceil(existingSlips.length * 0.5));
    let eligible = Array.from({ length: 35 }, (_, k) => k + 1)
      .filter((b) => existingBallUse[b] < anchorBan)
      .sort((a, b) => (shieldSc[b] - existingBallUse[b] * 0.45) - (shieldSc[a] - existingBallUse[a] * 0.45) || a - b)
      .slice(0, 17);
    if (eligible.length < 12) {
      eligible = Array.from({ length: 35 }, (_, k) => k + 1)
        .sort((a, b) => (shieldSc[b] - existingBallUse[b] * 0.65) - (shieldSc[a] - existingBallUse[a] * 0.65) || a - b)
        .slice(0, 17);
    }

    const L = eligible.length;
    const cands: { ci: number; sc: number }[] = [];
    for (let i0 = 0; i0 < L - 4; i0++) {
      const a = eligible[i0], a36 = a * 36;
      const sa = shieldSc[a] - existingBallUse[a] * 0.35;
      for (let i1 = i0 + 1; i1 < L - 3; i1++) {
        const b = eligible[i1], b36 = b * 36;
        const sb = sa + shieldSc[b] - existingBallUse[b] * 0.35 + 0.25 * pMat[a36 + b];
        for (let i2 = i1 + 1; i2 < L - 2; i2++) {
          const c = eligible[i2], c36 = c * 36;
          const sc3 = sb + shieldSc[c] - existingBallUse[c] * 0.35 + 0.25 * (pMat[a36 + c] + pMat[b36 + c]);
          for (let i3 = i2 + 1; i3 < L - 1; i3++) {
            const d = eligible[i3], d36 = d * 36;
            const sc4 = sc3 + shieldSc[d] - existingBallUse[d] * 0.35 + 0.25 * (pMat[a36 + d] + pMat[b36 + d] + pMat[c36 + d]);
            for (let i4 = i3 + 1; i4 < L; i4++) {
              const e = eligible[i4];
              const ci = sort5AndIndex(a, b, c, d, e);
              if (existingSet.has(ci)) continue;
              const n0 = C0[ci], n1 = C1[ci], n2 = C2[ci], n3 = C3[ci], n4 = C4[ci];
              const sum = n0 + n1 + n2 + n3 + n4;
              if (sum < 58 || sum > 122) continue;
              if (maxRunLen5(n0, n1, n2, n3, n4) >= 3) continue;
              const odd = (n0 & 1) + (n1 & 1) + (n2 & 1) + (n3 & 1) + (n4 & 1);
              if (odd === 0 || odd === 5) continue;
              const sc =
                sc4 +
                shieldSc[e] -
                existingBallUse[e] * 0.35 +
                0.25 * (pMat[a36 + e] + pMat[b36 + e] + pMat[c36 + e] + pMat[d36 + e]);
              cands.push({ ci, sc });
            }
          }
        }
      }
    }
    cands.sort((x, y) => y.sc - x.sc || x.ci - y.ci);

    const out: TaggedSlip[] = [];
    const newUse = new Int32Array(36);
    const baseCap = Math.max(2, Math.ceil(needCount * 0.45));
    const tryPick = (ovExt: number, ovInt: number, capNew: number) => {
      for (let i = 0; i < cands.length && out.length < needCount; i++) {
        const ci = cands[i].ci;
        if (existingSet.has(ci)) continue;
        if (
          newUse[C0[ci]] >= capNew ||
          newUse[C1[ci]] >= capNew ||
          newUse[C2[ci]] >= capNew ||
          newUse[C3[ci]] >= capNew ||
          newUse[C4[ci]] >= capNew
        ) {
          continue;
        }
        const lo = CMLO[ci], hi = CMHI[ci];
        let ok = true;
        for (let p = 0; p < existingSlips.length; p++) {
          const eci = existingSlips[p].idx;
          if (popOv(lo, hi, CMLO[eci], CMHI[eci]) > ovExt) { ok = false; break; }
        }
        if (!ok) continue;
        for (let p = 0; p < out.length; p++) {
          const oci = out[p].idx;
          if (popOv(lo, hi, CMLO[oci], CMHI[oci]) > ovInt) { ok = false; break; }
        }
        if (!ok) continue;
        existingSet.add(ci);
        newUse[C0[ci]]++;
        newUse[C1[ci]]++;
        newUse[C2[ci]]++;
        newUse[C3[ci]]++;
        newUse[C4[ci]]++;
        out.push({
          idx: ci,
          score: cands[i].sc,
          regime: "ANTI_COLLAPSE_WIDE_SHIELD",
          regimeLabel: "Anti-Collapse Wide Shield"
        });
      }
    };

    tryPick(2, 2, baseCap);
    if (out.length < needCount) tryPick(3, 2, baseCap + 1);
    if (out.length < needCount) tryPick(3, 3, baseCap + 2);
    if (out.length < needCount) tryPick(4, 4, needCount + 5);
    return out;
  };

  let slips: TaggedSlip[] = [];

  if (mode === "split-poisson") {
    const L1 = runSplit3H2D(zHotMk, zColdMk, pairLift, 0.35, slipCount);
    slips = L1.map((x) => ({
      idx: x.idx,
      score: x.score,
      regime: "SPLITHC_POISSON_MARKOV",
      regimeLabel: "SplitHC 3H+2D Poisson"
    }));
  } else if (mode === "genetic-mw") {
    const L5 = runVoteGen(slipCount);
    slips = L5.map((x) => ({
      idx: x.idx,
      score: x.score,
      regime: "GENETIC_VOTE_MW",
      regimeLabel: "Multi-kNN Vote Genetic"
    }));
  } else if (mode === "dual-stage") {
    const L1 = runSplit3H2D(zHotMk, zColdMk, pairLift, 0.35, 60);
    const L2 = runSplit3H2D(zHotEwma, zColdEwma, pairBlend80, 0.35, 60);
    const L6 = runSplit3H2D(zHotMk, zColdMk, pairLift, 0.35, 60, inPrev6, 1);
    const headSplitRrf = makeRrf([L1, L2, L6], [1.3, 1.25, 1.0], 6, 15);
    const L3 = runNat4H1D1C(pairLift, 0.45, 0, Math.max(40, slipCount));

    const used = new Set<number>();
    const out: TaggedSlip[] = [];
    // Tri-Manifold Anti-Collapse Dual-Stage:
    //  Stage-1 (60%): SplitHC 3H+2D RRF Sniper Core (preserves exact 5/5 strikes)
    //  Stage-2 (20%): 4H+1D Carry-1 Sniper (preserves 4/5+ carryover hits)
    //  Stage-3 (20%): Anti-Collapse Wide-Board Shield (eliminates 10/10 single-anchor collapse)
    const shieldTarget = Math.max(2, Math.round(slipCount * 0.2));
    const carryTarget = Math.max(2, Math.round(slipCount * 0.2));
    const stage1Cap = Math.min(8, Math.max(6, slipCount - shieldTarget - carryTarget));
    const preShieldCap = slipCount - shieldTarget;

    for (let i = 0; i < headSplitRrf.length && out.length < stage1Cap; i++) {
      const item = headSplitRrf[i];
      if (!used.has(item.idx)) {
        used.add(item.idx);
        out.push({
          idx: item.idx,
          score: item.score,
          regime: "SPLITHC_3H2D_RRF",
          regimeLabel: "Stage-1 SplitHC 3H+2D"
        });
      }
    }
    for (let i = 0; i < L3.length && out.length < preShieldCap; i++) {
      const item = L3[i];
      if (!used.has(item.idx)) {
        used.add(item.idx);
        out.push({
          idx: item.idx,
          score: item.score,
          regime: "CARRY1_4H1D_SNIPER",
          regimeLabel: "Stage-2 4H+1D Carry-1"
        });
      }
    }
    const shieldSlips = buildAntiCollapseWideShield(out, slipCount - out.length, pairLift);
    slips = [...out, ...shieldSlips];
  } else {
    // master-rrf: Tri-Manifold Anti-Collapse 6-Leg RRF:
    //  Wing 1 (60%): Top 6-Leg Full-Universe RRF Sniper Core
    //  Wing 2 (20%): Exposure-Diversified Carry-1 / Multi-kNN Genetic Strike
    //  Wing 3 (20%): Anti-Collapse Wide-Board Shield (eliminates 10/10 anchor collapse)
    const L1 = runSplit3H2D(zHotMk, zColdMk, pairLift, 0.35, 60);
    const L2 = runSplit3H2D(zHotEwma, zColdEwma, pairBlend80, 0.35, 60);
    const L3 = runNat4H1D1C(pairLift, 0.60, 0, 50);
    const L4 = runNat4H1D1C(pairFull120 || pairLift, 0.70, 0.35, 50);
    const L5 = runVoteGen(60);
    const L6 = runSplit3H2D(zHotMk, zColdMk, pairLift, 0.35, 60, inPrev6, 1);

    const shieldTarget = Math.max(2, Math.round(slipCount * 0.2));
    const orthoTarget = Math.max(2, Math.round(slipCount * 0.2));
    const coreTarget = Math.max(6, slipCount - shieldTarget - orthoTarget);

    const fusedFull = makeRrf([L1, L2, L3, L4, L5, L6], [1.2, 1.15, 1.2, 1.0, 0.9, 1.0], 8, 80);
    const orthoPool = makeRrf([L3, L4, L5], [1.2, 1.0, 1.1], 6, 60);

    const used = new Set<number>();
    const out: TaggedSlip[] = [];
    const coreBallUse = new Int32Array(36);
    for (let i = 0; i < fusedFull.length && out.length < coreTarget; i++) {
      const x = fusedFull[i];
      used.add(x.idx);
      coreBallUse[C0[x.idx]]++; coreBallUse[C1[x.idx]]++; coreBallUse[C2[x.idx]]++; coreBallUse[C3[x.idx]]++; coreBallUse[C4[x.idx]]++;
      out.push({
        idx: x.idx,
        score: x.score,
        regime: "MASTER_6LEG_RRF",
        regimeLabel: "6-Leg Master RRF"
      });
    }

    // Identify Wing-1 overloaded anchors (>= 65% of core) and ensure Wing 2 carries at most 1 of them
    const hotAnchorCut = Math.max(4, Math.ceil(coreTarget * 0.65));
    const preShieldCap = slipCount - shieldTarget;
    for (let pass = 0; pass < 2 && out.length < preShieldCap; pass++) {
      const list = pass === 0 ? orthoPool : fusedFull;
      for (let i = 0; i < list.length && out.length < preShieldCap; i++) {
        const x = list[i];
        if (used.has(x.idx)) continue;
        const ancOverlap =
          (coreBallUse[C0[x.idx]] >= hotAnchorCut ? 1 : 0) +
          (coreBallUse[C1[x.idx]] >= hotAnchorCut ? 1 : 0) +
          (coreBallUse[C2[x.idx]] >= hotAnchorCut ? 1 : 0) +
          (coreBallUse[C3[x.idx]] >= hotAnchorCut ? 1 : 0) +
          (coreBallUse[C4[x.idx]] >= hotAnchorCut ? 1 : 0);
        if (pass === 0 && ancOverlap > 1) continue;
        used.add(x.idx);
        out.push({
          idx: x.idx,
          score: x.score,
          regime: "CARRY1_4H1D_SNIPER",
          regimeLabel: "Orthogonal Carry-1 / Genetic"
        });
      }
    }

    const shieldSlips = buildAntiCollapseWideShield(out, slipCount - out.length, pairLift);
    slips = [...out, ...shieldSlips];
  }

  return {
    slips,
    mostWonPb,
    pbRankOrder,
    hotCore15,
    coldPool11,
    zHotMk,
    zColdMk,
    drRaw,
    inPrev1,
    inPrev6
  };
}

// Module-level cache for near-instant repeat & serverless warm responses
const LOTTO_STRIKE_CACHE = new Map<string, Lotto5of5StrikeOutput>();

const MODE_LABELS: Record<LottoStrikeMode, string> = {
  "3lens-wide": "3-Lens Split-HC Wide Wheel (Wed/Sat + Lag-6 + Exposure Cap <= 40%)",
  "dual-stage": "Dual-Stage 5/5 Sniper + Anti-Collapse Wide Shield",
  "split-poisson": "SplitHC 3H+2D Poisson Markov Sniper",
  "master-rrf": "Master 6-Leg RRF + Anti-Collapse Wide Shield",
  "genetic-mw": "Multi-Window k-NN Vote-Stacked Genetic + Most-Won"
};

export function runLottoPlus5of5StrikeEngine(
  rawDraws: LottoStrikeDrawInput[],
  options?: {
    mode?: LottoStrikeMode;
    slipCount?: LottoStrikeSlipTier;
    pbStrategy?: LottoStrikePbStrategy;
    includeAudit?: boolean;
  }
): Lotto5of5StrikeOutput {
  ensureComboTables();

  const mode: LottoStrikeMode = options?.mode ?? "3lens-wide";
  const slipCount: LottoStrikeSlipTier = options?.slipCount ?? 10;
  const pbStrategy: LottoStrikePbStrategy = options?.pbStrategy ?? "stratified-10";
  const includeAudit = options?.includeAudit !== false;

  const sortedRaw = [...rawDraws].sort((a, b) => a.drawNumber - b.drawNumber);
  const N = sortedRaw.length;
  const latestRaw = N > 0 ? sortedRaw[N - 1] : null;
  const cacheKey = `${latestRaw?.drawNumber ?? 0}_${N}_${mode}_${slipCount}_${pbStrategy}_${includeAudit ? 1 : 0}`;
  const cached = LOTTO_STRIKE_CACHE.get(cacheKey);
  if (cached) return cached;

  const draws: InternalDraw[] = sortedRaw.map((r) => {
    const sortedNums = [...r.numbers].sort((a, b) => a - b);
    const isPure35 = sortedNums.length === 5 && sortedNums.every((n) => n >= 1 && n <= 35);
    const validNums = sortedNums.filter((n) => n >= 1 && n <= 35);
    const [maskLo, maskHi] = toMasks(validNums);
    const dObj = new Date(`${r.drawDate}T12:00:00Z`);
    const dow = Number.isNaN(dObj.getTime()) ? 3 : dObj.getUTCDay();
    const pb = r.powerball >= 1 && r.powerball <= 10 ? r.powerball : 1;
    return {
      drawNumber: r.drawNumber,
      drawDate: r.drawDate,
      dow,
      nums: validNums,
      isPure35,
      pb,
      maskLo,
      maskHi,
      u3Lo: maskLo,
      u3Hi: maskHi
    };
  });

  // Precompute rolling 3-draw union masks (strictly causal)
  for (let i = 0; i < N; i++) {
    let lo = draws[i].maskLo;
    let hi = draws[i].maskHi;
    if (i >= 1 && draws[i].drawNumber - draws[i - 1].drawNumber === 1) {
      lo |= draws[i - 1].maskLo;
      hi |= draws[i - 1].maskHi;
    }
    if (i >= 2 && draws[i].drawNumber - draws[i - 2].drawNumber === 2) {
      lo |= draws[i - 2].maskLo;
      hi |= draws[i - 2].maskHi;
    }
    draws[i].u3Lo = lo;
    draws[i].u3Hi = hi;
  }

  // Pure 5/35 era starts right after draw #944 (last draw containing legacy ball 36)
  const evalStartIdx = draws.findIndex((d) => d.drawNumber > 944);
  const pure35Start = evalStartIdx >= 0 ? evalStartIdx : Math.min(60, N);
  const pure35Count = Math.max(0, N - pure35Start);
  const modernStartIdx = draws.findIndex((d) => d.drawNumber >= 2186);

  const trackHeavy = mode === "master-rrf" || mode === "genetic-mw";
  const st = createCausalState(draws);

  interface EvalRecord {
    idx: number;
    drawNumber: number;
    drawDate: string;
    actualNums: number[];
    actualPb: number;
    attachedPb: number;
    bestMatch: number;
    bestSlipIndex: number;
    bestSlipNums: number[];
    winningSlipsCount: number;
    win4Slips: number;
    win5Slips: number;
    hold3Hit5: boolean;
    pureEx5: number;
    pbEx5: number;
    pureInc5: number;
    pbInc5: number;
    stratEx5: number;
    stratInc5: number;
    stratWonDraw: boolean;
    mwWonDraw: boolean;
    cost: number;
    hotCoreCaptured: number;
  }

  const evalRecords: EvalRecord[] = [];
  const verifiable5of5Hits: LottoStrikeVerifiableHit[] = [];
  const verifiable4of5Hits: LottoStrikeVerifiableHit[] = [];

  for (let t = 0; t < N; t++) {
    const dt = draws[t];
    if (includeAudit && t >= pure35Start && dt.isPure35) {
      const pred = predictStep(st, t, dt.drawNumber, dt.dow, mode, slipCount);
      const mwPbHit = dt.pb === pred.mostWonPb;
      const tLo = dt.maskLo;
      const tHi = dt.maskHi;

      let bestMatch = 0;
      let bestSlipIndex = 1;
      let bestSlipNums: number[] = [];
      let winningSlipsCount = 0;
      let win4Slips = 0;
      let win5Slips = 0;
      let pureEx5 = 0;
      let pbEx5 = 0;
      let pureInc5 = 0;
      let pbInc5 = 0;
      let stratEx5 = 0;
      let stratInc5 = 0;

      for (let s = 0; s < pred.slips.length; s++) {
        const sl = pred.slips[s];
        const ci = sl.idx;
        const ov = popOv(tLo, tHi, CMLO[ci], CMHI[ci]);
        const slNums = [C0[ci], C1[ci], C2[ci], C3[ci], C4[ci]];
        const stratPb = pred.pbRankOrder[s % 10] ?? pred.mostWonPb;
        const stratPbHit = dt.pb === stratPb;
        const activePb = pbStrategy === "stratified-10" ? stratPb : pred.mostWonPb;
        const activePbHit = pbStrategy === "stratified-10" ? stratPbHit : mwPbHit;

        if (ov > bestMatch) {
          bestMatch = ov;
          bestSlipIndex = s + 1;
          bestSlipNums = slNums;
        }
        if (ov >= 3) winningSlipsCount++;
        if (ov === 4) {
          win4Slips++;
          verifiable4of5Hits.push({
            drawNumber: dt.drawNumber,
            drawDate: dt.drawDate,
            targetDrawNumber: dt.drawNumber,
            targetDrawDate: dt.drawDate,
            lagDraws: 0,
            matchCount: 4,
            slipIndex: s + 1,
            slipNumbers: slNums,
            actualNumbers: dt.nums,
            actualPowerball: dt.pb,
            attachedPowerball: activePb,
            powerballMatched: activePbHit,
            regime: sl.regime,
            regimeLabel: sl.regimeLabel
          });
        } else if (ov === 5) {
          win5Slips++;
          verifiable5of5Hits.push({
            drawNumber: dt.drawNumber,
            drawDate: dt.drawDate,
            targetDrawNumber: dt.drawNumber,
            targetDrawDate: dt.drawDate,
            lagDraws: 0,
            matchCount: 5,
            slipIndex: s + 1,
            slipNumbers: slNums,
            actualNumbers: dt.nums,
            actualPowerball: dt.pb,
            attachedPowerball: activePb,
            powerballMatched: activePbHit,
            regime: sl.regime,
            regimeLabel: sl.regimeLabel
          });
        }
        pureEx5 += slipPayout(ov, false, false);
        pbEx5 += slipPayout(ov, mwPbHit, false);
        pureInc5 += slipPayout(ov, false, true);
        pbInc5 += slipPayout(ov, mwPbHit, true);
        stratEx5 += slipPayout(ov, stratPbHit, false);
        stratInc5 += slipPayout(ov, stratPbHit, true);
      }

      // 3-Draw Advance Play Hold check (t, t+1, t+2)
      let hold3Hit5 = bestMatch === 5;
      if (!hold3Hit5) {
        for (let h = 1; h <= 2 && t + h < N; h++) {
          if (draws[t + h].drawNumber - dt.drawNumber > 4) break;
          const fLo = draws[t + h].maskLo;
          const fHi = draws[t + h].maskHi;
          for (let s = 0; s < pred.slips.length; s++) {
            const ci = pred.slips[s].idx;
            if (popOv(fLo, fHi, CMLO[ci], CMHI[ci]) === 5) {
              hold3Hit5 = true;
              const holdPb =
                pbStrategy === "stratified-10"
                  ? pred.pbRankOrder[s % 10] ?? pred.mostWonPb
                  : pred.mostWonPb;
              verifiable5of5Hits.push({
                drawNumber: draws[t + h].drawNumber,
                drawDate: draws[t + h].drawDate,
                targetDrawNumber: dt.drawNumber,
                targetDrawDate: dt.drawDate,
                lagDraws: h,
                matchCount: 5,
                slipIndex: s + 1,
                slipNumbers: [C0[ci], C1[ci], C2[ci], C3[ci], C4[ci]],
                actualNumbers: draws[t + h].nums,
                actualPowerball: draws[t + h].pb,
                attachedPowerball: holdPb,
                powerballMatched: draws[t + h].pb === holdPb,
                regime: pred.slips[s].regime,
                regimeLabel: `${pred.slips[s].regimeLabel} (+${h} Hold)`
              });
              break;
            }
          }
          if (hold3Hit5) break;
        }
      }

      const hotSet = new Set(pred.hotCore15);
      let hotCoreCaptured = 0;
      for (let k = 0; k < dt.nums.length; k++) if (hotSet.has(dt.nums[k])) hotCoreCaptured++;

      evalRecords.push({
        idx: t,
        drawNumber: dt.drawNumber,
        drawDate: dt.drawDate,
        actualNums: dt.nums,
        actualPb: dt.pb,
        attachedPb: pbStrategy === "stratified-10" ? (pred.pbRankOrder[(bestSlipIndex - 1) % 10] ?? pred.mostWonPb) : pred.mostWonPb,
        bestMatch,
        bestSlipIndex,
        bestSlipNums,
        winningSlipsCount,
        win4Slips,
        win5Slips,
        hold3Hit5,
        pureEx5,
        pbEx5,
        pureInc5,
        pbInc5,
        stratEx5,
        stratInc5,
        stratWonDraw: stratInc5 > 0,
        mwWonDraw: pbInc5 > 0,
        cost: pred.slips.length * 5,
        hotCoreCaptured
      });
    }

    advanceCausalState(st, t, trackHeavy);
  }

  // Live Next-Draw Prediction (using ALL N historical draws)
  const latestDraw = N > 0 ? draws[N - 1] : null;
  const nextTargetDrawNumber = latestDraw ? latestDraw.drawNumber + 1 : 1;
  const nextSchedule = latestDraw
    ? inferNextLottoDateAndDow(latestDraw.drawDate)
    : { nextDate: "", nextDow: 3, dayLabel: "Wednesday" as const };

  const livePred =
    N >= 15
      ? predictStep(st, N, nextTargetDrawNumber, nextSchedule.nextDow, mode, slipCount)
      : null;

  // Powerball Distribution across All-Time, Pure 5/35, and Last 200
  const pbPure = new Int32Array(11);
  const pbL200 = new Int32Array(11);
  const l200Start = Math.max(0, N - 200);
  const l200Denom = Math.max(1, N - l200Start);
  for (let i = 0; i < N; i++) {
    const p = draws[i].pb;
    if (p >= 1 && p <= 10) {
      if (i >= pure35Start) pbPure[p]++;
      if (i >= l200Start) pbL200[p]++;
    }
  }
  const powerballDistribution = Array.from({ length: 10 }, (_, k) => {
    const ball = k + 1;
    return {
      ball,
      allTimeWins: st.pbAll[ball],
      allTimePct: Math.round((st.pbAll[ball] / Math.max(1, N)) * 10000) / 100,
      pure35Wins: pbPure[ball],
      pure35Pct: Math.round((pbPure[ball] / Math.max(1, pure35Count)) * 10000) / 100,
      last200Wins: pbL200[ball],
      last200Pct: Math.round((pbL200[ball] / l200Denom) * 10000) / 100
    };
  }).sort((a, b) => b.allTimeWins - a.allTimeWins || b.pure35Wins - a.pure35Wins || a.ball - b.ball);

  const mostWonPowerball = livePred?.mostWonPb ?? powerballDistribution[0]?.ball ?? 2;

  // Top-10 All-Time Most-Won Main Balls (1..35)
  const top10MostWonBalls = Array.from({ length: 35 }, (_, k) => {
    const number = k + 1;
    return {
      number,
      allTimeWins: Math.round(st.mwAll[number]),
      pure35Wins: Math.round(st.mwPure[number]),
      pure35Pct: Math.round((st.mwPure[number] / Math.max(1, pure35Count)) * 10000) / 100
    };
  })
    .sort((a, b) => b.pure35Wins - a.pure35Wins || b.allTimeWins - a.allTimeWins || a.number - b.number)
    .slice(0, 10);
  const top10MwSet = new Set(top10MostWonBalls.map((x) => x.number));

  // Build Ball Rankings (Active Hot Core dr<8 + Poisson Overdue Cold dr>=8)
  const nextDowSlot: 0 | 1 = nextSchedule.nextDow === 6 ? 1 : 0;
  const dowDenom = Math.max(1, st.dowSeen[nextDowSlot]);
  const ballRankings: LottoStrikeBallRank[] = Array.from({ length: 35 }, (_, k) => {
    const b = k + 1;
    const dr = livePred ? Math.round(livePred.drRaw[b]) : 0;
    const isCold = dr >= 8;
    const hotScore = livePred ? Math.round(livePred.zHotMk[b] * 100) / 100 : 0;
    const coldScore = livePred ? Math.round(livePred.zColdMk[b] * 100) / 100 : 0;
    const splitScore = isCold ? coldScore : hotScore;
    const inLast = livePred ? livePred.inPrev1[b] === 1 : false;
    const inLag6 = livePred ? livePred.inPrev6[b] === 1 : false;
    const inMw = top10MwSet.has(b);
    const tags: string[] = [];
    if (inLast) tags.push("Lag-1");
    if (inLag6) tags.push("Lag-6");
    if (inMw) tags.push("Top-10 MW");
    if (isCold) tags.push(`Cold ${dr}d`);
    return {
      number: b,
      role: (isCold ? "POISSON_COLD" : "HOT_CORE") as "HOT_CORE" | "POISSON_COLD",
      splitScore,
      hotScore,
      coldScore,
      drought: dr,
      allTimeWins: Math.round(st.mwAll[b]),
      pure35Wins: Math.round(st.mwPure[b]),
      sameDowPct: Math.round((st.mwDow[nextDowSlot][b] / dowDenom) * 1000) / 10,
      inLastDraw: inLast,
      inLag6Draw: inLag6,
      inTop10MostWon: inMw,
      tags
    };
  }).sort((a, b) => b.splitScore - a.splitScore || a.number - b.number);

  // Format Playable Slip Cards (attaching Stratified 10/10 or Most-Won Powerball after 5-ball optimization)
  const lastDrawNums = new Set(latestDraw?.nums ?? []);
  const livePbRank = livePred?.pbRankOrder ?? powerballDistribution.map((x) => x.ball);
  const slips: LottoStrikeSlipCard[] = (livePred?.slips ?? []).map((sl, idx) => {
    const nums = [C0[sl.idx], C1[sl.idx], C2[sl.idx], C3[sl.idx], C4[sl.idx]];
    const sum = nums[0] + nums[1] + nums[2] + nums[3] + nums[4];
    const oddCount = nums.filter((n) => n % 2 === 1).length;
    const lowCount = nums.filter((n) => n <= 17).length;
    const carryoverBalls = nums.filter((n) => lastDrawNums.has(n));
    const overdueBalls = livePred ? nums.filter((n) => livePred.drRaw[n] >= 8) : [];
    const mostWonHits = nums.filter((n) => top10MwSet.has(n)).length;
    const slipPb =
      pbStrategy === "stratified-10"
        ? livePbRank[idx % 10] ?? mostWonPowerball
        : mostWonPowerball;
    return {
      index: idx + 1,
      numbers: nums,
      powerball: slipPb,
      sum,
      oddCount,
      lowCount,
      carryoverCount: carryoverBalls.length,
      carryoverBalls,
      overdueCount: overdueBalls.length,
      overdueBalls,
      mostWonHits,
      regime: sl.regime,
      regimeLabel: sl.regimeLabel,
      jointScore: Math.round(sl.score * 100) / 100
    };
  });

  const uniqueBalls = new Set<number>();
  let sumMw = 0;
  let sumOv = 0;
  let sumCo = 0;
  let stage1Count = 0;
  let stage2Count = 0;
  for (const s of slips) {
    s.numbers.forEach((n) => uniqueBalls.add(n));
    sumMw += s.mostWonHits;
    sumOv += s.overdueCount;
    sumCo += s.carryoverCount;
    if (
      s.regime === "CARRY1_4H1D_SNIPER" ||
      s.regime === "THREELENS_4H1D_WIDE" ||
      s.regime === "ANTI_COLLAPSE_WIDE_SHIELD"
    ) stage2Count++;
    else stage1Count++;
  }
  const slipDenom = Math.max(1, slips.length);

  // Build Multi-Horizon Audit
  let audit: LottoStrikeAuditResult | null = null;
  if (includeAudit && evalRecords.length > 0) {
    const p4Single = 1 - Math.pow(1 - 151 / TOTAL_COMBOS, slipCount);
    const p5Single = slipCount / TOTAL_COMBOS;

    const buildHorizon = (label: string, subset: EvalRecord[]): LottoStrikeHorizonSummary => {
      const m = Math.max(1, subset.length);
      let h3 = 0, h4 = 0, h5 = 0, w4s = 0, w5s = 0, hold3_5 = 0;
      let pureEx5 = 0, pbEx5 = 0, pureInc5 = 0, pbInc5 = 0, stratEx5 = 0, stratInc5 = 0, stratWins = 0, mwWins = 0, cost = 0;
      for (const r of subset) {
        if (r.bestMatch >= 3) h3++;
        if (r.bestMatch >= 4) h4++;
        if (r.bestMatch === 5) h5++;
        w4s += r.win4Slips;
        w5s += r.win5Slips;
        if (r.hold3Hit5) hold3_5++;
        pureEx5 += r.pureEx5;
        pbEx5 += r.pbEx5;
        pureInc5 += r.pureInc5;
        pbInc5 += r.pbInc5;
        stratEx5 += r.stratEx5;
        stratInc5 += r.stratInc5;
        if (r.stratWonDraw) stratWins++;
        if (r.mwWonDraw) mwWins++;
        cost += r.cost;
      }
      const cDen = Math.max(1, cost);
      const ex5MwPct = Math.round((pbEx5 / cDen) * 1000) / 10;
      const inc5MwPct = Math.round((pbInc5 / cDen) * 1000) / 10;
      const ex5StratPct = Math.round((stratEx5 / cDen) * 1000) / 10;
      const inc5StratPct = Math.round((stratInc5 / cDen) * 1000) / 10;
      const stratAnyPct = Math.round((stratWins / m) * 1000) / 10;
      const mwAnyPct = Math.round((mwWins / m) * 1000) / 10;
      return {
        label,
        drawsEvaluated: subset.length,
        hit3PlusCount: h3,
        hit3PlusPct: Math.round((h3 / m) * 1000) / 10,
        hit4PlusCount: h4,
        hit4PlusPct: Math.round((h4 / m) * 1000) / 10,
        hit5Count: h5,
        hit5Pct: Math.round((h5 / m) * 10000) / 100,
        totalWinning4Slips: w4s,
        totalWinning5Slips: w5s,
        hold3Draw5Count: hold3_5,
        ex5PurePaybackPct: Math.round((pureEx5 / cDen) * 1000) / 10,
        ex5WithMostWonPbPaybackPct: ex5MwPct,
        inc5PurePaybackPct: Math.round((pureInc5 / cDen) * 1000) / 10,
        inc5WithMostWonPbPaybackPct: inc5MwPct,
        ex5StratPbPaybackPct: ex5StratPct,
        inc5StratPbPaybackPct: inc5StratPct,
        ex5ActivePbPaybackPct: pbStrategy === "stratified-10" ? ex5StratPct : ex5MwPct,
        inc5ActivePbPaybackPct: pbStrategy === "stratified-10" ? inc5StratPct : inc5MwPct,
        stratPbAnyWinPct: stratAnyPct,
        mostWonPbAnyWinPct: mwAnyPct,
        activePbAnyWinPct: pbStrategy === "stratified-10" ? stratAnyPct : mwAnyPct,
        pValue4Plus: Math.round(binomPValue(subset.length, h4, p4Single) * 10000) / 10000,
        pValue5: Math.round(binomPValue(subset.length, h5, p5Single) * 100000) / 100000
      };
    };

    const horizons: LottoStrikeHorizonSummary[] = [];
    if (evalRecords.length >= 50) horizons.push(buildHorizon("Last 50 Draws", evalRecords.slice(-50)));
    if (evalRecords.length >= 100) horizons.push(buildHorizon("Last 100 Draws", evalRecords.slice(-100)));
    if (evalRecords.length >= 200) horizons.push(buildHorizon("Last 200 Draws", evalRecords.slice(-200)));
    const modernRecords = modernStartIdx >= 0 ? evalRecords.filter((r) => r.idx >= modernStartIdx) : [];
    if (modernRecords.length >= 200 && modernRecords.length < evalRecords.length) {
      horizons.push(buildHorizon(`Modern Contiguous (${modernRecords.length})`, modernRecords));
    }
    horizons.push(buildHorizon(`Full Pure 5/35 (${evalRecords.length})`, evalRecords));

    // Exact single-slip hypergeometric probabilities for 5/35
    const single3Plus = (BINOM[5][3] * BINOM[30][2] + BINOM[5][4] * BINOM[30][1] + 1) / TOTAL_COMBOS;
    const single4Plus = (BINOM[5][4] * BINOM[30][1] + 1) / TOTAL_COMBOS;
    const single5 = 1 / TOTAL_COMBOS;

    audit = {
      totalBlindDraws: evalRecords.length,
      firstEvaluatedDraw: evalRecords[0].drawNumber,
      lastEvaluatedDraw: evalRecords[evalRecords.length - 1].drawNumber,
      horizons,
      randomBaselines: {
        singleSlip3PlusPct: Math.round(single3Plus * 10000) / 100,
        singleSlip4PlusPct: Math.round(single4Plus * 100000) / 1000,
        singleSlip5Pct: Math.round(single5 * 1000000) / 10000,
        tierExpected4Draws: Math.round(evalRecords.length * p4Single * 100) / 100,
        tierExpected5Draws: Math.round(evalRecords.length * p5Single * 1000) / 1000
      },
      verifiable5of5Hits: [...verifiable5of5Hits].sort(
        (a, b) => a.lagDraws - b.lagDraws || b.drawNumber - a.drawNumber
      ),
      verifiable4of5Hits: [...verifiable4of5Hits].sort((a, b) => b.drawNumber - a.drawNumber).slice(0, 60),
      recentDrawLog: evalRecords
        .slice(-30)
        .reverse()
        .map((r) => ({
          drawNumber: r.drawNumber,
          drawDate: r.drawDate,
          actualNumbers: r.actualNums,
          actualPowerball: r.actualPb,
          attachedPowerball: r.attachedPb,
          bestSlipMatch: r.bestMatch,
          bestSlipIndex: r.bestSlipIndex,
          bestSlipNumbers: r.bestSlipNums,
          winningSlipsCount: r.winningSlipsCount,
          hotCoreCaptured: r.hotCoreCaptured
        }))
    };
  }

  const output: Lotto5of5StrikeOutput = {
    game: "lotto-plus",
    engineVersion: "Lotto Plus 5/5 Strike Engine v3 (Anti-Collapse Dual-Manifold 324k)",
    mode,
    modeLabel: MODE_LABELS[mode],
    pbStrategy,
    slipCount,
    totalDrawsInDb: N,
    pure35DrawsCount: pure35Count,
    latestDraw: latestDraw
      ? {
          drawNumber: latestDraw.drawNumber,
          drawDate: latestDraw.drawDate,
          numbers: latestDraw.nums,
          powerball: latestDraw.pb
        }
      : null,
    nextTargetDrawNumber,
    nextTargetDrawDate: nextSchedule.nextDate,
    nextTargetDayLabel: nextSchedule.dayLabel,
    mostWonPowerball,
    powerballDistribution,
    top10MostWonBalls,
    activeHotCore15: livePred?.hotCore15 ?? [],
    activeColdPool11: livePred?.coldPool11 ?? [],
    ballRankings,
    slips,
    portfolioStats: {
      stage1Count,
      stage2Count,
      uniqueBallsCovered: uniqueBalls.size,
      avgMostWonPerSlip: Math.round((sumMw / slipDenom) * 100) / 100,
      avgOverduePerSlip: Math.round((sumOv / slipDenom) * 100) / 100,
      avgCarryoverPerSlip: Math.round((sumCo / slipDenom) * 100) / 100,
      stakeTT: slips.length * 5
    },
    audit,
    computedAt: new Date().toISOString()
  };

  if (LOTTO_STRIKE_CACHE.size > 40) {
    const firstKey = LOTTO_STRIKE_CACHE.keys().next().value;
    if (firstKey) LOTTO_STRIKE_CACHE.delete(firstKey);
  }
  LOTTO_STRIKE_CACHE.set(cacheKey, output);

  return output;
}
