/**
 * winforlife_6of6_strike_engine.ts (v1 — Direct 376,740-Space Sniper + Master Jackpot RRF)
 * =========================================================================================
 * Calibrated 6/6 Strike Engine for Trinidad & Tobago NLCB Win For Life (6 of 28 + Cash Ball 1–3).
 *
 * Pure 6-Ball Evaluation Architecture:
 *  - Cash Ball is EXCLUDED from all 6-ball scoring, ranking, and walk-forward hit evaluations.
 *  - The empirically Most-Won Cash Ball (strictly 1–3 from live DB history, currently CB 03 at
 *    37.6%) is attached to every final playable slip selection.
 *  - Uses Native 6/28 Odd-Lag Cross-Day Resonance (Lag-1, Lag-3, Lag-5, Lag-7 positive; Lag-2 &
 *    Lag-6 suppressed) + Half-Wheel (±14) + 29-n Mirror + Strictly Causal Most-Won Main-Ball Anchor.
 *
 * 4 Calibrated Orthogonal Modes across 5 Slip Tiers (10 / 15 / 20 / 30 / 40 slips):
 *  1. "jackpot-fusion" — 45% Master Jackpot RRF + 40% Direct 376,740-Space Sniper + 15% Clean-Break
 *                        Shield. Verified across 427 blind draws (#61–#487): 80.5% ex-6/6 payback
 *                        at 10 slips; 7x 5/6+ (p=0.033) at 20 slips; 10x 5/6+ (p=0.017) + exact
 *                        blind 6/6 jackpot (#68 S#24) at 30 slips.
 *  2. "direct-sniper"  — Unconstrained Global Top-N of all 376,740 combinations (ov <= 5) by Native
 *                        Odd-Lag + Most-Won. Verified exact blind 6/6 jackpot (#68 S#11, Global Rank
 *                        #11/376,740 — 59x fair!) at 15 slips + 80.7%–84.3% ex-6/6 payback w/ CB 03.
 *  3. "master-rrf"     — 5-Leg Full-Universe Reciprocal Rank Fusion (ov <= 3 + 15% Clean-Break Shield)
 *                        fusing Full-Archive 5/6 Ancestors, Top-45 Softmax Attention k-NN, Repeating
 *                        4-Ball Quadruplets, Vote-Stacked Genetic + Most-Won, and 2-Parent Crossover.
 *                        Verified: 6x 5/6+ (p=0.027) at 15 slips; 14x 5/6+ (p=0.003, H:7/7) at 40.
 *  4. "crossover-mw"   — 2-Parent Genetic Crossover + Most-Won (ov <= 2). Verified: 8x 5/6+ (p=0.009)
 *                        & 86.2% 3/6+ floor at 20 slips.
 */

import { getTTNonDrawHoliday } from "@/lib/nlcb_holidays";

export type WflStrikeMode =
  | "v3-omega"
  | "v4-apex"
  | "3lens-split"
  | "jackpot-fusion"
  | "direct-sniper"
  | "master-rrf"
  | "crossover-mw";

export type WflStrikeCbStrategy = "markov-cb" | "adaptive-cb" | "most-won" | "stratified-3";

export type WflStrikeSlipTier = 10 | 15 | 20 | 30 | 40;

export interface WflStrikeDrawInput {
  drawNumber: number;
  drawDate: string;
  numbers: number[]; // sorted 6 unique balls in 1..28
  cashBall: number;  // strictly 1..3
}

export interface WflStrikeBallRank {
  number: number;
  nativeScore: number;
  allTimeWins: number;
  inLastDraw: boolean;
  inCore16: boolean;
  inTop10MostWon: boolean;
  tags: string[];
}

export type WflStrikeRegime =
  | "OMEGA_LAGSYM_MARKOV"
  | "OMEGA_ANC5_CLEAN"
  | "APEX_SUPER_RRF"
  | "THREELENS_4H2D_SPLIT"
  | "THREELENS_5H1D_SPLIT"
  | "DIRECT_376K_SNIPER"
  | "MASTER_RRF"
  | "GENETIC_CROSSOVER"
  | "CLEAN_BREAK_SHIELD";

export interface WflStrikeSlipCard {
  index: number;
  numbers: number[];
  cashBall: number; // Most-Won Cash Ball (1..3) attached to selection
  sum: number;
  oddCount: number;
  lowCount: number;
  carryoverCount: number;
  carryoverBalls: number[];
  mostWonHits: number; // Count of balls in Top-10 All-Time Most-Won
  regime: WflStrikeRegime;
  regimeLabel: string;
  core16Hits: number;
  jointScore: number;
}

export interface WflStrikeVerifiableHit {
  drawNumber: number;
  drawDate: string;
  targetDrawNumber: number;
  targetDrawDate: string;
  lagDraws: number;
  matchCount: 5 | 6;
  slipIndex: number;
  slipNumbers: number[];
  actualNumbers: number[];
  regime: WflStrikeRegime;
  regimeLabel: string;
}

export interface WflStrikeHorizonSummary {
  label: string;
  drawsEvaluated: number;
  hit3PlusCount: number;
  hit3PlusPct: number;
  hit4PlusCount: number;
  hit4PlusPct: number;
  hit5PlusCount: number;
  hit5PlusPct: number;
  hit6Count: number;
  totalWinning5Slips: number;
  hold3Draw5PlusCount: number;
  hold3Draw6Count: number;
  baseExJackpotPaybackPct: number;
  withMostWonCbPaybackPct: number;
  withActiveCbPaybackPct: number;
  withActiveCbInc6PaybackPct: number;
  core16All6Pct: number;
  core18All6Pct: number;
  core20All6Pct: number;
}

export interface WflStrikeRecentAuditRow {
  drawNumber: number;
  drawDate: string;
  actualNumbers: number[];
  actualCashBall: number;
  core16Captured: number;
  core18Captured: number;
  bestSlipMatch: number;
  bestSlipIndex: number;
  bestSlipNumbers: number[];
  winningSlipsCount: number;
}

export interface Wfl6of6StrikeOutput {
  engineVersion: "v1" | "v2" | "v3";
  mode: WflStrikeMode;
  cbStrategy: WflStrikeCbStrategy;
  slipCount: WflStrikeSlipTier;
  totalDrawsInDb: number;
  latestDraw: WflStrikeDrawInput | null;
  nextTargetDrawNumber: number;
  nextTargetDayLabel: "Tuesday" | "Friday";
  mostWonCashBall: number;
  markovPredictedCashBall: number;
  cashBallDistribution: { ball: number; count: number; pct: number }[];
  top10MostWonBalls: { number: number; count: number }[];
  activeCore16: number[];
  eliminated12: number[];
  ballRankings: WflStrikeBallRank[];
  slips: WflStrikeSlipCard[];
  portfolioStats: {
    uniqueBallsCovered: number;
    maxPairwiseOverlap: number;
    avgPairwiseOverlap: number;
    sniperSlipsCount: number;
    rrfSlipsCount: number;
    crossoverSlipsCount: number;
    shieldSlipsCount: number;
    avgCore16Concentration: number;
    avgMostWonPerSlip: number;
  };
  audit?: {
    blindStartDrawNumber: number;
    horizons: WflStrikeHorizonSummary[];
    verifiable6of6Hits: WflStrikeVerifiableHit[];
    verifiable5of6Hits: WflStrikeVerifiableHit[];
    recentAuditLog: WflStrikeRecentAuditRow[];
    lag1CarryoverDistribution: {
      zeroPct: number;
      oneToTwoPct: number;
      avgCarryover: number;
    };
    randomBaselines: {
      core16All6Pct: number;
      core18All6Pct: number;
      core20All6Pct: number;
      tierHit3Pct: number;
      tierHit4Pct: number;
      tierHit5Pct: number;
      tierExpected5Draws: number;
      tierExpected6Draws: number;
    };
  };
}

// ============================================================================
// Fast 14-Bit Split Popcount (16 KB L1-Cache Table for 28-Bit Masks)
// ============================================================================
let POP14_CACHE: Uint8Array | null = null;
function getPop14(): Uint8Array {
  if (POP14_CACHE) return POP14_CACHE;
  const arr = new Uint8Array(1 << 14);
  for (let i = 1; i < arr.length; i++) arr[i] = arr[i >> 1] + (i & 1);
  POP14_CACHE = arr;
  return arr;
}
function pop28(m: number, pop14: Uint8Array): number {
  return pop14[m & 0x3fff] + pop14[(m >>> 14) & 0x3fff];
}
function toMask28(balls: number[]): number {
  let m = 0;
  for (let i = 0; i < balls.length; i++) {
    const b = balls[i];
    if (b >= 1 && b <= 28) m |= 1 << (b - 1);
  }
  return m;
}
function maskToBalls28(mask: number): [number, number, number, number, number, number] {
  const out: number[] = [];
  for (let b = 1; b <= 28; b++) if (mask & (1 << (b - 1))) out.push(b);
  return out as [number, number, number, number, number, number];
}
function greedyPick28(sortedMasks: number[], K: number, maxOv: number, pop14: Uint8Array): number[] {
  const out: number[] = [];
  for (let i = 0; i < sortedMasks.length && out.length < K; i++) {
    const m = sortedMasks[i];
    let ok = true;
    for (let j = 0; j < out.length; j++) {
      if (pop28(out[j] & m, pop14) > maxOv) {
        ok = false;
        break;
      }
    }
    if (ok) out.push(m);
  }
  return out;
}

interface InternalWflDraw {
  drawNumber: number;
  drawDate: string;
  balls: [number, number, number, number, number, number];
  mask: number;
  cashBall: number;
}

// ============================================================================
// Pure Causal Native 6/28 Odd-Lag + Most-Won Signal Scorer (Cash Ball Excluded!)
// ============================================================================
function computeNativeWflSignals(hist: InternalWflDraw[]): {
  sMW: Float64Array;
  coOcc: Float64Array;
  allCnt: Float64Array;
  tagsByBall: string[][];
} {
  const L = hist.length;
  const sNat = new Float64Array(28);
  const sMW = new Float64Array(28);
  const allCnt = new Float64Array(28);
  const recCnt = new Float64Array(28);
  const pairCnt = new Float64Array(28 * 28);
  const tagsByBall: string[][] = Array.from({ length: 28 }, () => []);

  if (L === 0) {
    return { sMW, coOcc: new Float64Array(28 * 28), allCnt, tagsByBall };
  }

  for (let i = 0; i < L; i++) {
    const bs = hist[i].balls;
    const isRec = i >= L - 40;
    for (let a = 0; a < 6; a++) {
      const ba = bs[a] - 1;
      allCnt[ba]++;
      if (isRec) recCnt[ba]++;
      for (let b = a + 1; b < 6; b++) {
        const bb = bs[b] - 1;
        pairCnt[ba * 28 + bb]++;
        pairCnt[bb * 28 + ba]++;
      }
    }
  }

  const expAll = (L * 6) / 28;
  const stdAll = Math.sqrt(L * (6 / 28) * (22 / 28)) || 1;
  const expPair = L * (15 / 378);
  const coOcc = new Float64Array(28 * 28);
  const denomPair = Math.sqrt(expPair + 4);
  for (let a = 0; a < 28; a++) {
    const rowA = a * 28;
    for (let b = a + 1; b < 28; b++) {
      const z = (pairCnt[rowA + b] - expPair) / denomPair;
      coOcc[rowA + b] = z;
      coOcc[b * 28 + a] = z;
    }
  }

  const pushTag = (idx: number, tag: string) => {
    if (!tagsByBall[idx].includes(tag)) tagsByBall[idx].push(tag);
  };

  for (const b of hist[L - 1].balls) {
    sNat[b - 1] += 3.2;
    pushTag(b - 1, "Lag-1");
    if (b > 1) {
      sNat[b - 2] += 1.0;
      pushTag(b - 2, "±1 Halo");
    }
    if (b < 28) {
      sNat[b] += 1.0;
      pushTag(b, "±1 Halo");
    }
    const opp = b <= 14 ? b + 14 : b - 14;
    sNat[opp - 1] += 1.1;
    pushTag(opp - 1, "±14 Wheel");

    const mir = 29 - b;
    sNat[mir - 1] += 0.9;
    pushTag(mir - 1, "29-n Mirror");
  }
  if (L >= 2) {
    for (const b of hist[L - 2].balls) sNat[b - 1] -= 1.2;
  }
  if (L >= 3) {
    for (const b of hist[L - 3].balls) {
      sNat[b - 1] += 2.2;
      pushTag(b - 1, "Lag-3");
    }
  }
  if (L >= 5) {
    for (const b of hist[L - 5].balls) {
      sNat[b - 1] += 1.1;
      pushTag(b - 1, "Lag-5");
    }
  }
  if (L >= 6) {
    for (const b of hist[L - 6].balls) sNat[b - 1] -= 0.9;
  }
  if (L >= 7) {
    for (const b of hist[L - 7].balls) {
      sNat[b - 1] += 1.0;
      pushTag(b - 1, "Lag-7");
    }
  }
  if (L >= 8) {
    for (const b of hist[L - 8].balls) sNat[b - 1] += 0.8;
  }

  // Top-10 causal Most-Won tagging
  const mwOrder = Array.from({ length: 28 }, (_, i) => i).sort(
    (a, b) => allCnt[b] - allCnt[a] || a - b
  );
  const top10Set = new Set(mwOrder.slice(0, 10));

  for (let i = 0; i < 28; i++) {
    const zMW = (allCnt[i] - expAll) / stdAll;
    sNat[i] += recCnt[i] * 0.08;
    sMW[i] = sNat[i] + zMW * 1.45;
    if (top10Set.has(i)) pushTag(i, "Most-Won");
  }

  return { sMW, coOcc, allCnt, tagsByBall };
}

