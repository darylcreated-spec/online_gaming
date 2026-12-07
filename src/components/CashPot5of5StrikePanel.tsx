"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Crosshair,
  Target,
  ShieldCheck,
  TrendingUp,
  Activity,
  Layers,
  Copy,
  Check,
  Printer,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Cpu,
  CheckCircle2,
  AlertTriangle
} from "lucide-react";
import BetSlipExportModal from "@/components/BetSlipExportModal";
import { triggerHaptic } from "@/lib/haptics";
import { copyTextToClipboard } from "@/lib/export_helpers";
import type {
  CashPot5of5StrikeOutput,
  StrikeOverlapMode,
  StrikeSlipTier
} from "@/lib/cashpot_5of5_strike_engine";

export default function CashPot5of5StrikePanel() {
  const [data, setData] = useState<CashPot5of5StrikeOutput | null>(null);
  const [mode, setMode] = useState<StrikeOverlapMode>("focus");
  const [slipCount, setSlipCount] = useState<StrikeSlipTier>(10);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [copied, setCopied] = useState<boolean>(false);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [showRecentLog, setShowRecentLog] = useState<boolean>(false);
  const [showAll4of5, setShowAll4of5] = useState<boolean>(false);
  const reqIdRef = useRef<number>(0);

  const fetchStrikeData = useCallback(
    async (nextMode: StrikeOverlapMode, nextSlips: StrikeSlipTier, isInitial = false) => {
      const reqId = ++reqIdRef.current;
      if (isInitial) setLoading(true);
      else setRefreshing(true);
      setError(null);

      try {
        const res = await fetch(
          `/api/cashpot/strike-5of5?mode=${nextMode}&slips=${nextSlips}&audit=true`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (reqId !== reqIdRef.current) return;
        if (!res.ok || !json.success) {
          throw new Error(json.error || "Failed to load Cash Pot 5/5 Strike Engine.");
        }
        setData(json.data as CashPot5of5StrikeOutput);
      } catch (err: any) {
        if (reqId !== reqIdRef.current) return;
        setError(err?.message || "Failed to compute Cash Pot 5/5 Strike portfolio.");
      } finally {
        if (reqId === reqIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    fetchStrikeData("focus", 10, true);
  }, [fetchStrikeData]);

  const handleModeChange = (nextMode: StrikeOverlapMode) => {
    if (nextMode === mode) return;
    triggerHaptic("selection");
    setMode(nextMode);
    fetchStrikeData(nextMode, slipCount);
  };

  const handleSlipTierChange = (nextSlips: StrikeSlipTier) => {
    if (nextSlips === slipCount) return;
    triggerHaptic("selection");
    setSlipCount(nextSlips);
    fetchStrikeData(mode, nextSlips);
  };

  const handleCopyAll = async () => {
    if (!data) return;
    triggerHaptic("selection");
    const lines = [
      `Cash Pot 5/5 Dual-Manifold Strike — Target Draw #${data.nextTargetDrawNumber}`,
      `Mode: ${data.mode === "focus" ? "5/5 Strike Focus (MaxOverlap <= 2)" : "Balanced Spread (MaxOverlap <= 1)"} | ${data.slipCount} Slips`,
      `Active 14-Ball Core: ${data.activeCore14.map((n) => String(n).padStart(2, "0")).join(" ")}`,
      `Eliminated 6 Balls: ${data.eliminated6.map((n) => String(n).padStart(2, "0")).join(" ")}`,
      "",
      ...data.slips.map(
        (s) =>
          `Slip #${String(s.index).padStart(2, "0")}: ${s.numbers
            .map((n) => String(n).padStart(2, "0"))
            .join(" - ")}  (${s.regimeLabel}, Sum ${s.sum}, Carry ${s.carryoverCount})`
      )
    ];
    await copyTextToClipboard(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-yellow-500/25 bg-[#0a0f1a] p-8 flex flex-col items-center justify-center gap-3 text-center">
        <RefreshCw className="w-6 h-6 text-yellow-400 animate-spin" />
        <div className="text-sm font-bold text-white">
          Scanning All 15,504 Cash Pot Combinations (Dual-Manifold 5/5 Strike)
        </div>
        <div className="text-xs text-slate-400 font-mono">
          Running zero-lookahead walk-forward audit across live Turso archive...
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-6 space-y-3">
        <div className="flex items-center gap-2 text-rose-300 font-bold text-sm">
          <AlertTriangle className="w-4 h-4" />
          <span>Cash Pot 5/5 Strike Engine Error</span>
        </div>
        <p className="text-xs text-rose-200/80">{error || "No data returned."}</p>
        <button
          type="button"
          onClick={() => fetchStrikeData(mode, slipCount, true)}
          className="px-3.5 py-2 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-bold text-xs cursor-pointer"
        >
          Retry Engine
        </button>
      </div>
    );
  }

  const fullHorizon =
    data.audit?.horizons[data.audit.horizons.length - 1] ?? null;
  const lastDrawSet = new Set(data.latestDraw?.numbers || []);
  const core15Ball = data.activeCore15[14];

  return (
    <div className="space-y-6">
      {/* 1. HEADER & MODE / TIER CONTROL BAR */}
      <div className="rounded-2xl border border-yellow-500/30 bg-gradient-to-br from-[#0e1422] via-[#0a0f1a] to-[#12100a] p-5 sm:p-6 shadow-xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-yellow-500/20 border border-yellow-400/40 text-yellow-300 text-[11px] font-black uppercase tracking-wider font-mono">
                <Crosshair className="w-3.5 h-3.5" />
                5/5 Direct-Space Strike
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[11px] font-bold font-mono">
                <ShieldCheck className="w-3.5 h-3.5" />
                Auto-Locked 24/7
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-slate-200 text-[11px] font-mono font-bold">
                Target Draw #{data.nextTargetDrawNumber}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
              Cash Pot 5/5 Dual-Manifold Strike Engine
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
              Pure ball-hit architecture scoring all{" "}
              <strong className="text-yellow-300 font-mono">15,504</strong> combinations directly in
              5D space without multiplier constraints. Splits your card into{" "}
              <strong className="text-amber-300">
                80% Carryover + Halo/Mirror/Half-Wheel Wave
              </strong>{" "}
              and{" "}
              <strong className="text-cyan-300">20% Clean-Break Zero-Carryover Shield</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyAll}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold transition cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied" : "Copy Slips"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic("selection");
                setShowExportModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Export</span>
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic("selection");
                fetchStrikeData(mode, slipCount);
              }}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-yellow-400" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Interactive Mode & Slip Tier Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Overlap Regime Switcher */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold">
              Overlap Regime
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleModeChange("focus")}
                className={`px-3.5 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                  mode === "focus"
                    ? "bg-yellow-500/20 border-yellow-400 text-white shadow-[0_0_16px_rgba(250,204,21,0.18)]"
                    : "bg-slate-900/70 border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/20"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-yellow-300">
                    5/5 Strike Focus
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/40 text-yellow-200">
                    ov &le; 2
                  </span>
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  Tighter core density for max 4/5 &amp; 5/5 firepower
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleModeChange("spread")}
                className={`px-3.5 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                  mode === "spread"
                    ? "bg-emerald-500/20 border-emerald-400 text-white shadow-[0_0_16px_rgba(16,185,129,0.18)]"
                    : "bg-slate-900/70 border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/20"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-emerald-300">
                    Balanced Spread
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/40 text-emerald-200">
                    ov &le; 1
                  </span>
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  Zero repeated pairs for peak 3/5+ floor + 5/5 coverage
                </div>
              </button>
            </div>
          </div>

          {/* Slip Count Selector */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold">
              Strike Card Depth (Base $4/slip · w/ Mult $5/slip)
            </div>
            <div className="flex items-center gap-2">
              {([10, 15, 20] as StrikeSlipTier[]).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => handleSlipTierChange(tier)}
                  className={`px-3.5 py-2.5 rounded-xl border font-mono text-xs font-black transition cursor-pointer ${
                    slipCount === tier
                      ? "bg-yellow-500 text-slate-950 border-yellow-300 shadow-sm"
                      : "bg-slate-900/80 border-white/10 text-slate-300 hover:border-yellow-500/40"
                  }`}
                >
                  <div>{tier} Slips</div>
                  <div
                    className={`text-[10px] font-semibold ${
                      slipCount === tier ? "text-slate-900" : "text-slate-400"
                    }`}
                  >
                    ${tier * 4} base
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* KPI Telemetry Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/[0.08]">
            <div className="text-[11px] text-slate-400 font-mono uppercase">5D Sieve Space</div>
            <div className="text-lg font-black font-mono text-yellow-300 mt-0.5">
              {data.portfolioStats.sieveSurvivingCombos.toLocaleString()}
              <span className="text-xs text-slate-400 font-normal"> / 15,504</span>
            </div>
            <div className="text-[11px] text-emerald-300 font-mono mt-0.5">
              -{data.portfolioStats.sieveReductionPct}% dead combos pruned
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/[0.08]">
            <div className="text-[11px] text-slate-400 font-mono uppercase">
              Blind 15-Ball Core 5/5
            </div>
            <div className="text-lg font-black font-mono text-emerald-300 mt-0.5">
              {fullHorizon ? `${fullHorizon.core15All5Pct}%` : "—"}
              <span className="text-xs text-slate-400 font-normal"> vs 19.4%</span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono mt-0.5">
              14-Ball Core: {fullHorizon ? `${fullHorizon.core14All5Pct}%` : "—"} (base 12.9%)
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/[0.08]">
            <div className="text-[11px] text-slate-400 font-mono uppercase">
              Blind 4/5 &amp; 5/5 Hits
            </div>
            <div className="text-lg font-black font-mono text-amber-300 mt-0.5">
              {fullHorizon ? `${fullHorizon.hit4PlusCount} (4+)` : "—"}
              <span className="text-emerald-300 ml-1.5">
                · {fullHorizon ? `${fullHorizon.hit5Count} (5/5)` : "—"}
              </span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono mt-0.5">
              3/5+ Rate: {fullHorizon ? `${fullHorizon.hit3PlusPct}%` : "—"} (
              {fullHorizon?.drawsEvaluated || 0} blind draws)
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/[0.08]">
            <div className="text-[11px] text-slate-400 font-mono uppercase">Dual-Manifold Split</div>
            <div className="text-lg font-black font-mono text-white mt-0.5">
              <span className="text-amber-300">{data.portfolioStats.waveSlipsCount}W</span>
              <span className="text-slate-500 mx-1">/</span>
              <span className="text-cyan-300">{data.portfolioStats.shieldSlipsCount}S</span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono mt-0.5">
              {data.portfolioStats.uniqueBallsCovered}/20 balls · Max ov{" "}
              {data.portfolioStats.maxPairwiseOverlap}
            </div>
          </div>
        </div>
      </div>

      {/* 2. ACTIVE 14-BALL CORE VS 6-BALL ELIMINATOR */}
      <div className="rounded-2xl border border-yellow-500/20 bg-[#0a0f1a] p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="space-y-0.5">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-yellow-400" />
              <span>Active 14-Ball Strike Core vs 6-Ball Eliminator</span>
            </h3>
            <p className="text-xs text-slate-400">
              Built live off latest draw{" "}
              <span className="text-yellow-300 font-mono font-bold">
                #{data.latestDraw?.drawNumber} ({data.latestDraw?.drawDate}:{" "}
                {data.latestDraw?.numbers.map((n) => String(n).padStart(2, "0")).join("-")})
              </span>
              . Compresses 15,504 combinations down to 2,002 core combinations.
            </p>
          </div>
          <span className="text-[11px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-full shrink-0">
            Emerald Ring = Lag-1 Carryover Anchor
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Active 14-Ball Core */}
          <div className="lg:col-span-2 p-4 rounded-xl bg-slate-900/70 border border-yellow-500/25 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-yellow-300 font-mono">
                Active 14-Ball Core (Ranked #1 to #14)
              </span>
              <span className="text-[11px] font-mono text-slate-400">2,002 combos</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
              {data.ballRankings.slice(0, 14).map((b, i) => (
                <div
                  key={b.number}
                  className={`p-2 rounded-xl border text-center space-y-1 ${
                    b.inLastDraw
                      ? "bg-emerald-500/15 border-emerald-400/60"
                      : "bg-yellow-500/10 border-yellow-500/30"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                    <span>#{i + 1}</span>
                    <span className="text-yellow-300">{b.waveScore.toFixed(1)}</span>
                  </div>
                  <div
                    className={`w-9 h-9 mx-auto rounded-full font-mono font-black text-sm flex items-center justify-center border ${
                      b.inLastDraw
                        ? "bg-emerald-500/25 border-emerald-300 text-emerald-100"
                        : "bg-yellow-500/20 border-yellow-400 text-yellow-100"
                    }`}
                  >
                    {String(b.number).padStart(2, "0")}
                  </div>
                  <div
                    className="text-[10px] text-slate-300 truncate"
                    title={b.tags.join(", ") || "Resonance"}
                  >
                    {b.tags[0] || "Resonance"}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 6 Eliminated Balls */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-rose-500/25 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-rose-300 font-mono">
                  6 Eliminated Balls (#15–#20)
                </span>
                <span className="text-[11px] font-mono text-slate-400">Cold / Cut</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {data.ballRankings.slice(14).map((b, idx) => {
                  const isBoundary15 = b.number === core15Ball;
                  return (
                    <div
                      key={b.number}
                      className={`p-2 rounded-xl border text-center space-y-1 ${
                        isBoundary15
                          ? "bg-amber-500/10 border-amber-400/35"
                          : "bg-slate-900/60 border-white/[0.07] opacity-75"
                      }`}
                    >
                      <div className="text-[10px] font-mono text-slate-500">
                        #{15 + idx} {isBoundary15 ? "(C15)" : ""}
                      </div>
                      <div
                        className={`w-8 h-8 mx-auto rounded-full font-mono font-bold text-xs flex items-center justify-center border ${
                          isBoundary15
                            ? "bg-amber-500/15 border-amber-400/50 text-amber-200"
                            : "bg-slate-900 border-slate-700 text-slate-400 line-through"
                        }`}
                      >
                        {String(b.number).padStart(2, "0")}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500">
                        {b.waveScore.toFixed(2)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed pt-2 border-t border-white/10">
              Ball{" "}
              <strong className="text-amber-300 font-mono">
                {String(core15Ball).padStart(2, "0")}
              </strong>{" "}
              is the 15th boundary ball (15-ball core trapped all 5/5 winners in{" "}
              <strong className="text-white font-mono">
                {fullHorizon?.core15All5Pct ?? "—"}%
              </strong>{" "}
              of blind draws).
            </p>
          </div>
        </div>
      </div>

      {/* 3. NEXT-DRAW STRIKE PORTFOLIO SLIPS */}
      <div className="rounded-2xl border border-yellow-500/25 bg-[#0a0f1a] p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="space-y-0.5">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Target className="w-4 h-4 text-yellow-400" />
              <span>
                Target Draw #{data.nextTargetDrawNumber} — {data.slipCount}-Slip{" "}
                {data.mode === "focus" ? "5/5 Strike Focus" : "Balanced Spread"} Card
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              {data.portfolioStats.waveSlipsCount} Carryover + Wave Strike slips (1–2 balls from
              last draw) + {data.portfolioStats.shieldSlipsCount} Clean-Break Shield slips (0
              carryover). Pair efficiency:{" "}
              <strong className="text-white font-mono">
                {data.portfolioStats.uniquePairsCovered}/{data.portfolioStats.totalPairSlots} (
                {data.portfolioStats.pairEfficiencyPct}%)
              </strong>
              .
            </p>
          </div>
          <div className="text-xs font-mono text-yellow-300 font-bold shrink-0">
            {data.portfolioStats.avgCore14Concentration}% Core-14 Density
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {data.slips.map((slip) => {
            const isShield = slip.regime === "CLEAN_BREAK_SHIELD";
            return (
              <div
                key={slip.index}
                className={`p-3.5 rounded-xl border transition space-y-2.5 ${
                  isShield
                    ? "bg-cyan-950/20 border-cyan-500/30"
                    : "bg-slate-900/75 border-yellow-500/20"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono font-black text-xs text-white">
                      Slip #{String(slip.index).padStart(2, "0")}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider font-mono truncate ${
                        isShield
                          ? "bg-cyan-500/20 border border-cyan-400/40 text-cyan-200"
                          : "bg-amber-500/20 border border-amber-400/40 text-amber-200"
                      }`}
                    >
                      {slip.regimeLabel}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 shrink-0">
                    Sum {slip.sum}
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {slip.numbers.map((n) => {
                    const isCarry = lastDrawSet.has(n);
                    return (
                      <span
                        key={n}
                        className={`w-10 h-10 rounded-full font-mono font-black text-sm flex items-center justify-center border ${
                          isCarry
                            ? "bg-emerald-500/25 border-emerald-400 text-emerald-100 shadow-[0_0_10px_rgba(16,185,129,0.28)]"
                            : isShield
                            ? "bg-cyan-500/20 border-cyan-400/70 text-cyan-100"
                            : "bg-yellow-500/20 border-yellow-400/70 text-yellow-100"
                        }`}
                        title={isCarry ? "Carryover from last draw" : "Wave / Shield ball"}
                      >
                        {String(n).padStart(2, "0")}
                      </span>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400 pt-1 border-t border-white/[0.06]">
                  <span>
                    Carry:{" "}
                    <strong className={slip.carryoverCount > 0 ? "text-emerald-300" : "text-cyan-300"}>
                      {slip.carryoverCount}
                    </strong>
                    {slip.carryoverBalls.length > 0
                      ? ` (${slip.carryoverBalls.join(",")})`
                      : " (Clean Break)"}
                  </span>
                  <span>
                    {slip.oddCount}O/{5 - slip.oddCount}E · Core14:{" "}
                    <strong className="text-yellow-300">{slip.core14Hits}/5</strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. STRICT BLIND OUT-OF-SAMPLE MULTI-HORIZON AUDIT & VERIFIABLE 5/5 + 4/5 PROOF */}
      {data.audit && (
        <div className="rounded-2xl border border-emerald-500/25 bg-[#0a0f1a] p-5 sm:p-6 space-y-5 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div className="space-y-0.5">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span>
                  Strict Zero-Lookahead Blind Audit (From Draw #{data.audit.blindStartDrawNumber})
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Every draw scored strictly out-of-sample using only draws available prior to draw
                time. Empirical Lag-1 carryover across archive:{" "}
                <strong className="text-white font-mono">
                  {data.audit.lag1CarryoverDistribution.oneToThreePct}%
                </strong>{" "}
                carry 1–3 balls (avg{" "}
                <strong className="text-emerald-300 font-mono">
                  {data.audit.lag1CarryoverDistribution.avgCarryover}
                </strong>{" "}
                vs 1.250 fair).
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-mono font-bold shrink-0">
              {data.mode === "focus" ? "Focus Mode (ov ≤ 2)" : "Spread Mode (ov ≤ 1)"} ·{" "}
              {data.slipCount} Slips
            </span>
          </div>

          {/* Multi-Horizon Breakdown Table */}
          <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/90 text-slate-400 uppercase font-mono">
                <tr>
                  <th className="px-3 py-2.5">Blind Horizon</th>
                  <th className="px-3 py-2.5 text-right">3/5+ Rate</th>
                  <th className="px-3 py-2.5 text-right">4/5+ Hits</th>
                  <th className="px-3 py-2.5 text-right">Exact 5/5</th>
                  <th className="px-3 py-2.5 text-right">3-Draw Hold 4+</th>
                  <th className="px-3 py-2.5 text-right">Core-14 5/5</th>
                  <th className="px-3 py-2.5 text-right">Core-15 5/5</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] bg-slate-950/50 font-mono">
                {data.audit.horizons.map((h) => (
                  <tr key={h.label} className="hover:bg-slate-900/50">
                    <td className="px-3 py-2.5 font-sans font-semibold text-white whitespace-nowrap">
                      {h.label}
                    </td>
                    <td className="px-3 py-2.5 text-right text-slate-200 whitespace-nowrap">
                      {h.hit3PlusCount}/{h.drawsEvaluated} ({h.hit3PlusPct}%)
                    </td>
                    <td className="px-3 py-2.5 text-right text-amber-300 font-bold whitespace-nowrap">
                      {h.hit4PlusCount} ({h.hit4PlusPct}%)
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <span
                        className={
                          h.hit5Count > 0
                            ? "px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-black"
                            : "text-slate-400"
                        }
                      >
                        {h.hit5Count}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right text-cyan-300 whitespace-nowrap">
                      {h.hold3Draw4PlusCount} ({h.hold3Draw4PlusPct}%)
                      {h.hold3Draw5Count > 0 ? ` · ${h.hold3Draw5Count}× 5/5` : ""}
                    </td>
                    <td className="px-3 py-2.5 text-right text-yellow-300 whitespace-nowrap">
                      {h.core14All5Pct}%
                    </td>
                    <td className="px-3 py-2.5 text-right text-emerald-300 font-bold whitespace-nowrap">
                      {h.core15All5Pct}%
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-900/40 text-slate-400">
                  <td className="px-3 py-2 font-sans text-[11px] italic">
                    Fair Random Baseline (10-Slip Steiner / Core)
                  </td>
                  <td className="px-3 py-2 text-right text-[11px]">
                    {data.audit.randomBaselines.steiner10Hit3Pct}%
                  </td>
                  <td className="px-3 py-2 text-right text-[11px]">
                    {data.audit.randomBaselines.steiner10Hit4Pct}%
                  </td>
                  <td className="px-3 py-2 text-right text-[11px]">0.06%</td>
                  <td className="px-3 py-2 text-right text-[11px]">14.0%</td>
                  <td className="px-3 py-2 text-right text-[11px]">
                    {data.audit.randomBaselines.core14All5Pct}%
                  </td>
                  <td className="px-3 py-2 text-right text-[11px]">
                    {data.audit.randomBaselines.core15All5Pct}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Verifiable Exact 5/5 Jackpots & 4/5 Major Hits */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Exact 5/5 Jackpots */}
            <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Verifiable Blind 5/5 Jackpots ({data.audit.verifiable5of5Hits.length})</span>
                </h4>
              </div>
              {data.audit.verifiable5of5Hits.length > 0 ? (
                <div className="space-y-2">
                  {data.audit.verifiable5of5Hits.map((h, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-lg bg-slate-950/70 border border-emerald-500/25 font-mono text-xs space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-black text-emerald-300">
                          Draw #{h.drawNumber} ({h.drawDate})
                        </span>
                        <span className="text-[11px] text-slate-300">
                          {h.lagDraws === 0
                            ? `Exact Next Draw · Slip #${h.slipIndex}`
                            : `+${h.lagDraws}d Hold from #${h.targetDrawNumber} · Slip #${h.slipIndex}`}
                        </span>
                      </div>
                      <div className="text-white font-bold">
                        Slip: [{h.slipNumbers.map((n) => String(n).padStart(2, "0")).join(" – ")}]
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  No 5/5 hit under this exact slip tier &amp; mode yet — switch between Focus and
                  Spread to compare verifiable blind 5/5 captures.
                </p>
              )}

              {/* Historical Exact 5/5 Repeats in Archive */}
              {data.audit.historicalExact5Repeats.length > 0 && (
                <div className="pt-2.5 border-t border-white/10 space-y-1.5">
                  <div className="text-[11px] font-mono uppercase text-slate-400 font-bold">
                    Exact 5/5 Repeats Recorded in Live DB ({data.audit.historicalExact5Repeats.length})
                  </div>
                  {data.audit.historicalExact5Repeats.map((rep, idx) => (
                    <div key={idx} className="text-[11px] font-mono text-slate-300">
                      <span className="text-yellow-300 font-bold">
                        [{rep.numbers.map((n) => String(n).padStart(2, "0")).join("-")}]
                      </span>{" "}
                      · #{rep.firstDrawNumber} ({rep.firstDrawDate}) &rarr; #{rep.repeatDrawNumber}{" "}
                      ({rep.repeatDrawDate}, +{rep.gapDraws} dr)
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Verifiable 4/5 Major Hits */}
            <div className="p-4 rounded-xl bg-amber-950/15 border border-amber-500/25 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Activity className="w-4 h-4" />
                  <span>Verifiable Blind 4/5 Hits ({data.audit.verifiable4of5Hits.length})</span>
                </h4>
                {data.audit.verifiable4of5Hits.length > 5 && (
                  <button
                    type="button"
                    onClick={() => setShowAll4of5((v) => !v)}
                    className="text-[11px] font-mono text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    {showAll4of5 ? "Show Top 5" : `Show All ${data.audit.verifiable4of5Hits.length}`}
                  </button>
                )}
              </div>
              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {(showAll4of5
                  ? data.audit.verifiable4of5Hits
                  : data.audit.verifiable4of5Hits.slice(0, 5)
                ).map((h, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-lg bg-slate-950/65 border border-white/[0.06] font-mono text-[11px] flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                  >
                    <div>
                      <span className="text-amber-300 font-bold">#{h.drawNumber}</span>{" "}
                      <span className="text-slate-400">({h.drawDate})</span> · Slip #{h.slipIndex}
                    </div>
                    <div className="text-slate-200">
                      [{h.slipNumbers.map((n) => String(n).padStart(2, "0")).join("-")}]
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Collapsible Recent 15-Draw Blind Audit Log */}
          <div className="border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={() => setShowRecentLog((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-300 hover:text-white cursor-pointer"
            >
              <Cpu className="w-3.5 h-3.5 text-yellow-400" />
              <span>Recent 15-Draw Out-of-Sample Audit Log</span>
              {showRecentLog ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            {showRecentLog && (
              <div className="mt-3 overflow-x-auto rounded-xl border border-white/[0.08]">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-slate-900/90 text-slate-400 uppercase">
                    <tr>
                      <th className="px-3 py-2">Draw</th>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Actual Result</th>
                      <th className="px-3 py-2 text-right">Core-14</th>
                      <th className="px-3 py-2 text-right">Best Slip</th>
                      <th className="px-3 py-2">Best Slip Numbers</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05] bg-slate-950/60">
                    {data.audit.recentAuditLog.map((r) => (
                      <tr key={r.drawNumber} className="hover:bg-slate-900/50">
                        <td className="px-3 py-2 text-yellow-300 font-bold">#{r.drawNumber}</td>
                        <td className="px-3 py-2 text-slate-400 whitespace-nowrap">{r.drawDate}</td>
                        <td className="px-3 py-2 text-white whitespace-nowrap">
                          [{r.actualNumbers.map((n) => String(n).padStart(2, "0")).join("-")}]
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          <span
                            className={
                              r.core14Captured === 5
                                ? "text-emerald-300 font-black"
                                : "text-slate-300"
                            }
                          >
                            {r.core14Captured}/5
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          <span
                            className={
                              r.bestSlipMatch === 5
                                ? "px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-200 font-black"
                                : r.bestSlipMatch === 4
                                ? "text-amber-300 font-black"
                                : r.bestSlipMatch === 3
                                ? "text-yellow-200 font-bold"
                                : "text-slate-500"
                            }
                          >
                            {r.bestSlipMatch}/5
                          </span>
                        </td>
                        <td className="px-3 py-2 text-slate-300 whitespace-nowrap">
                          #{r.bestSlipIndex}: [
                          {r.bestSlipNumbers.map((n) => String(n).padStart(2, "0")).join("-")}]
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {showExportModal && (
        <BetSlipExportModal
          isOpen={true}
          onClose={() => setShowExportModal(false)}
          gameKey="cashpot"
          gameName={`Cash Pot 5/5 Strike (${data.mode === "focus" ? "Focus" : "Spread"})`}
          targetDrawNumber={data.nextTargetDrawNumber}
          slips={data.slips.map((s) => s.numbers)}
          unitCostTT={4}
          multiplierIncluded={false}
        />
      )}
    </div>
  );
}