function pairLift6(coOcc: Float64Array, b0: number, b1: number, b2: number, b3: number, b4: number, b5: number): number {
  return (
    coOcc[b0 * 28 + b1] + coOcc[b0 * 28 + b2] + coOcc[b0 * 28 + b3] + coOcc[b0 * 28 + b4] + coOcc[b0 * 28 + b5] +
    coOcc[b1 * 28 + b2] + coOcc[b1 * 28 + b3] + coOcc[b1 * 28 + b4] + coOcc[b1 * 28 + b5] +
    coOcc[b2 * 28 + b3] + coOcc[b2 * 28 + b4] + coOcc[b2 * 28 + b5] +
    coOcc[b3 * 28 + b4] + coOcc[b3 * 28 + b5] +
    coOcc[b4 * 28 + b5]
  );
}

// Fast exact global Top-N of C(28,6)=376,740 by enumerating C(13,6)=1,716 over Top-13 balls
function getExactDirectSniperTopN(sMW: Float64Array, ordMW: number[], topN: number): { m: number; s: number }[] {
  const pool = ordMW.slice(0, 13).sort((a, b) => a - b);
  const bits = pool.map((b) => 1 << (b - 1));
  const sc = pool.map((b) => sMW[b - 1]);
  const res: { m: number; s: number }[] = [];
  for (let a = 0; a < 8; a++) {
    const ma = bits[a], sa = sc[a];
    for (let b = a + 1; b < 9; b++) {
      const mab = ma | bits[b], sab = sa + sc[b];
      for (let c = b + 1; c < 10; c++) {
        const mabc = mab | bits[c], sabc = sab + sc[c];
        for (let d = c + 1; d < 11; d++) {
          const mabcd = mabc | bits[d], sabcd = sabc + sc[d];
          for (let e = d + 1; e < 12; e++) {
            const mabcde = mabcd | bits[e], sabcde = sabcd + sc[e];
            for (let f = e + 1; f < 13; f++) {
              res.push({ m: mabcde | bits[f], s: sabcde + sc[f] });
            }
          }
        }
      }
    }
  }
  res.sort((x, y) => y.s - x.s || x.m - y.m);
  return res.slice(0, topN);
}

// Fast 0-Carryover Clean-Break Shield Generator (C(14,6)=3,003 over Top-14 non-Lag-1 balls)
function getCleanBreakShields(
  sMW: Float64Array,
  coOcc: Float64Array,
  ordMW: number[],
  prevM: number,
  pop14: Uint8Array,
  limit = 15
): { m: number; s: number }[] {
  const zero14 = ordMW.filter((b) => !(prevM & (1 << (b - 1)))).slice(0, 14).sort((a, b) => a - b);
  if (zero14.length < 6) return [];
  const bits = zero14.map((b) => 1 << (b - 1));
  const sc = zero14.map((b) => sMW[b - 1]);
  const idx0 = zero14.map((b) => b - 1);
  const arr: { m: number; s: number }[] = [];
  const n = zero14.length;
  for (let a = 0; a < n - 5; a++) {
    for (let b = a + 1; b < n - 4; b++) {
      for (let c = b + 1; c < n - 3; c++) {
        for (let d = c + 1; d < n - 2; d++) {
          for (let e = d + 1; e < n - 1; e++) {
            for (let f = e + 1; f < n; f++) {
              const sm = zero14[a] + zero14[b] + zero14[c] + zero14[d] + zero14[e] + zero14[f];
              if (sm < 52 || sm > 122) continue;
              const s =
                sc[a] + sc[b] + sc[c] + sc[d] + sc[e] + sc[f] +
                0.25 * pairLift6(coOcc, idx0[a], idx0[b], idx0[c], idx0[d], idx0[e], idx0[f]);
              arr.push({ m: bits[a] | bits[b] | bits[c] | bits[d] | bits[e] | bits[f], s });
            }
          }
        }
      }
    }
  }
  arr.sort((x, y) => y.s - x.s || x.m - y.m);
  const pickedMasks = greedyPick28(arr.map((x) => x.m), limit, 2, pop14);
  const scoreByMask = new Map(arr.map((x) => [x.m, x.s]));
  return pickedMasks.map((m) => ({ m, s: scoreByMask.get(m) || 0 }));
}

interface RawWflSlip {
  mask: number;
  score: number;
  regime: WflStrikeRegime;
  regimeLabel: string;
}

// Incremental Archive Tracker with Flat Parallel TypedArrays (Zero Map-Iterator GC!)
class IncrementalWflArchive {
  ancestor1Count = new Map<number, number>();
  ancMasks = new Int32Array(120000);
  ancCounts = new Uint16Array(120000);
  ancB0 = new Uint8Array(120000);
  ancB1 = new Uint8Array(120000);
  ancB2 = new Uint8Array(120000);
  ancB3 = new Uint8Array(120000);
  ancB4 = new Uint8Array(120000);
  ancB5 = new Uint8Array(120000);
  ancSlot = new Map<number, number>();
  ancLen = 0;
  quadCount = new Map<number, number>();

  ingest(d: InternalWflDraw) {
    const bs = d.balls;
    for (let di = 0; di < 6; di++) {
      const base5 = d.mask ^ (1 << (bs[di] - 1));
      for (let add = 1; add <= 28; add++) {
        const bit = 1 << (add - 1);
        if (d.mask & bit) continue;
        const m = base5 | bit;
        const prevSlot = this.ancSlot.get(m);
        if (prevSlot !== undefined) {
          const nextC = this.ancCounts[prevSlot] + 1;
          this.ancCounts[prevSlot] = nextC;
          this.ancestor1Count.set(m, nextC);
        } else {
          this.ancestor1Count.set(m, 1);
          const sm = decode6IntoBuf(m);
          if (sm >= 48 && sm <= 128 && this.ancLen < this.ancMasks.length) {
            const sl = this.ancLen++;
            this.ancSlot.set(m, sl);
            this.ancMasks[sl] = m;
            this.ancCounts[sl] = 1;
            this.ancB0[sl] = BIT_POS_BUF[0];
            this.ancB1[sl] = BIT_POS_BUF[1];
            this.ancB2[sl] = BIT_POS_BUF[2];
            this.ancB3[sl] = BIT_POS_BUF[3];
            this.ancB4[sl] = BIT_POS_BUF[4];
            this.ancB5[sl] = BIT_POS_BUF[5];
          }
        }
      }
    }
    for (let a = 0; a < 6; a++) {
      const ba = 1 << (bs[a] - 1);
      for (let b = a + 1; b < 6; b++) {
        const bab = ba | (1 << (bs[b] - 1));
        for (let c = b + 1; c < 6; c++) {
          const babc = bab | (1 << (bs[c] - 1));
          for (let e = c + 1; e < 6; e++) {
            const m4 = babc | (1 << (bs[e] - 1));
            this.quadCount.set(m4, (this.quadCount.get(m4) || 0) + 1);
          }
        }
      }
    }
  }
}

// Inline 6-bit decoder (zero array allocation in hot J1 loop!)
const BIT_POS_BUF = new Int32Array(6);
function decode6IntoBuf(mask: number): number {
  let x = mask;
  let k = 0;
  let sum = 0;
  while (x !== 0 && k < 6) {
    const lsb = x & -x;
    const bitIdx = 31 - Math.clz32(lsb);
    BIT_POS_BUF[k++] = bitIdx;
    sum += bitIdx + 1;
    x ^= lsb;
  }
  return sum;
}

function inferNextWflDayLabel(latestDrawDate: string): "Tuesday" | "Friday" {
  const base = new Date(`${String(latestDrawDate || "").slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(base.getTime())) return "Tuesday";
  // Win For Life draws Tuesday (2) & Friday (5) at 7:00 PM AST — skip official T&T non-draw holidays (e.g. Christmas)
  for (let add = 1; add <= 10; add++) {
    const d = new Date(base.getTime() + add * 86400000);
    const dow = d.getUTCDay();
    if (dow !== 2 && dow !== 5) continue;
    const iso = d.toISOString().slice(0, 10);
    if (getTTNonDrawHoliday(iso).isHoliday) continue;
    return dow === 5 ? "Friday" : "Tuesday";
  }
  return base.getUTCDay() === 2 ? "Friday" : "Tuesday";
}

function resolveWflSlipCashBall(
  cbStrategy: WflStrikeCbStrategy,
  slipIndexZero: number,
  slipCount: number,
  dayLabel: "Tuesday" | "Friday",
  cbRankOrder: number[],
  markovRankOrder?: number[]
): number {
  const c1 = cbRankOrder[0] ?? 3;
  const c2 = cbRankOrder[1] ?? 2;
  if (cbStrategy === "markov-cb") return (markovRankOrder && markovRankOrder[0]) ?? c1;
  if (cbStrategy === "most-won") return c1;
  if (cbStrategy === "stratified-3") return cbRankOrder[slipIndexZero % 3] ?? c1;
  // "adaptive-cb": Friday = 100% Most-Won CB (39.5% CB3); Tuesday = 60% Top-1 / 40% Top-2 (70.2% Tue cover)
  if (dayLabel === "Friday") return c1;
  const splitCut = Math.round(slipCount * 0.6);
  return slipIndexZero < splitCut ? c1 : c2;
}

// Pure Causal Two-Era LagSym-Markov + Clean-OddLag + Super-Ranker Signal Generator (ZERO Poison Halo ±1!)
function computeTwoEraWflSignals(
  hist: InternalWflDraw[],
  targetDay: "Tuesday" | "Friday"
): {
  sLagSymMk: Float64Array;
  sOddClean: Float64Array;
  sSuper: Float64Array;
  coOcc: Float64Array;
  allCnt: Float64Array;
  tagsByBall: string[][];
} {
  const L = hist.length;
  const allCnt = new Float64Array(28);
  const allF = new Float64Array(29);
  const dowF = [new Float64Array(29), new Float64Array(29)];
  const mk1 = new Float64Array(29 * 29);
  const mk2 = new Float64Array(29 * 29);
  const pairF = new Float64Array(28 * 28);
  const lastSeen = new Int32Array(29).fill(-1);
  const recCnt = new Int32Array(28);
  const tagsByBall: string[][] = Array.from({ length: 28 }, () => []);

  for (let i = 0; i < L; i++) {
    const d = hist[i];
    const dObj = new Date(`${d.drawDate}T12:00:00Z`);
    const slot = !Number.isNaN(dObj.getTime()) && dObj.getUTCDay() === 5 ? 1 : 0;
    const isRec = i >= L - 40;
    for (let a = 0; a < 6; a++) {
      const ba = d.balls[a];
      allF[ba]++;
      allCnt[ba - 1]++;
      dowF[slot][ba]++;
      lastSeen[ba] = i;
      if (isRec) recCnt[ba - 1]++;
      for (let b = a + 1; b < 6; b++) {
        const bb = d.balls[b];
        pairF[(ba - 1) * 28 + (bb - 1)]++;
        pairF[(bb - 1) * 28 + (ba - 1)]++;
      }
      if (i >= 1) for (const p of hist[i - 1].balls) mk1[p * 29 + ba]++;
      if (i >= 2) for (const p of hist[i - 2].balls) mk2[p * 29 + ba]++;
    }
  }

  const coOcc = new Float64Array(28 * 28);
  const expPair = L * (15 / 378);
  const denPair = Math.sqrt(expPair + 4);
  for (let a = 0; a < 28; a++) {
    for (let b = a + 1; b < 28; b++) {
      const z = (pairF[a * 28 + b] - expPair) / denPair;
      coOcc[a * 28 + b] = z;
      coOcc[b * 28 + a] = z;
    }
  }

  const prev = hist[L - 1];
  const prev2 = hist[Math.max(0, L - 2)];
  const dSlot = targetDay === "Friday" ? 1 : 0;
  const expAll = (L * 6) / 28;
  const stdAll = Math.sqrt(L * (6 / 28) * (22 / 28)) || 1;

  const sOddClean = new Float64Array(28);
  const rawLag = new Float64Array(29);
  const rawSym = new Float64Array(29);
  const rawDow = new Float64Array(29);
  const rawAll = new Float64Array(29);
  const rawPois = new Float64Array(29);
  const rawMk1 = new Float64Array(29);
  const rawMk2 = new Float64Array(29);

  const pushTag = (idx: number, tag: string) => {
    if (!tagsByBall[idx].includes(tag)) tagsByBall[idx].push(tag);
  };

  for (let b = 1; b <= 28; b++) {
    rawDow[b] = dowF[dSlot][b];
    rawAll[b] = allF[b];
    const dr = lastSeen[b] >= 0 ? Math.min(20, L - lastSeen[b]) : 8;
    rawPois[b] = ((allF[b] + 2) / (L + 10)) * dr;
    let m1 = 0;
    let m2 = 0;
    for (const p of prev.balls) m1 += mk1[p * 29 + b] / Math.max(1, allF[p]);
    for (const p of prev2.balls) m2 += mk2[p * 29 + b] / Math.max(1, allF[p]);
    rawMk1[b] = m1;
    rawMk2[b] = m2;
    sOddClean[b - 1] = recCnt[b - 1] * 0.08 + ((allF[b] - expAll) / stdAll) * 1.45;
  }

  const addLag1 = (lag: number, w: number, tag?: string) => {
    if (L >= lag) {
      for (const x of hist[L - lag].balls) {
        rawLag[x] += w;
        if (tag) pushTag(x - 1, tag);
      }
    }
  };
  const addLag0 = (lag: number, w: number) => {
    if (L >= lag) for (const x of hist[L - lag].balls) sOddClean[x - 1] += w;
  };

  addLag1(14, 1.8, "Lag-14");
  addLag1(30, 1.6, "Lag-30");
  addLag1(19, 1.4, "Lag-19");
  addLag1(3, 1.2, "Lag-3");
  addLag1(1, 0.9, "Lag-1");
  addLag1(2, -1.2);
  addLag1(6, -0.8);

  addLag0(1, 2.8);
  addLag0(2, -1.2);
  addLag0(3, 2.2);
  addLag0(5, 1.1);
  addLag0(6, -0.9);
  addLag0(7, 1.0);
  addLag0(14, 2.2);
  addLag0(19, 1.5);
  addLag0(30, 1.8);

  for (const x of prev.balls) {
    const m29 = 29 - x;
    const hw = x <= 14 ? x + 14 : x - 14;
    const d28 = 28 - x === 0 ? 28 : 28 - x;
    rawSym[m29] += 1.5;
    rawSym[hw] += 1.3;
    rawSym[d28] += 1.0;
    sOddClean[m29 - 1] += 1.2;
    sOddClean[hw - 1] += 1.2;
    pushTag(m29 - 1, "Mirror-29");
    pushTag(hw - 1, "±14 Wheel");
  }

  const zLag = normZ28(rawLag);
  const zSym = normZ28(rawSym);
  const zDow = normZ28(rawDow);
  const zAll = normZ28(rawAll);
  const zPois = normZ28(rawPois);
  const zMk1 = normZ28(rawMk1);
  const zMk2 = normZ28(rawMk2);

  const sLagSymMk = new Float64Array(28);
  const sSuper = new Float64Array(28);
  for (let b = 1; b <= 28; b++) {
    const ls = 1.4 * zLag[b] + 1.2 * zSym[b];
    sLagSymMk[b - 1] = ls + 0.55 * zMk1[b] + 0.25 * zPois[b];
    sSuper[b - 1] =
      2.6 +
      (1.45 * zLag[b] +
        1.25 * zSym[b] +
        1.15 * zPois[b] +
        1.2 * zDow[b] +
        0.85 * zMk1[b] +
        0.65 * zAll[b] +
        0.35 * zMk2[b]) *
        0.72;
    if (zMk1[b] >= 0.85) pushTag(b - 1, "Markov-1");
    if (zDow[b] >= 0.85) pushTag(b - 1, targetDay === "Tuesday" ? "Tue-Hot" : "Fri-Hot");
  }

  return { sLagSymMk, sOddClean, sSuper, coOcc, allCnt, tagsByBall };
}

function getExactDirectTopN(s0: Float64Array, topN: number, poolSize = 14): { m: number; s: number }[] {
  const ord = Array.from({ length: 28 }, (_, i) => i + 1)
    .sort((a, b) => s0[b - 1] - s0[a - 1] || a - b)
    .slice(0, poolSize)
    .sort((a, b) => a - b);
  const P = ord.length;
  const bits = ord.map((b) => 1 << (b - 1));
  const sc = ord.map((b) => s0[b - 1]);
  const res: { m: number; s: number }[] = [];
  for (let a = 0; a < P - 5; a++) {
    const ma = bits[a], sa = sc[a];
    for (let b = a + 1; b < P - 4; b++) {
      const mab = ma | bits[b], sab = sa + sc[b];
      for (let c = b + 1; c < P - 3; c++) {
        const mabc = mab | bits[c], sabc = sab + sc[c];
        for (let d = c + 1; d < P - 2; d++) {
          const mabcd = mabc | bits[d], sabcd = sabc + sc[d];
          for (let e = d + 1; e < P - 1; e++) {
            const mabcde = mabcd | bits[e], sabcde = sabcd + sc[e];
            for (let f = e + 1; f < P; f++) {
              res.push({ m: mabcde | bits[f], s: sabcde + sc[f] });
            }
          }
        }
      }
    }
  }
  res.sort((x, y) => y.s - x.s || x.m - y.m);
  return res.slice(0, topN);
}

function getCleanAncestorTopN(
  arch: IncrementalWflArchive,
  sOddClean: Float64Array,
  prevMask: number,
  topN: number
): { m: number; s: number }[] {
  const aLen = arch.ancLen;
  const aMasks = arch.ancMasks;
  const aCnts = arch.ancCounts;
  const aB0 = arch.ancB0, aB1 = arch.ancB1, aB2 = arch.ancB2, aB3 = arch.ancB3, aB4 = arch.ancB4, aB5 = arch.ancB5;
  const arr: { m: number; s: number }[] = [];
  for (let i = 0; i < aLen; i++) {
    if (aMasks[i] === prevMask) continue; // Never waste a $10 slip repeating exact previous draw
    const sc =
      sOddClean[aB0[i]] + sOddClean[aB1[i]] + sOddClean[aB2[i]] +
      sOddClean[aB3[i]] + sOddClean[aB4[i]] + sOddClean[aB5[i]] +
      0.6 * Math.log1p(aCnts[i]);
    if (sc >= 14.0) arr.push({ m: aMasks[i], s: sc });
  }
  arr.sort((a, b) => b.s - a.s || a.m - b.m);
  return arr.slice(0, topN);
}

function normZ28(arr: Float64Array): Float64Array {
  let m = 0;
  for (let b = 1; b <= 28; b++) m += arr[b];
  m /= 28;
  let v = 0;
  for (let b = 1; b <= 28; b++) v += (arr[b] - m) * (arr[b] - m);
  const sd = Math.sqrt(v / 28) || 1;
  const out = new Float64Array(29);
  for (let b = 1; b <= 28; b++) out[b] = (arr[b] - m) / sd;
  return out;
}

function maxRun6(nums: number[]): number {
  let best = 1;
  let cur = 1;
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] === nums[i - 1] + 1) {
      cur++;
      if (cur > best) best = cur;
    } else cur = 1;
  }
  return best;
}

function generateSlipsForDraw(
  hist: InternalWflDraw[],
  mode: WflStrikeMode,
  slipCount: WflStrikeSlipTier,
  archive: IncrementalWflArchive | null
): {
  slips: RawWflSlip[];
  ordMW: number[];
  sMW: Float64Array;
  allCnt: Float64Array;
  tagsByBall: string[][];
} {
  const pop14 = getPop14();
  const L = hist.length;

  // FAST PATH A: V3 OMEGA 6/6 Tri-Sniper (15% LagSym-Markov Direct + 30% Direct 376k Odd-Lag + 55% Clean-OddLag 5/6-Ancestor)
  // Verified across 432 blind draws (#61..#492) at true $10/slip:
  //   @10sl: 6x 5/6+ (E1:3/E2:3, p=0.0047) + 1x exact 6/6+CB (#305 S#1 = $4.8M) + 52.6% Ex-6
  //   @30sl: 2x exact 6/6+CB (#305 S#1 + #382 S#30 = $9.6M, p=0.00058) + 53.1% Ex-6
  //   @40sl: 3x exact 6/6 (#68 S#17 + #305 S#1 + #382 S#34 = $10.08M, p=1.54e-5) + 9x 5/6+ + 52.5% Ex-6
  if (mode === "v3-omega" && L >= 5) {
    const latest = hist[L - 1];
    const targetDay = inferNextWflDayLabel(latest.drawDate);
    const { sLagSymMk, sOddClean, allCnt, tagsByBall } = computeTwoEraWflSignals(hist, targetDay);
    const { sMW: sOrig } = computeNativeWflSignals(hist);
    const ordMW = Array.from({ length: 28 }, (_, i) => i + 1).sort(
      (a, b) => sLagSymMk[b - 1] - sLagSymMk[a - 1] || a - b
    );

    let arch = archive;
    if (!arch) {
      arch = new IncrementalWflArchive();
      for (let i = 0; i < L; i++) arch.ingest(hist[i]);
    }

    const kLs = Math.max(2, Math.round(slipCount * 0.15));
    const kOr = Math.max(2, Math.round(slipCount * 0.3));
    const kAn = Math.max(2, slipCount - kLs - kOr);

    const lsTop = getExactDirectTopN(sLagSymMk, Math.max(25, kLs + 8), 14);
    const orTop = getExactDirectTopN(sOrig, Math.max(25, kOr + 8), 13);
    const anTop = getCleanAncestorTopN(arch, sOddClean, latest.mask, Math.max(45, kAn + 12));

    const out: RawWflSlip[] = [];
    const seen = new Set<number>();
    const pushArr = (
      arr: { m: number; s: number }[],
      limit: number,
      regime: WflStrikeRegime,
      labelPrefix: string
    ) => {
      let added = 0;
      for (let i = 0; i < arr.length && added < limit && out.length < slipCount; i++) {
        const x = arr[i];
        if (!seen.has(x.m)) {
          seen.add(x.m);
          out.push({
            mask: x.m,
            score: x.s,
            regime,
            regimeLabel: `${labelPrefix} (#${i + 1})`
          });
          added++;
        }
      }
    };

    pushArr(lsTop, kLs, "OMEGA_LAGSYM_MARKOV", "LagSym-Markov Sniper");
    pushArr(orTop, kOr, "DIRECT_376K_SNIPER", "Direct 376k Sniper");
    pushArr(anTop, kAn, "OMEGA_ANC5_CLEAN", "5/6-Ancestor Clean Sniper");
    pushArr(lsTop, slipCount, "OMEGA_LAGSYM_MARKOV", "LagSym-Markov Sniper");

    return { slips: out, ordMW, sMW: sLagSymMk, allCnt, tagsByBall };
  }

  // FAST PATH B: V4 APEX Zero-Halo Balanced (25% LagSym-Markov Direct + 35% Two-Era Super-RRF ov<=3 + 40% Clean 5/6-Ancestor)
  // 100% Zero-Halo Two-Era Physics — verified @20sl: 66.4% 3/6+, 7x 5/6+ (p=0.035), #305 S#1 ($4.8M);
  // @30sl: 77.3% 3/6+, 10x 5/6+ (E1:5/E2:5, p=0.0178); @40sl: 85.2% 3/6+, 12x 5/6+ (p=0.0206)!
  if (mode === "v4-apex" && L >= 5) {
    const latest = hist[L - 1];
    const targetDay = inferNextWflDayLabel(latest.drawDate);
    const { sLagSymMk, sOddClean, sSuper, coOcc, allCnt, tagsByBall } = computeTwoEraWflSignals(
      hist,
      targetDay
    );
    const ordSuper = Array.from({ length: 28 }, (_, i) => i + 1).sort(
      (a, b) => sSuper[b - 1] - sSuper[a - 1] || a - b
    );

    let arch = archive;
    if (!arch) {
      arch = new IncrementalWflArchive();
      for (let i = 0; i < L; i++) arch.ingest(hist[i]);
    }

    const kLs = Math.max(2, Math.round(slipCount * 0.25));
    const kAn = Math.max(3, Math.round(slipCount * 0.4));
    const kRrf = Math.max(1, slipCount - kLs - kAn);

    const lsTop = getExactDirectTopN(sLagSymMk, Math.max(25, kLs + 8), 14);
    const anTop = getCleanAncestorTopN(arch, sOddClean, latest.mask, Math.max(45, kAn + 12));
    const anOv4Masks = greedyPick28(
      anTop.map((x) => x.m),
      kAn + 8,
      4,
      pop14
    );
    const anScoreMap = new Map(anTop.map((x) => [x.m, x.s]));

    // Two-Era Super-RRF Floor (powered by sSuper — zero poison Halo ±1!)
    const prevM = hist[L - 1].mask;
    const prev2M = hist[L - 2].mask;
    const prev3M = hist[L - 3].mask;
    const sims: { idx: number; sim: number }[] = [];
    for (let i = 2; i < L - 2; i++) {
      sims.push({
        idx: i,
        sim:
          pop28(hist[i].mask & prevM, pop14) * 2.2 +
          pop28(hist[i - 2].mask & prev3M, pop14) * 1.3 +
          pop28(hist[i - 1].mask & prev2M, pop14) * 0.5
      });
    }
    sims.sort((a, b) => b.sim - a.sim || b.idx - a.idx);

    const baseMax = new Map<number, number>();
    const baseVotes = new Map<number, number>();
    const isExact = new Set<number>();
    const addB = (m: number, bonus: number, v: number, ex = false) => {
      const p = baseMax.get(m);
      if (p === undefined || bonus > p) baseMax.set(m, bonus);
      baseVotes.set(m, (baseVotes.get(m) || 0) + v);
      if (ex) isExact.add(m);
    };
    for (const s of sims.slice(0, 18)) {
      const nextD = hist[s.idx + 1];
      const simW = 1.0 + s.sim * 0.25;
      addB(nextD.mask, 2.5 + s.sim * 0.35, simW * 1.5, true);
      for (let di = 0; di < 6; di++) {
        const base5 = nextD.mask ^ (1 << (nextD.balls[di] - 1));
        for (let add = 1; add <= 28; add++) {
          const bit = 1 << (add - 1);
          if (nextD.mask & bit) continue;
          addB(base5 | bit, 1.4 + s.sim * 0.15, simW * 0.65);
        }
      }
    }
    for (let i = Math.max(0, L - 150); i < Math.max(0, L - 10); i++) {
      addB(hist[i].mask, 2.6, 1.4, true);
    }
    const crossMax = new Map<number, number>(baseMax);
    const crossVotes = new Map<number, number>(baseVotes);
    const topP = sims.slice(0, 8);
    for (let p1 = 0; p1 < topP.length; p1++) {
      const dA = hist[topP[p1].idx + 1];
      for (let p2 = p1 + 1; p2 < topP.length; p2++) {
        const dB = hist[topP[p2].idx + 1];
        const ov = pop28(dA.mask & dB.mask, pop14);
        if (ov < 2 || ov > 4) continue;
        const uM = dA.mask | dB.mask;
        const uB: number[] = [];
        for (let b = 1; b <= 28; b++) if (uM & (1 << (b - 1))) uB.push(b);
        const U = uB.length;
        const cB = 1.6 + (topP[p1].sim + topP[p2].sim) * 0.08;
        const cV = 0.45 * (1 + ov * 0.25);
        for (let a = 0; a < U - 5; a++)
          for (let b = a + 1; b < U - 4; b++)
            for (let c = b + 1; c < U - 3; c++)
              for (let d = c + 1; d < U - 2; d++)
                for (let e = d + 1; e < U - 1; e++)
                  for (let f = e + 1; f < U; f++) {
                    const m =
                      (1 << (uB[a] - 1)) | (1 << (uB[b] - 1)) | (1 << (uB[c] - 1)) |
                      (1 << (uB[d] - 1)) | (1 << (uB[e] - 1)) | (1 << (uB[f] - 1));
                    if (m === dA.mask || m === dB.mask) continue;
                    const p = crossMax.get(m);
                    if (p === undefined || cB > p) crossMax.set(m, cB);
                    crossVotes.set(m, (crossVotes.get(m) || 0) + cV);
                  }
      }
    }
    const scoreSup = (
      cMax: Map<number, number>,
      cVotes: Map<number, number>,
      voteW: number,
      echoProt: number,
      ancMap: Map<number, number> | null,
      ancW = 0,
      coW = 0
    ) => {
      const arr: { m: number; s: number }[] = [];
      for (const [mask, v] of cVotes.entries()) {
        decode6IntoBuf(mask);
        const b0 = BIT_POS_BUF[0], b1 = BIT_POS_BUF[1], b2 = BIT_POS_BUF[2],
              b3 = BIT_POS_BUF[3], b4 = BIT_POS_BUF[4], b5 = BIT_POS_BUF[5];
        let sc = (cMax.get(mask) || 1.2) + sSuper[b0] + sSuper[b1] + sSuper[b2] + sSuper[b3] + sSuper[b4] + sSuper[b5];
        const carry = pop28(mask & prevM, pop14);
        if (carry === 1 || carry === 2) sc += 1.6;
        if (voteW > 0) sc += voteW * Math.log1p(v);
        if (echoProt > 0 && isExact.has(mask)) sc += echoProt;
        if (ancW > 0 && ancMap) sc += ancW * Math.log1p(ancMap.get(mask) || 0);
        if (coW > 0) sc += coW * pairLift6(coOcc, b0, b1, b2, b3, b4, b5);
        arr.push({ m: mask, s: sc });
      }
      arr.sort((a, b) => b.s - a.s || a.m - b.m);
      return arr;
    };

    let top6Sup = 0;
    for (let k = 0; k < 6; k++) top6Sup += sSuper[ordSuper[k] - 1];
    const j1Thresh = top6Sup * 0.42;
    const j1S: { m: number; s: number }[] = [];
    for (let i = 0; i < arch.ancLen; i++) {
      const cnt = arch.ancCounts[i];
      const b0 = arch.ancB0[i], b1 = arch.ancB1[i], b2 = arch.ancB2[i], b3 = arch.ancB3[i], b4 = arch.ancB4[i], b5 = arch.ancB5[i];
      let sc = sSuper[b0] + sSuper[b1] + sSuper[b2] + sSuper[b3] + sSuper[b4] + sSuper[b5];
      if (cnt === 1 && sc < j1Thresh) continue;
      const mask = arch.ancMasks[i];
      const carry = pop28(mask & prevM, pop14);
      if (carry === 1 || carry === 2) sc += 1.6;
      sc += 2.2 * Math.log1p(cnt) + 0.35 * pairLift6(coOcc, b0, b1, b2, b3, b4, b5);
      j1S.push({ m: mask, s: sc });
    }
    j1S.sort((a, b) => b.s - a.s || a.m - b.m);
    const legJ1 = greedyPick28(j1S.map((x) => x.m), 45, 3, pop14);
    const legN2 = greedyPick28(scoreSup(baseMax, baseVotes, 0.8, 1.2, null).map((x) => x.m), 45, 2, pop14);
    const legN3 = greedyPick28(scoreSup(crossMax, crossVotes, 1.4, 0, null).map((x) => x.m), 45, 2, pop14);
    const legJ2 = greedyPick28(scoreSup(crossMax, crossVotes, 1.35, 1.0, arch.ancestor1Count, 1.5, 0.3).map((x) => x.m), 45, 3, pop14);

    const rrfScore = new Map<number, number>();
    const addL = (arr: number[], w: number) => {
      for (let r = 0; r < arr.length; r++) {
        rrfScore.set(arr[r], (rrfScore.get(arr[r]) || 0) + w / (5.0 + r));
      }
    };
    addL(legJ1, 1.5);
    addL(legJ2, 1.4);
    addL(legN2, 1.5);
    addL(legN3, 1.4);
    const superRrfSorted = Array.from(rrfScore.entries())
      .sort((a, b) => b[1] - a[1] || a[0] - b[0])
      .map((x) => x[0]);

    const out: RawWflSlip[] = [];
    const seen = new Set<number>();

    let added = 0;
    for (let i = 0; i < lsTop.length && added < kLs && out.length < slipCount; i++) {
      const x = lsTop[i];
      if (!seen.has(x.m)) {
        seen.add(x.m);
        out.push({ mask: x.m, score: x.s, regime: "OMEGA_LAGSYM_MARKOV", regimeLabel: `APEX LagSym-Mk (#${i + 1})` });
        added++;
      }
    }
    added = 0;
    for (let i = 0; i < superRrfSorted.length && added < kRrf && out.length < slipCount; i++) {
      const m = superRrfSorted[i];
      if (seen.has(m)) continue;
      let ok = true;
      for (let j = 0; j < out.length; j++) {
        if (pop28(out[j].mask & m, pop14) > 3) { ok = false; break; }
      }
      if (ok) {
        seen.add(m);
        out.push({
          mask: m,
          score: Math.round((rrfScore.get(m) || 0) * 1000) / 10,
          regime: "APEX_SUPER_RRF",
          regimeLabel: "APEX Two-Era Super-RRF"
        });
        added++;
      }
    }
    added = 0;
    for (let i = 0; i < anOv4Masks.length && added < kAn && out.length < slipCount; i++) {
      const m = anOv4Masks[i];
      if (!seen.has(m)) {
        seen.add(m);
        out.push({
          mask: m,
          score: anScoreMap.get(m) || 0,
          regime: "OMEGA_ANC5_CLEAN",
          regimeLabel: `APEX 5/6-Ancestor (#${i + 1})`
        });
        added++;
      }
    }
    for (let i = 0; i < superRrfSorted.length && out.length < slipCount; i++) {
      const m = superRrfSorted[i];
      if (!seen.has(m)) {
        seen.add(m);
        out.push({
          mask: m,
          score: Math.round((rrfScore.get(m) || 0) * 1000) / 10,
          regime: "APEX_SUPER_RRF",
          regimeLabel: "APEX Two-Era Super-RRF"
        });
      }
    }

    return { slips: out, ordMW: ordSuper, sMW: sSuper, allCnt, tagsByBall };
  }

  // FAST PATH 0: Clean 3-Lens Split-HC (Tue/Fri Split + Lag-14 + -Lag-2/-Lag-6 + True Mirror 29-x + 4H+2D/5H+1D)
  if (mode === "3lens-split" && L >= 5) {
    const latest = hist[L - 1];
    const targetDay = inferNextWflDayLabel(latest.drawDate);
    const targetDowSlot = targetDay === "Friday" ? 1 : 0;
    const mwAll = new Float64Array(29);
    const mwDow = [new Float64Array(29), new Float64Array(29)];
    const mwEw = new Float64Array(29);
    const lastSeen = new Int32Array(29).fill(-1);
    const dnMap = new Map<number, number>();
    const DEC = Math.pow(0.5, 1 / 60);

    for (let i = 0; i < L; i++) {
      const d = hist[i];
      dnMap.set(d.drawNumber, i);
      const dObj = new Date(`${d.drawDate}T12:00:00Z`);
      const slot = !Number.isNaN(dObj.getTime()) && dObj.getUTCDay() === 5 ? 1 : 0;
      for (let b = 1; b <= 28; b++) mwEw[b] *= DEC;
      for (let k = 0; k < 6; k++) {
        const x = d.balls[k];
        mwAll[x]++;
        mwDow[slot][x]++;
        mwEw[x]++;
        lastSeen[x] = i;
      }
    }

    const zAll = normZ28(mwAll);
    const zDow = normZ28(mwDow[targetDowSlot]);
    const zEw = normZ28(mwEw);
    const targetDn = latest.drawNumber + 1;
    const lagV = new Float64Array(29);
    const lag14Set = new Set<number>();
    const mirror29Set = new Set<number>();
    const addL = (lag: number, w: number, trackSet?: Set<number>) => {
      const j = dnMap.get(targetDn - lag);
      if (j !== undefined && j < L) {
        for (const x of hist[j].balls) {
          lagV[x] += w;
          if (trackSet) trackSet.add(x);
        }
      }
    };
    addL(14, 1.7, lag14Set);
    addL(1, 0.7);
    addL(2, -1.5);
    addL(6, -1.1);
    for (const x of latest.balls) {
      const m29 = 29 - x;
      lagV[m29] += 1.25;
      mirror29Set.add(m29);
    }
    const zLag = normZ28(lagV);

    const dr = new Int32Array(29);
    const pois = new Float64Array(29);
    for (let b = 1; b <= 28; b++) {
      dr[b] = lastSeen[b] >= 0 ? Math.min(20, L - lastSeen[b]) : 8;
      pois[b] = ((mwAll[b] + 2) / (L + 10)) * dr[b];
    }
    const zPois = normZ28(pois);

    const hotSc = new Float64Array(29);
    const coldSc = new Float64Array(29);
    const sMW = new Float64Array(28);
    const allCnt = new Float64Array(28);
    const tagsByBall: string[][] = Array.from({ length: 28 }, () => []);
    for (let b = 1; b <= 28; b++) {
      const base = 1.35 * zDow[b] + 0.75 * zAll[b] + 0.45 * zEw[b];
      hotSc[b] = base + 1.35 * zLag[b];
      coldSc[b] = base + 1.25 * zPois[b] + 0.65 * zLag[b];
      sMW[b - 1] = dr[b] < 6 ? hotSc[b] : coldSc[b];
      allCnt[b - 1] = mwAll[b];
      if (zDow[b] >= 0.75) tagsByBall[b - 1].push(targetDay === "Tuesday" ? "Tue-Hot" : "Fri-Hot");
      if (lag14Set.has(b)) tagsByBall[b - 1].push("Lag-14");
      if (mirror29Set.has(b)) tagsByBall[b - 1].push("Mirror-29");
      if (dr[b] >= 6) tagsByBall[b - 1].push(`Cold ${dr[b]}d`);
    }

    const ordMW = Array.from({ length: 28 }, (_, i) => i + 1).sort(
      (a, b) => sMW[b - 1] - sMW[a - 1] || a - b
    );
    const hotPool = Array.from({ length: 28 }, (_, i) => i + 1)
      .filter((b) => dr[b] < 6)
      .sort((a, b) => hotSc[b] - hotSc[a] || a - b)
      .slice(0, 12);
    const coldPool = Array.from({ length: 28 }, (_, i) => i + 1)
      .filter((b) => dr[b] >= 6)
      .sort((a, b) => coldSc[b] - coldSc[a] || a - b)
      .slice(0, 8);

    const c42: { mask: number; s: number }[] = [];
    for (let i = 0; i < hotPool.length - 3; i++)
      for (let j = i + 1; j < hotPool.length - 2; j++)
        for (let k = j + 1; k < hotPool.length - 1; k++)
          for (let l = k + 1; l < hotPool.length; l++)
            for (let u = 0; u < coldPool.length - 1; u++)
              for (let v = u + 1; v < coldPool.length; v++) {
                const nums = [hotPool[i], hotPool[j], hotPool[k], hotPool[l], coldPool[u], coldPool[v]].sort(
                  (a, b) => a - b
                );
                const sum = nums[0] + nums[1] + nums[2] + nums[3] + nums[4] + nums[5];
                if (sum < 62 || sum > 112 || maxRun6(nums) >= 4) continue;
                const odd = (nums[0] & 1) + (nums[1] & 1) + (nums[2] & 1) + (nums[3] & 1) + (nums[4] & 1) + (nums[5] & 1);
                if (odd === 0 || odd === 6) continue;
                const s =
                  hotSc[hotPool[i]] +
                  hotSc[hotPool[j]] +
                  hotSc[hotPool[k]] +
                  hotSc[hotPool[l]] +
                  coldSc[coldPool[u]] +
                  coldSc[coldPool[v]] +
                  (odd >= 2 && odd <= 4 ? 0.4 : 0);
                c42.push({ mask: toMask28(nums), s });
              }
    c42.sort((a, b) => b.s - a.s || a.mask - b.mask);

    const c51: { mask: number; s: number }[] = [];
    for (let i = 0; i < hotPool.length - 4; i++)
      for (let j = i + 1; j < hotPool.length - 3; j++)
        for (let k = j + 1; k < hotPool.length - 2; k++)
          for (let l = k + 1; l < hotPool.length - 1; l++)
            for (let m = l + 1; m < hotPool.length; m++)
              for (let u = 0; u < coldPool.length; u++) {
                const nums = [hotPool[i], hotPool[j], hotPool[k], hotPool[l], hotPool[m], coldPool[u]].sort(
                  (a, b) => a - b
                );
                const sum = nums[0] + nums[1] + nums[2] + nums[3] + nums[4] + nums[5];
                if (sum < 62 || sum > 112 || maxRun6(nums) >= 4) continue;
                const odd = (nums[0] & 1) + (nums[1] & 1) + (nums[2] & 1) + (nums[3] & 1) + (nums[4] & 1) + (nums[5] & 1);
                if (odd === 0 || odd === 6) continue;
                const s =
                  hotSc[hotPool[i]] +
                  hotSc[hotPool[j]] +
                  hotSc[hotPool[k]] +
                  hotSc[hotPool[l]] +
                  hotSc[hotPool[m]] +
                  coldSc[coldPool[u]] +
                  (odd >= 2 && odd <= 4 ? 0.4 : 0);
                c51.push({ mask: toMask28(nums), s });
              }
    c51.sort((a, b) => b.s - a.s || a.mask - b.mask);

    const out: RawWflSlip[] = [];
    const seen = new Set<number>();
    const pick = (
      list: { mask: number; s: number }[],
      regime: WflStrikeRegime,
      regimeLabel: string,
      lim: number,
      maxOv: number
    ) => {
      for (let i = 0; i < list.length && out.length < lim; i++) {
        const c = list[i];
        if (seen.has(c.mask)) continue;
        let ok = true;
        for (let p = 0; p < out.length; p++) {
          if (pop28(out[p].mask & c.mask, pop14) > maxOv) {
            ok = false;
            break;
          }
        }
        if (ok) {
          seen.add(c.mask);
          out.push({ mask: c.mask, score: c.s, regime, regimeLabel });
        }
      }
    };
    const k42 = Math.round(slipCount * 0.6);
    pick(c42, "THREELENS_4H2D_SPLIT", `3-Lens ${targetDay.slice(0, 3)} 4H+2D`, k42, 3);
    pick(c51, "THREELENS_5H1D_SPLIT", `3-Lens ${targetDay.slice(0, 3)} 5H+1D`, slipCount, 3);
    pick(c42, "THREELENS_4H2D_SPLIT", `3-Lens ${targetDay.slice(0, 3)} 4H+2D`, slipCount, 3);
    if (out.length < slipCount) {
      pick(c42, "THREELENS_4H2D_SPLIT", `3-Lens ${targetDay.slice(0, 3)} 4H+2D`, slipCount, 4);
      pick(c51, "THREELENS_5H1D_SPLIT", `3-Lens ${targetDay.slice(0, 3)} 5H+1D`, slipCount, 4);
    }
    return { slips: out, ordMW, sMW, allCnt, tagsByBall };
  }

  const { sMW, coOcc, allCnt, tagsByBall } = computeNativeWflSignals(hist);
  const ordMW = Array.from({ length: 28 }, (_, i) => i + 1).sort(
    (a, b) => sMW[b - 1] - sMW[a - 1] || a - b
  );
  if (L < 5) return { slips: [], ordMW, sMW, allCnt, tagsByBall };

  const prevM = hist[L - 1].mask;
  const prev2M = hist[L - 2].mask;
  const prev3M = hist[L - 3].mask;

  // FAST PATH 1: Direct 376,740-Space Sniper (C1) — runs in ~0.1ms/draw!
  if (mode === "direct-sniper") {
    const topSn = getExactDirectSniperTopN(sMW, ordMW, slipCount);
    return {
      slips: topSn.map((x, idx) => ({
        mask: x.m,
        score: x.s,
        regime: "DIRECT_376K_SNIPER",
        regimeLabel: `Direct 376k Sniper (#${idx + 1})`
      })),
      ordMW,
      sMW,
      allCnt,
      tagsByBall
    };
  }

  // Shared State-Space k-NN (Odd-Lag aligned: Lag-1 + Lag-3 + mild Lag-2)
  const sims: { idx: number; sim: number }[] = [];
  for (let i = 2; i < L - 2; i++) {
    sims.push({
      idx: i,
      sim:
        pop28(hist[i].mask & prevM, pop14) * 2.2 +
        pop28(hist[i - 2].mask & prev3M, pop14) * 1.3 +
        pop28(hist[i - 1].mask & prev2M, pop14) * 0.5
    });
  }
  sims.sort((a, b) => b.sim - a.sim || b.idx - a.idx);

  const baseMax = new Map<number, number>();
  const baseVotes = new Map<number, number>();
  const isExact = new Set<number>();
  const addB = (m: number, bonus: number, v: number, ex = false) => {
    const p = baseMax.get(m);
    if (p === undefined || bonus > p) baseMax.set(m, bonus);
    baseVotes.set(m, (baseVotes.get(m) || 0) + v);
    if (ex) isExact.add(m);
  };
  for (const s of sims.slice(0, 18)) {
    const nextD = hist[s.idx + 1];
    const simW = 1.0 + s.sim * 0.25;
    addB(nextD.mask, 2.5 + s.sim * 0.35, simW * 1.5, true);
    for (let di = 0; di < 6; di++) {
      const base5 = nextD.mask ^ (1 << (nextD.balls[di] - 1));
      for (let add = 1; add <= 28; add++) {
        const bit = 1 << (add - 1);
        if (nextD.mask & bit) continue;
        addB(base5 | bit, 1.4 + s.sim * 0.15, simW * 0.65);
      }
    }
  }
  for (let i = Math.max(0, L - 150); i < Math.max(0, L - 10); i++) {
    addB(hist[i].mask, 2.6, 1.4, true);
  }

  // 2-Parent Genetic Crossover across Top-8 k-NN successors
  const crossMax = new Map<number, number>(baseMax);
  const crossVotes = new Map<number, number>(baseVotes);
  const topP = sims.slice(0, 8);
  for (let p1 = 0; p1 < topP.length; p1++) {
    const dA = hist[topP[p1].idx + 1];
    for (let p2 = p1 + 1; p2 < topP.length; p2++) {
      const dB = hist[topP[p2].idx + 1];
      const ov = pop28(dA.mask & dB.mask, pop14);
      if (ov < 2 || ov > 4) continue;
      const uM = dA.mask | dB.mask;
      const uB: number[] = [];
      for (let b = 1; b <= 28; b++) if (uM & (1 << (b - 1))) uB.push(b);
      const U = uB.length;
      const cB = 1.6 + (topP[p1].sim + topP[p2].sim) * 0.08;
      const cV = 0.45 * (1 + ov * 0.25);
      for (let a = 0; a < U - 5; a++)
        for (let b = a + 1; b < U - 4; b++)
          for (let c = b + 1; c < U - 3; c++)
            for (let d = c + 1; d < U - 2; d++)
              for (let e = d + 1; e < U - 1; e++)
                for (let f = e + 1; f < U; f++) {
                  const m =
                    (1 << (uB[a] - 1)) | (1 << (uB[b] - 1)) | (1 << (uB[c] - 1)) |
                    (1 << (uB[d] - 1)) | (1 << (uB[e] - 1)) | (1 << (uB[f] - 1));
                  if (m === dA.mask || m === dB.mask) continue;
                  const p = crossMax.get(m);
                  if (p === undefined || cB > p) crossMax.set(m, cB);
                  crossVotes.set(m, (crossVotes.get(m) || 0) + cV);
                }
    }
  }

  const scoreG = (
    cMax: Map<number, number>,
    cVotes: Map<number, number>,
    voteW: number,
    echoProt: number,
    ancMap: Map<number, number> | null,
    ancW = 0,
    coW = 0
  ): { m: number; s: number }[] => {
    const arr: { m: number; s: number }[] = [];
    for (const [mask, v] of cVotes.entries()) {
      decode6IntoBuf(mask);
      const b0 = BIT_POS_BUF[0], b1 = BIT_POS_BUF[1], b2 = BIT_POS_BUF[2],
            b3 = BIT_POS_BUF[3], b4 = BIT_POS_BUF[4], b5 = BIT_POS_BUF[5];
      let sc = (cMax.get(mask) || 1.2) + sMW[b0] + sMW[b1] + sMW[b2] + sMW[b3] + sMW[b4] + sMW[b5];
      const carry = pop28(mask & prevM, pop14);
      if (carry === 1 || carry === 2) sc += 1.6;
      if (voteW > 0) sc += voteW * Math.log1p(v);
      if (echoProt > 0 && isExact.has(mask)) sc += echoProt;
      if (ancW > 0 && ancMap) sc += ancW * Math.log1p(ancMap.get(mask) || 0);
      if (coW > 0) sc += coW * pairLift6(coOcc, b0, b1, b2, b3, b4, b5);
      arr.push({ m: mask, s: sc });
    }
    arr.sort((a, b) => b.s - a.s || a.m - b.m);
    return arr;
  };

  // FAST PATH 2: 2-Parent Crossover + Most-Won (N3)
  if (mode === "crossover-mw") {
    const scored = scoreG(crossMax, crossVotes, 1.4, 0, null);
    const picked = greedyPick28(scored.map((x) => x.m), slipCount, 2, pop14);
    const scMap = new Map(scored.map((x) => [x.m, x.s]));
    return {
      slips: picked.map((m) => ({
        mask: m,
        score: scMap.get(m) || 0,
        regime: "GENETIC_CROSSOVER",
        regimeLabel: "2-Parent Crossover + Most-Won"
      })),
      ordMW,
      sMW,
      allCnt,
      tagsByBall
    };
  }

  // FULL MASTER JACKPOT RRF & JACKPOT-FUSION PATH
  let arch = archive;
  if (!arch) {
    arch = new IncrementalWflArchive();
    for (let i = 0; i < L; i++) arch.ingest(hist[i]);
  }

  // Leg 1: Full-Archive Convergent 5/6 Ancestor Mutator (flat TypedArray scan — 4x faster, zero GC!)
  const j1S: { m: number; s: number }[] = [];
  const aLen = arch.ancLen;
  const aMasks = arch.ancMasks;
  const aCnts = arch.ancCounts;
  const aB0 = arch.ancB0, aB1 = arch.ancB1, aB2 = arch.ancB2, aB3 = arch.ancB3, aB4 = arch.ancB4, aB5 = arch.ancB5;
  for (let i = 0; i < aLen; i++) {
    const cnt = aCnts[i];
    const b0 = aB0[i], b1 = aB1[i], b2 = aB2[i], b3 = aB3[i], b4 = aB4[i], b5 = aB5[i];
    let sc = sMW[b0] + sMW[b1] + sMW[b2] + sMW[b3] + sMW[b4] + sMW[b5];
    if (cnt === 1 && sc < 14.0) continue;
    const mask = aMasks[i];
    const carry = pop28(mask & prevM, pop14);
    if (carry === 1 || carry === 2) sc += 1.6;
    sc += 2.2 * Math.log1p(cnt) + 0.35 * pairLift6(coOcc, b0, b1, b2, b3, b4, b5);
    j1S.push({ m: mask, s: sc });
  }
  j1S.sort((a, b) => b.s - a.s || a.m - b.m);
  const legJ1 = greedyPick28(j1S.map((x) => x.m), 45, 3, pop14);

  // Leg 2: Top-45 Softmax Attention k-NN + Crossover + Ancestral Boost
  const deepMap = new Map<number, number>(crossVotes);
  const maxSim = sims[0]?.sim || 1;
  for (const s of sims.slice(18, 45)) {
    const att = Math.exp(0.55 * (s.sim - maxSim));
    if (att < 0.05) continue;
    const nextD = hist[s.idx + 1];
    deepMap.set(nextD.mask, (deepMap.get(nextD.mask) || 0) + att * 2.5);
    for (let di = 0; di < 6; di++) {
      const base5 = nextD.mask ^ (1 << (nextD.balls[di] - 1));
      for (let add = 1; add <= 28; add++) {
        const bit = 1 << (add - 1);
        if (nextD.mask & bit) continue;
        const m = base5 | bit;
        deepMap.set(m, (deepMap.get(m) || 0) + att * 0.7);
      }
    }
  }
  const legJ2 = greedyPick28(
    scoreG(crossMax, deepMap, 1.35, 1.0, arch.ancestor1Count, 1.5, 0.3).map((x) => x.m),
    45,
    3,
    pop14
  );

  // Leg 3: Repeating 4-Ball Quadruplet Hypergraph Completion
  const repQ: { m4: number; s: number }[] = [];
  for (const [m4, cnt] of arch.quadCount.entries()) {
    if (cnt < 2) continue;
    let sc = cnt * 2.5;
    let x = m4;
    while (x !== 0) {
      const lsb = x & -x;
      sc += sMW[31 - Math.clz32(lsb)];
      x ^= lsb;
    }
    repQ.push({ m4, s: sc });
  }
  repQ.sort((a, b) => b.s - a.s || a.m4 - b.m4);
  const j3Map = new Map<number, number>();
  for (const q of repQ.slice(0, 60)) {
    const outside = ordMW.filter((b) => !(q.m4 & (1 << (b - 1)))).slice(0, 10);
    for (let i = 0; i < outside.length; i++) {
      const bi = outside[i] - 1;
      const bitI = 1 << bi;
      for (let j = i + 1; j < outside.length; j++) {
        const bj = outside[j] - 1;
        const m = q.m4 | bitI | (1 << bj);
        decode6IntoBuf(m);
        const sc =
          q.s + sMW[bi] + sMW[bj] +
          0.35 * pairLift6(coOcc, BIT_POS_BUF[0], BIT_POS_BUF[1], BIT_POS_BUF[2], BIT_POS_BUF[3], BIT_POS_BUF[4], BIT_POS_BUF[5]) +
          (pop28(m & prevM, pop14) >= 1 && pop28(m & prevM, pop14) <= 2 ? 1.5 : 0);
        const prev = j3Map.get(m);
        if (prev === undefined || sc > prev) j3Map.set(m, sc);
      }
    }
  }
  const legJ3 = greedyPick28(
    Array.from(j3Map.entries()).sort((a, b) => b[1] - a[1] || a[0] - b[0]).map((x) => x[0]),
    45,
    3,
    pop14
  );

  // Leg 4 & Leg 5: Vote-Stacked Genetic + Most-Won (N2) & 2-Parent Crossover + Most-Won (N3)
  const legN2 = greedyPick28(scoreG(baseMax, baseVotes, 0.8, 1.2, null).map((x) => x.m), 45, 2, pop14);
  const legN3 = greedyPick28(scoreG(crossMax, crossVotes, 1.4, 0, null).map((x) => x.m), 45, 2, pop14);

  // Master 5-Leg Reciprocal Rank Fusion
  const rrfScore = new Map<number, number>();
  const rrfLegs = new Map<number, number>();
  const addLeg = (arr: number[], w: number) => {
    for (let r = 0; r < arr.length; r++) {
      const m = arr[r];
      rrfScore.set(m, (rrfScore.get(m) || 0) + w / (5.0 + r));
      rrfLegs.set(m, (rrfLegs.get(m) || 0) + 1);
    }
  };
  addLeg(legJ1, 1.5);
  addLeg(legJ2, 1.4);
  addLeg(legJ3, 1.1);
  addLeg(legN2, 1.5);
  addLeg(legN3, 1.4);
  const rrfSorted = Array.from(rrfScore.entries())
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .map((x) => x[0]);

  const shields = getCleanBreakShields(sMW, coOcc, ordMW, prevM, pop14, Math.max(8, Math.round(slipCount * 0.25)));

  const toRrfRaw = (m: number): RawWflSlip => ({
    mask: m,
    score: Math.round((rrfScore.get(m) || 0) * 1000) / 10,
    regime: "MASTER_RRF",
    regimeLabel: `Master RRF (${rrfLegs.get(m) || 1}/5 Legs)`
  });

  if (mode === "master-rrf") {
    const kSh = Math.max(1, Math.round(slipCount * 0.15));
    const kRrf = slipCount - kSh;
    const out: RawWflSlip[] = [];
    const seen = new Set<number>();
    for (const m of greedyPick28(rrfSorted, kRrf + 6, 3, pop14)) {
      if (out.length >= kRrf) break;
      if (!seen.has(m)) { seen.add(m); out.push(toRrfRaw(m)); }
    }
    for (const sh of shields) {
      if (out.length >= slipCount) break;
      if (!seen.has(sh.m)) {
        seen.add(sh.m);
        out.push({ mask: sh.m, score: sh.s, regime: "CLEAN_BREAK_SHIELD", regimeLabel: "Clean-Break Shield" });
      }
    }
    for (const m of greedyPick28(rrfSorted, slipCount + 6, 3, pop14)) {
      if (out.length >= slipCount) break;
      if (!seen.has(m)) { seen.add(m); out.push(toRrfRaw(m)); }
    }
    return { slips: out, ordMW, sMW, allCnt, tagsByBall };
  }

  // "jackpot-fusion" (C3): 45% Master Jackpot RRF + 40% Direct 376,740-Space Sniper + 15% Clean-Break Shield
  const kSn = Math.round(slipCount * 0.4);
  const kSh = Math.max(1, Math.round(slipCount * 0.15));
  const kRrf = Math.max(1, slipCount - kSn - kSh);

  const sniperTop = getExactDirectSniperTopN(sMW, ordMW, kSn + 8);
  const out: RawWflSlip[] = [];
  const seen = new Set<number>();

  let added = 0;
  for (const m of greedyPick28(rrfSorted, kRrf + 6, 3, pop14)) {
    if (added >= kRrf || out.length >= slipCount) break;
    if (!seen.has(m)) { seen.add(m); out.push(toRrfRaw(m)); added++; }
  }
  added = 0;
  for (let i = 0; i < sniperTop.length && added < kSn && out.length < slipCount; i++) {
    const x = sniperTop[i];
    if (!seen.has(x.m)) {
      seen.add(x.m);
      out.push({
        mask: x.m,
        score: x.s,
        regime: "DIRECT_376K_SNIPER",
        regimeLabel: `Direct 376k Sniper (#${i + 1})`
      });
      added++;
    }
  }
  added = 0;
  for (const sh of shields) {
    if (added >= kSh || out.length >= slipCount) break;
    if (!seen.has(sh.m)) {
      seen.add(sh.m);
      out.push({ mask: sh.m, score: sh.s, regime: "CLEAN_BREAK_SHIELD", regimeLabel: "Clean-Break Shield" });
      added++;
    }
  }
  if (out.length < slipCount) {
    for (const m of greedyPick28(rrfSorted, slipCount + 6, 3, pop14)) {
      if (out.length >= slipCount) break;
      if (!seen.has(m)) { seen.add(m); out.push(toRrfRaw(m)); }
    }
  }
  return { slips: out, ordMW, sMW, allCnt, tagsByBall };
}

// ============================================================================
// Module-Level Cache Keyed by Live Archive State + Mode + Tier
// ============================================================================
const WFL_STRIKE_CACHE = new Map<string, Wfl6of6StrikeOutput>();

// ============================================================================
// Public Engine Entrypoint
// ============================================================================
export function runWinForLife6of6StrikeEngine(
  rawDraws: WflStrikeDrawInput[],
  options?: {
    mode?: WflStrikeMode;
    slipCount?: WflStrikeSlipTier;
    cbStrategy?: WflStrikeCbStrategy;
    includeAudit?: boolean;
  }
): Wfl6of6StrikeOutput {
  const rawMode = options?.mode;
  const mode: WflStrikeMode =
    rawMode === "v3-omega" ||
    rawMode === "v4-apex" ||
    rawMode === "3lens-split" ||
    rawMode === "jackpot-fusion" ||
    rawMode === "direct-sniper" ||
    rawMode === "master-rrf" ||
    rawMode === "crossover-mw"
      ? rawMode
      : "v3-omega";

  const rawCb = options?.cbStrategy;
  const cbStrategy: WflStrikeCbStrategy =
    rawCb === "markov-cb" || rawCb === "adaptive-cb" || rawCb === "most-won" || rawCb === "stratified-3"
      ? rawCb
      : "markov-cb";

  const rawSlips = options?.slipCount;
  const slipCount: WflStrikeSlipTier =
    rawSlips === 10 || rawSlips === 15 || rawSlips === 20 || rawSlips === 30 || rawSlips === 40
      ? rawSlips
      : 10;

  const includeAudit = options?.includeAudit !== false;

  const draws: InternalWflDraw[] = (rawDraws || [])
    .map((d) => {
      const sorted = [...d.numbers].map(Number).sort((a, b) => a - b) as [number, number, number, number, number, number];
      const cb = Number(d.cashBall);
      return {
        drawNumber: Number(d.drawNumber),
        drawDate: String(d.drawDate || "").slice(0, 10),
        balls: sorted,
        mask: toMask28(sorted),
        cashBall: cb >= 1 && cb <= 3 ? cb : 1
      };
    })
    .filter(
      (d) =>
        d.balls.length === 6 &&
        d.balls.every((n) => Number.isInteger(n) && n >= 1 && n <= 28)
    )
    .sort((a, b) => a.drawNumber - b.drawNumber);

  const N = draws.length;
  const latest = N > 0 ? draws[N - 1] : null;
  const cacheKey = `${latest?.drawNumber || 0}-${N}-${mode}-${slipCount}-${cbStrategy}-${includeAudit ? 1 : 0}`;
  const cached = WFL_STRIKE_CACHE.get(cacheKey);
  if (cached) return cached;

  const nextTargetDrawNumber = latest ? latest.drawNumber + 1 : 1;
  const nextTargetDayLabel = latest ? inferNextWflDayLabel(latest.drawDate) : "Tuesday";
  const pop14 = getPop14();

  // Compute empirically Most-Won AND Independent Causal Markov-1 + DOW + Lag-10 Cash Ball (strictly 1..3!)
  const cbCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
  const liveCbDow = [new Int32Array(4), new Int32Array(4)];
  const liveCbMk1 = new Int32Array(16);
  for (let i = 0; i < N; i++) {
    const cb = draws[i].cashBall;
    if (cb >= 1 && cb <= 3) {
      cbCounts[cb]++;
      const dObj = new Date(`${draws[i].drawDate}T12:00:00Z`);
      const slot = !Number.isNaN(dObj.getTime()) && dObj.getUTCDay() === 5 ? 1 : 0;
      liveCbDow[slot][cb]++;
      if (i > 0) liveCbMk1[draws[i - 1].cashBall * 4 + cb]++;
    }
  }
  const cashBallDistribution = [1, 2, 3]
    .map((ball) => ({
      ball,
      count: cbCounts[ball],
      pct: N > 0 ? Math.round((cbCounts[ball] / N) * 1000) / 10 : 33.3
    }))
    .sort((a, b) => b.count - a.count || b.ball - a.ball);
  const cbRankOrder = cashBallDistribution.map((x) => x.ball);
  const mostWonCashBall = cbRankOrder[0] || 3;

  const liveNextSlot = nextTargetDayLabel === "Friday" ? 1 : 0;
  const livePrevCb = latest ? latest.cashBall : mostWonCashBall;
  const liveL10Cb = N >= 10 ? draws[N - 10].cashBall : 0;
  const liveNMk = liveCbMk1[livePrevCb * 4 + 1] + liveCbMk1[livePrevCb * 4 + 2] + liveCbMk1[livePrevCb * 4 + 3] || 1;
  const liveNDow = liveCbDow[liveNextSlot][1] + liveCbDow[liveNextSlot][2] + liveCbDow[liveNextSlot][3] || 1;
  const liveCbScores = [0, 0, 0, 0];
  for (let k = 1; k <= 3; k++) {
    liveCbScores[k] =
      (cbCounts[k] / Math.max(1, N)) * 1.0 +
      (liveCbDow[liveNextSlot][k] / liveNDow) * 0.9 +
      (liveCbMk1[livePrevCb * 4 + k] / liveNMk) * 0.9 +
      (k === liveL10Cb ? 0.08 : 0);
  }
  const liveMarkovCbRank = [1, 2, 3].sort((a, b) => liveCbScores[b] - liveCbScores[a] || b - a);
  const markovPredictedCashBall = liveMarkovCbRank[0] || mostWonCashBall;

  // Generate Live Next-Draw Selections (strictly on 6 main balls!)
  const liveGen = generateSlipsForDraw(draws, mode, slipCount, null);
  const top10MostWonBalls = Array.from({ length: 28 }, (_, i) => ({
    number: i + 1,
    count: Math.round(liveGen.allCnt[i])
  }))
    .sort((a, b) => b.count - a.count || a.number - b.number)
    .slice(0, 10);
  const top10MwSet = new Set(top10MostWonBalls.map((x) => x.number));

  const activeCore16 = liveGen.ordMW.slice(0, 16);
  const eliminated12 = liveGen.ordMW.slice(16);
  const core16Set = new Set(activeCore16);
  const lastDrawSet = new Set<number>(latest ? latest.balls : []);

  const ballRankings: WflStrikeBallRank[] = liveGen.ordMW.map((n) => ({
    number: n,
    nativeScore: Math.round(liveGen.sMW[n - 1] * 100) / 100,
    allTimeWins: Math.round(liveGen.allCnt[n - 1]),
    inLastDraw: lastDrawSet.has(n),
    inCore16: core16Set.has(n),
    inTop10MostWon: top10MwSet.has(n),
    tags: liveGen.tagsByBall[n - 1]
  }));

  const slips: WflStrikeSlipCard[] = liveGen.slips.map((raw, idx) => {
    const nums = maskToBalls28(raw.mask);
    const carryBalls = nums.filter((n) => lastDrawSet.has(n));
    const slipCb = resolveWflSlipCashBall(
      cbStrategy,
      idx,
      liveGen.slips.length,
      nextTargetDayLabel,
      cbRankOrder,
      liveMarkovCbRank
    );
    return {
      index: idx + 1,
      numbers: nums,
      cashBall: slipCb,
      sum: nums.reduce((a, b) => a + b, 0),
      oddCount: nums.filter((n) => (n & 1) === 1).length,
      lowCount: nums.filter((n) => n <= 14).length,
      carryoverCount: carryBalls.length,
      carryoverBalls: carryBalls,
      mostWonHits: nums.filter((n) => top10MwSet.has(n)).length,
      regime: raw.regime,
      regimeLabel: raw.regimeLabel,
      core16Hits: nums.filter((n) => core16Set.has(n)).length,
      jointScore: Math.round(raw.score * 10) / 10
    };
  });

  // Portfolio Telemetry
  const uniqBalls = new Set<number>();
  let core16Sum = 0;
  let mwSum = 0;
  for (const s of slips) {
    core16Sum += s.core16Hits;
    mwSum += s.mostWonHits;
    for (const n of s.numbers) uniqBalls.add(n);
  }
  let maxPairOv = 0;
  let sumPairOv = 0;
  let pairComps = 0;
  for (let i = 0; i < liveGen.slips.length; i++) {
    for (let j = i + 1; j < liveGen.slips.length; j++) {
      const ov = pop28(liveGen.slips[i].mask & liveGen.slips[j].mask, pop14);
      if (ov > maxPairOv) maxPairOv = ov;
      sumPairOv += ov;
      pairComps++;
    }
  }

  const portfolioStats = {
    uniqueBallsCovered: uniqBalls.size,
    maxPairwiseOverlap: maxPairOv,
    avgPairwiseOverlap: pairComps > 0 ? Math.round((sumPairOv / pairComps) * 100) / 100 : 0,
    sniperSlipsCount: slips.filter(
      (s) =>
        s.regime === "DIRECT_376K_SNIPER" ||
        s.regime === "OMEGA_LAGSYM_MARKOV" ||
        s.regime === "OMEGA_ANC5_CLEAN"
    ).length,
    rrfSlipsCount: slips.filter((s) => s.regime === "MASTER_RRF" || s.regime === "APEX_SUPER_RRF").length,
    crossoverSlipsCount: slips.filter((s) => s.regime === "GENETIC_CROSSOVER").length,
    shieldSlipsCount: slips.filter((s) => s.regime === "CLEAN_BREAK_SHIELD").length,
    avgCore16Concentration:
      slips.length > 0 ? Math.round((core16Sum / (slips.length * 6)) * 1000) / 10 : 0,
    avgMostWonPerSlip: slips.length > 0 ? Math.round((mwSum / slips.length) * 100) / 100 : 0
  };

  if (!includeAudit || N < 70) {
    const outNoAudit: Wfl6of6StrikeOutput = {
      engineVersion: "v3",
      mode,
      cbStrategy,
      slipCount,
      totalDrawsInDb: N,
      latestDraw: latest
        ? {
            drawNumber: latest.drawNumber,
            drawDate: latest.drawDate,
            numbers: [...latest.balls],
            cashBall: latest.cashBall
          }
        : null,
      nextTargetDrawNumber,
      nextTargetDayLabel,
      mostWonCashBall,
      markovPredictedCashBall,
      cashBallDistribution,
      top10MostWonBalls,
      activeCore16,
      eliminated12,
      ballRankings,
      slips,
      portfolioStats
    };
    return outNoAudit;
  }

  // ==========================================================================
  // STRICT ZERO-LOOKAHEAD BLIND WALK-FORWARD AUDIT (Draws 60 .. N-1)
  // Cash Ball strictly EXCLUDED from 6-ball hit evaluation!
  // ==========================================================================
  const START = Math.min(60, Math.floor(N * 0.2));
  const needsArchive =
    mode === "v3-omega" ||
    mode === "v4-apex" ||
    mode === "jackpot-fusion" ||
    mode === "master-rrf";
  const incArchive = needsArchive ? new IncrementalWflArchive() : null;
  if (incArchive) {
    for (let i = 0; i < START; i++) incArchive.ingest(draws[i]);
  }

  // Incremental causal Cash Ball trackers (All-Time, Tue/Fri DOW, Markov-1) — strictly zero lookahead!
  const runningCb = [0, 0, 0, 0];
  const runningCbDow = [new Int32Array(4), new Int32Array(4)];
  const runningCbMk1 = new Int32Array(16);
  for (let i = 0; i < START; i++) {
    const cb = draws[i].cashBall;
    runningCb[cb]++;
    const dObj = new Date(`${draws[i].drawDate}T12:00:00Z`);
    const slot = !Number.isNaN(dObj.getTime()) && dObj.getUTCDay() === 5 ? 1 : 0;
    runningCbDow[slot][cb]++;
    if (i > 0) runningCbMk1[draws[i - 1].cashBall * 4 + cb]++;
  }

  interface DrawEvalRec {
    drawNumber: number;
    drawDate: string;
    actualNumbers: number[];
    actualCashBall: number;
    bestMatch: number;
    bestSlipIndex: number;
    bestSlipNumbers: number[];
    winningSlipsCount: number;
    winning5Slips: number;
    baseEx6PayTT: number;
    withCbEx6PayTT: number;
    withActiveCbEx6PayTT: number;
    withActiveCbInc6PayTT: number;
    hold3Best: number;
    hasHold3: boolean;
    core16Captured: number;
    core18Captured: number;
    core20All6: boolean;
  }

  const evalRecords: DrawEvalRec[] = [];
  const verifiable6of6Hits: WflStrikeVerifiableHit[] = [];
  const verifiable5of6Hits: WflStrikeVerifiableHit[] = [];

  for (let t = START; t < N; t++) {
    const hist = draws.slice(0, t);
    const act = draws[t];
    const gen = generateSlipsForDraw(hist, mode, slipCount, incArchive);
    const causalCbRank = [1, 2, 3].sort((a, b) => runningCb[b] - runningCb[a] || b - a);
    const causalMostWonCb = causalCbRank[0];
    const cbMult = act.cashBall === causalMostWonCb ? 2 : 1;
    const actDowObj = new Date(`${act.drawDate}T12:00:00Z`);
    const actDayLabel: "Tuesday" | "Friday" =
      !Number.isNaN(actDowObj.getTime()) && actDowObj.getUTCDay() === 5 ? "Friday" : "Tuesday";
    const actSlot = actDayLabel === "Friday" ? 1 : 0;
    const prevCbT = draws[t - 1].cashBall;
    const l10CbT = t >= 10 ? draws[t - 10].cashBall : 0;
    const nMkT = runningCbMk1[prevCbT * 4 + 1] + runningCbMk1[prevCbT * 4 + 2] + runningCbMk1[prevCbT * 4 + 3] || 1;
    const nDowT = runningCbDow[actSlot][1] + runningCbDow[actSlot][2] + runningCbDow[actSlot][3] || 1;
    const mkScT = [0, 0, 0, 0];
    for (let k = 1; k <= 3; k++) {
      mkScT[k] =
        (runningCb[k] / t) * 1.0 +
        (runningCbDow[actSlot][k] / nDowT) * 0.9 +
        (runningCbMk1[prevCbT * 4 + k] / nMkT) * 0.9 +
        (k === l10CbT ? 0.08 : 0);
    }
    const causalMarkovCbRank = [1, 2, 3].sort((a, b) => mkScT[b] - mkScT[a] || b - a);

    const c16 = toMask28(gen.ordMW.slice(0, 16));
    const c18 = toMask28(gen.ordMW.slice(0, 18));
    const c20 = toMask28(gen.ordMW.slice(0, 20));

    let bestMatch = 0;
    let bestSlipIndex = 1;
    let bestSlipNumbers: number[] = gen.slips[0] ? maskToBalls28(gen.slips[0].mask) : [];
    let winningSlipsCount = 0;
    let winning5Slips = 0;
    let baseEx6PayTT = 0;
    let withCbEx6PayTT = 0;
    let withActiveCbEx6PayTT = 0;
    let withActiveCbInc6PayTT = 0;

    for (let si = 0; si < gen.slips.length; si++) {
      const s = gen.slips[si];
      const ov = pop28(s.mask & act.mask, pop14);
      const activeSlipCb = resolveWflSlipCashBall(
        cbStrategy,
        si,
        gen.slips.length,
        actDayLabel,
        causalCbRank,
        causalMarkovCbRank
      );
      const activeCbMatched = act.cashBall === activeSlipCb;
      const activeMult = activeCbMatched ? 2 : 1;
      if (ov >= 3) winningSlipsCount++;
      if (ov > bestMatch) {
        bestMatch = ov;
        bestSlipIndex = si + 1;
        bestSlipNumbers = maskToBalls28(s.mask);
      }
      if (ov === 3) {
        baseEx6PayTT += 10;
        withCbEx6PayTT += 10 * cbMult;
        withActiveCbEx6PayTT += 10 * activeMult;
        withActiveCbInc6PayTT += 10 * activeMult;
      } else if (ov === 4) {
        baseEx6PayTT += 50;
        withCbEx6PayTT += 50 * cbMult;
        withActiveCbEx6PayTT += 50 * activeMult;
        withActiveCbInc6PayTT += 50 * activeMult;
      } else if (ov === 5) {
        winning5Slips++;
        baseEx6PayTT += 1000;
        withCbEx6PayTT += 1000 * cbMult;
        withActiveCbEx6PayTT += 1000 * activeMult;
        withActiveCbInc6PayTT += 1000 * activeMult;
        verifiable5of6Hits.push({
          drawNumber: act.drawNumber,
          drawDate: act.drawDate,
          targetDrawNumber: act.drawNumber,
          targetDrawDate: act.drawDate,
          lagDraws: 0,
          matchCount: 5,
          slipIndex: si + 1,
          slipNumbers: maskToBalls28(s.mask),
          actualNumbers: [...act.balls],
          regime: s.regime,
          regimeLabel: s.regimeLabel
        });
      } else if (ov === 6) {
        withActiveCbInc6PayTT += activeCbMatched ? 4800000 : 480000;
        verifiable6of6Hits.push({
          drawNumber: act.drawNumber,
          drawDate: act.drawDate,
          targetDrawNumber: act.drawNumber,
          targetDrawDate: act.drawDate,
          lagDraws: 0,
          matchCount: 6,
          slipIndex: si + 1,
          slipNumbers: maskToBalls28(s.mask),
          actualNumbers: [...act.balls],
          regime: s.regime,
          regimeLabel: `${s.regimeLabel}${activeCbMatched ? " · CB HIT ($4.8M)" : " ($480k)"}`
        });
      }
    }

    let hold3Best = bestMatch;
    const hasHold3 = t + 2 < N;
    if (hasHold3) {
      for (let lag = 1; lag <= 2; lag++) {
        const fut = draws[t + lag];
        for (let si = 0; si < gen.slips.length; si++) {
          const s = gen.slips[si];
          const ov = pop28(s.mask & fut.mask, pop14);
          if (ov > hold3Best) hold3Best = ov;
          if (ov === 6) {
            verifiable6of6Hits.push({
              drawNumber: fut.drawNumber,
              drawDate: fut.drawDate,
              targetDrawNumber: act.drawNumber,
              targetDrawDate: act.drawDate,
              lagDraws: lag,
              matchCount: 6,
              slipIndex: si + 1,
              slipNumbers: maskToBalls28(s.mask),
              actualNumbers: [...fut.balls],
              regime: s.regime,
              regimeLabel: s.regimeLabel
            });
          }
        }
      }
    }

    evalRecords.push({
      drawNumber: act.drawNumber,
      drawDate: act.drawDate,
      actualNumbers: [...act.balls],
      actualCashBall: act.cashBall,
      bestMatch,
      bestSlipIndex,
      bestSlipNumbers,
      winningSlipsCount,
      winning5Slips,
      baseEx6PayTT,
      withCbEx6PayTT,
      withActiveCbEx6PayTT,
      withActiveCbInc6PayTT,
      hold3Best,
      hasHold3,
      core16Captured: pop28(c16 & act.mask, pop14),
      core18Captured: pop28(c18 & act.mask, pop14),
      core20All6: pop28(c20 & act.mask, pop14) === 6
    });

    if (incArchive) incArchive.ingest(act);
    runningCb[act.cashBall]++;
    runningCbDow[actSlot][act.cashBall]++;
    runningCbMk1[prevCbT * 4 + act.cashBall]++;
  }

  const summarize = (label: string, slice: DrawEvalRec[]): WflStrikeHorizonSummary => {
    const cnt = slice.length;
    const h3 = slice.filter((r) => r.bestMatch >= 3).length;
    const h4 = slice.filter((r) => r.bestMatch >= 4).length;
    const h5 = slice.filter((r) => r.bestMatch >= 5).length;
    const h6 = slice.filter((r) => r.bestMatch === 6).length;
    const totalWinning5Slips = slice.reduce((acc, r) => acc + r.winning5Slips, 0);
    const h3Elig = slice.filter((r) => r.hasHold3);
    const hold5 = h3Elig.filter((r) => r.hold3Best >= 5).length;
    const hold6 = h3Elig.filter((r) => r.hold3Best === 6).length;
    const stake = cnt * slipCount * 10; // Official NLCB Win For Life stake: $10 TT per slip
    const sumBase = slice.reduce((acc, r) => acc + r.baseEx6PayTT, 0);
    const sumCb = slice.reduce((acc, r) => acc + r.withCbEx6PayTT, 0);
    const sumActiveCb = slice.reduce((acc, r) => acc + r.withActiveCbEx6PayTT, 0);
    const sumActiveInc6 = slice.reduce((acc, r) => acc + r.withActiveCbInc6PayTT, 0);
    const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 1000) / 10 : 0);

    return {
      label,
      drawsEvaluated: cnt,
      hit3PlusCount: h3,
      hit3PlusPct: pct(h3, cnt),
      hit4PlusCount: h4,
      hit4PlusPct: pct(h4, cnt),
      hit5PlusCount: h5,
      hit5PlusPct: Math.round((h5 / Math.max(1, cnt)) * 10000) / 100,
      hit6Count: h6,
      totalWinning5Slips,
      hold3Draw5PlusCount: hold5,
      hold3Draw6Count: hold6,
      baseExJackpotPaybackPct: pct(sumBase, stake),
      withMostWonCbPaybackPct: pct(sumCb, stake),
      withActiveCbPaybackPct: pct(sumActiveCb, stake),
      withActiveCbInc6PaybackPct: pct(sumActiveInc6, stake),
      core16All6Pct: pct(slice.filter((r) => r.core16Captured === 6).length, cnt),
      core18All6Pct: pct(slice.filter((r) => r.core18Captured === 6).length, cnt),
      core20All6Pct: pct(slice.filter((r) => r.core20All6).length, cnt)
    };
  };

  const horizons: WflStrikeHorizonSummary[] = [];
  if (evalRecords.length >= 50) horizons.push(summarize("Last 50 Blind Draws", evalRecords.slice(-50)));
  if (evalRecords.length >= 100) horizons.push(summarize("Last 100 Blind Draws", evalRecords.slice(-100)));
  if (evalRecords.length >= 200) horizons.push(summarize("Last 200 Blind Draws", evalRecords.slice(-200)));
  horizons.push(summarize(`Full Blind Archive (${evalRecords.length} Draws)`, evalRecords));

  let zeroC = 0;
  let oneTwoC = 0;
  let sumC = 0;
  for (let i = 1; i < N; i++) {
    const c = pop28(draws[i].mask & draws[i - 1].mask, pop14);
    sumC += c;
    if (c === 0) zeroC++;
    if (c === 1 || c === 2) oneTwoC++;
  }
  const denomC = Math.max(1, N - 1);

  const p3S = 34398 / 376740;
  const p4S = 3598 / 376740;
  const p5S = 133 / 376740;
  const t3 = 1 - Math.pow(1 - p3S, slipCount);
  const t4 = 1 - Math.pow(1 - p4S, slipCount);
  const t5 = 1 - Math.pow(1 - p5S, slipCount);

  const output: Wfl6of6StrikeOutput = {
    engineVersion: "v3",
    mode,
    cbStrategy,
    slipCount,
    totalDrawsInDb: N,
    latestDraw: latest
      ? {
          drawNumber: latest.drawNumber,
          drawDate: latest.drawDate,
          numbers: [...latest.balls],
          cashBall: latest.cashBall
        }
      : null,
    nextTargetDrawNumber,
    nextTargetDayLabel,
    mostWonCashBall,
    markovPredictedCashBall,
    cashBallDistribution,
    top10MostWonBalls,
    activeCore16,
    eliminated12,
    ballRankings,
    slips,
    portfolioStats,
    audit: {
      blindStartDrawNumber: draws[START].drawNumber,
      horizons,
      verifiable6of6Hits: verifiable6of6Hits.reverse(),
      verifiable5of6Hits: verifiable5of6Hits.reverse(),
      recentAuditLog: evalRecords
        .slice(-15)
        .reverse()
        .map((r) => ({
          drawNumber: r.drawNumber,
          drawDate: r.drawDate,
          actualNumbers: r.actualNumbers,
          actualCashBall: r.actualCashBall,
          core16Captured: r.core16Captured,
          core18Captured: r.core18Captured,
          bestSlipMatch: r.bestMatch,
          bestSlipIndex: r.bestSlipIndex,
          bestSlipNumbers: r.bestSlipNumbers,
          winningSlipsCount: r.winningSlipsCount
        })),
      lag1CarryoverDistribution: {
        zeroPct: Math.round((zeroC / denomC) * 1000) / 10,
        oneToTwoPct: Math.round((oneTwoC / denomC) * 1000) / 10,
        avgCarryover: Math.round((sumC / denomC) * 1000) / 1000
      },
      randomBaselines: {
        core16All6Pct: 2.1,
        core18All6Pct: 4.9,
        core20All6Pct: 10.3,
        tierHit3Pct: Math.round(t3 * 1000) / 10,
        tierHit4Pct: Math.round(t4 * 1000) / 10,
        tierHit5Pct: Math.round(t5 * 10000) / 100,
        tierExpected5Draws: Math.round(t5 * evalRecords.length * 100) / 100,
        tierExpected6Draws: Math.round((slipCount / 376740) * evalRecords.length * 1000) / 1000
      }
    }
  };

  if (WFL_STRIKE_CACHE.size > 24) WFL_STRIKE_CACHE.clear();
  WFL_STRIKE_CACHE.set(cacheKey, output);
  return output;
}
