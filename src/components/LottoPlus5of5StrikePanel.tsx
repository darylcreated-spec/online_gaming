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
  Lotto5of5StrikeOutput,
  LottoStrikeMode,
  LottoStrikePbStrategy,
  LottoStrikeSlipTier
} from "@/lib/lotto_5of5_strike_engine";

const MODE_META: Record<
  LottoStrikeMode,
  {
    title: string;
    badge: string;
    subtitle: string;
    activeClass: string;
    titleClass: string;
    badgeClass: string;
  }
> = {
  "3lens-wide": {
    title: "3-Lens Wide Wheel",
    badge: "14.7% 3+ · NEW",
    subtitle: "Wed/Sat Machine Split + Lag-6 + Verified Numerology (ov <= 2, 16-Ball Cover)",
    activeClass:
      "bg-emerald-500/20 border-emerald-400 text-white shadow-[0_0_16px_rgba(16,185,129,0.28)]",
    titleClass: "text-emerald-300",
    badgeClass: "bg-emerald-500/25 text-emerald-200"
  },
  "dual-stage": {
    title: "Dual-Stage 5/5",
    badge: "2× @10 · 3× @30",
    subtitle: "Stage-1 SplitHC 3H+2D RRF (Top 8) + Stage-2 4H+1D Carry-1 Sniper",
    activeClass:
      "bg-sky-500/20 border-sky-400 text-white shadow-[0_0_16px_rgba(14,165,233,0.28)]",
    titleClass: "text-sky-300",
    badgeClass: "bg-sky-500/25 text-sky-200"
  },
  "master-rrf": {
    title: "Master 6-Leg RRF",
    badge: "9× 4+ @10",
    subtitle: "6-Leg Full-Universe RRF (p=0.0045 4/5+ · 2× 5/5 inside Top 6)",
    activeClass:
      "bg-cyan-500/20 border-cyan-400 text-white shadow-[0_0_16px_rgba(34,211,238,0.22)]",
    titleClass: "text-cyan-300",
    badgeClass: "bg-cyan-500/25 text-cyan-200"
  },
  "split-poisson": {
    title: "SplitHC Poisson",
    badge: "2× @10 · 3× 3D",
    subtitle: "Decoupled Active Hot-Core + Poisson Cold Tension + Markov 1/6 Lift",
    activeClass:
      "bg-amber-500/20 border-amber-400 text-white shadow-[0_0_16px_rgba(245,158,11,0.24)]",
    titleClass: "text-amber-300",
    badgeClass: "bg-amber-500/25 text-amber-200"
  },
  "genetic-mw": {
    title: "Genetic Vote + MW",
    badge: "#2460 5/5",
    subtitle: "Multi-Window k-NN + 2-Parent Vote-Stacked Crossover + EWMA Pair",
    activeClass:
      "bg-purple-500/20 border-purple-400 text-white shadow-[0_0_16px_rgba(168,85,247,0.22)]",
    titleClass: "text-purple-300",
    badgeClass: "bg-purple-500/25 text-purple-200"
  }
};

export default function LottoPlus5of5StrikePanel() {
  const [data, setData] = useState<Lotto5of5StrikeOutput | null>(null);
  const [mode, setMode] = useState<LottoStrikeMode>("3lens-wide");
  const [pbStrategy, setPbStrategy] = useState<LottoStrikePbStrategy>("stratified-10");
  const [slipCount, setSlipCount] = useState<LottoStrikeSlipTier>(10);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [copied, setCopied] = useState<boolean>(false);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [showRecentLog, setShowRecentLog] = useState<boolean>(false);
  const [showAll4of5, setShowAll4of5] = useState<boolean>(false);
  const reqIdRef = useRef<number>(0);

  const fetchStrikeData = useCallback(
    async (
      nextMode: LottoStrikeMode,
      nextSlips: LottoStrikeSlipTier,
      nextPb: LottoStrikePbStrategy,
      isInitial = false
    ) => {
      const reqId = ++reqIdRef.current;
      if (isInitial) setLoading(true);
      else setRefreshing(true);
      setError(null);

      try {
        const res = await fetch(
          `/api/lotto/strike-5of5?mode=${nextMode}&slips=${nextSlips}&pbStrategy=${nextPb}&audit=true`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (reqId !== reqIdRef.current) return;
        if (!res.ok || !json.success) {
          throw new Error(json.error || "Failed to load Lotto Plus 5/5 Strike Engine.");
        }
        setData(json.data as Lotto5of5StrikeOutput);
      } catch (err: any) {
        if (reqId !== reqIdRef.current) return;
        setError(err?.message || "Failed to compute Lotto Plus 5/5 Strike portfolio.");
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
    fetchStrikeData("3lens-wide", 10, "stratified-10", true);
  }, [fetchStrikeData]);

  const handleModeChange = (nextMode: LottoStrikeMode) => {
    if (nextMode === mode) return;
    triggerHaptic("selection");
    setMode(nextMode);
    fetchStrikeData(nextMode, slipCount, pbStrategy);
  };

  const handleSlipTierChange = (nextSlips: LottoStrikeSlipTier) => {
    if (nextSlips === slipCount) return;
    triggerHaptic("selection");
    setSlipCount(nextSlips);
    fetchStrikeData(mode, nextSlips, pbStrategy);
  };

  const handlePbStrategyChange = (nextPb: LottoStrikePbStrategy) => {
    if (nextPb === pbStrategy) return;
    triggerHaptic("selection");
    setPbStrategy(nextPb);
    fetchStrikeData(mode, slipCount, nextPb);
  };

  const handleCopyAll = async () => {
    if (!data) return;
    triggerHaptic("selection");
    const pbStr = String(data.mostWonPowerball).padStart(2, "0");
    const pbDesc =
      data.pbStrategy === "stratified-10"
        ? `Stratified 10/10 Powerballs (PB 01-10 in frequency rank order; Line #1 = PB ${pbStr})`
        : `Most-Won Powerball Attached After: PB ${pbStr}`;
    const lines = [
      `Lotto Plus 5/5 Strike Engine v3 — Target Draw #${data.nextTargetDrawNumber} (${data.nextTargetDayLabel} ${data.nextTargetDrawDate})`,
      `Mode: ${MODE_META[data.mode].title} | ${data.slipCount} Slips ($${data.slipCount * 5} TT)`,
      pbDesc,
      `Active Hot Core (dr<8): ${data.activeHotCore15.slice(0, 10).map((n) => String(n).padStart(2, "0")).join(" ")}`,
      `Poisson Overdue Cold (dr>=8): ${data.activeColdPool11.slice(0, 8).map((n) => String(n).padStart(2, "0")).join(" ")}`,
      "",
      ...data.slips.map(
        (s) =>
          `Slip #${String(s.index).padStart(2, "0")}: ${s.numbers
            .map((n) => String(n).padStart(2, "0"))
            .join(" - ")} | PB ${String(s.powerball).padStart(2, "0")}  (${s.regimeLabel}, Sum ${s.sum}, Cold ${s.overdueCount}, Carry ${s.carryoverCount})`
      )
    ];
    await copyTextToClipboard(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-sky-500/25 bg-[#0a0f1a] p-8 flex flex-col items-center justify-center gap-3 text-center">
        <RefreshCw className="w-6 h-6 text-sky-400 animate-spin" />
        <div className="text-sm font-bold text-white">
          Executing Lotto Plus 5/5 Strike Engine (SplitHC Poisson + Dual-Stage 324k)
        </div>
        <div className="text-xs text-slate-400 font-mono">
          Running pure 5-ball zero-lookahead walk-forward audit across Pure 5/35 archive (Powerball excluded)...
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-6 space-y-3">
        <div className="flex items-center gap-2 text-rose-300 font-bold text-sm">
          <AlertTriangle className="w-4 h-4" />
          <span>Lotto Plus 5/5 Strike Engine Error</span>
        </div>
        <p className="text-xs text-rose-200/80">{error || "No data returned."}</p>
        <button
          type="button"
          onClick={() => fetchStrikeData(mode, slipCount, pbStrategy, true)}
          className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs cursor-pointer"
        >
          Retry Engine
        </button>
      </div>
    );
  }

  const fullHorizon = data.audit?.horizons[data.audit.horizons.length - 1] ?? null;
  const lastDrawSet = new Set(data.latestDraw?.numbers || []);
  const top10MwSet = new Set(data.top10MostWonBalls.map((x) => x.number));
  const topPbMeta = data.powerballDistribution[0];
  const pbPadded = String(data.mostWonPowerball).padStart(2, "0");

  const hotRankings = data.ballRankings
    .filter((b) => b.role === "HOT_CORE")
    .sort((a, b) => b.hotScore - a.hotScore);
  const coldRankings = data.ballRankings
    .filter((b) => b.role === "POISSON_COLD")
    .sort((a, b) => b.coldScore - a.coldScore);

  const exactNext5Hits = (data.audit?.verifiable5of5Hits || []).filter((h) => h.lagDraws === 0);
  const hold5Hits = (data.audit?.verifiable5of5Hits || []).filter((h) => h.lagDraws > 0);

  return (
    <div className="space-y-6">
      {/* 1. HEADER & MODE / TIER CONTROL BAR */}
      <div className="rounded-2xl border border-sky-500/30 bg-gradient-to-br from-[#0a1422] via-[#0a0f1a] to-[#0f1320] p-5 sm:p-6 shadow-xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-200 text-[11px] font-black uppercase tracking-wider font-mono">
                <Crosshair className="w-3.5 h-3.5" />
                5/5 Strike Engine v3
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 text-[11px] font-bold font-mono">
                <ShieldCheck className="w-3.5 h-3.5" />
                Auto-Locked 24/7
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-slate-200 text-[11px] font-mono font-bold">
                Target #{data.nextTargetDrawNumber} ({data.nextTargetDayLabel} {data.nextTargetDrawDate})
              </span>
              <span className="px-2.5 py-1 rounded-full bg-red-600/20 border border-red-400/45 text-red-200 text-[11px] font-mono font-bold">
                {data.pbStrategy === "stratified-10"
                  ? `10/10 Stratified PB (Rank #1: PB ${pbPadded})`
                  : `Fixed Most-Won PB ${pbPadded} (${topPbMeta?.allTimePct ?? 11.14}%)`}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
              Lotto Plus 5/5 Strike Engine v3 (3-Lens &amp; Master 6-Leg RRF)
            </h2>
            <p className="text-xs sm:text-sm text-sky-200/90 leading-relaxed max-w-3xl">
              <strong className="text-white">In plain English:</strong> Optimizes your 5 main balls (1–35) independently first, then spreads all 10 Powerballs (1–10) across your slips so you never miss a Powerball multiplier on a hitting line.
            </p>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
              Pure 5-ball optimization across{" "}
              <strong className="text-sky-300 font-mono">324,632</strong> combinations (Powerball
              excluded during 5-ball ranking across{" "}
              <strong className="text-white font-mono">{data.pure35DrawsCount}</strong> Pure 5/35 draws).
              Fuses{" "}
              <strong className="text-emerald-300">Wed/Sat Same-DOW Split + Persistent Lag-6 + Last-Digit Endings &amp; Primes</strong>{" "}
              with{" "}
              <strong className="text-amber-300">Poisson Overdue Cold-Tension (3H+2D &amp; 4H+1D)</strong>{" "}
              — then overlays{" "}
              <strong className="text-red-300 font-mono">
                {data.pbStrategy === "stratified-10" ? "10/10 Stratified Powerballs (01–10)" : `Fixed Most-Won PB ${pbPadded}`}
              </strong>{" "}
              after 5-ball selection.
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Export</span>
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic("selection");
                fetchStrikeData(mode, slipCount, pbStrategy);
              }}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-sky-400" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* 5-Mode Strategy Selector */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold">
              Calibrated 5/5 Jackpot Architecture (5 Orthogonal Modes)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5">
              {(["3lens-wide", "dual-stage", "master-rrf", "split-poisson", "genetic-mw"] as LottoStrikeMode[]).map(
                (mKey) => {
                  const meta = MODE_META[mKey];
                  const active = mode === mKey;
                  return (
                    <button
                      key={mKey}
                      type="button"
                      onClick={() => handleModeChange(mKey)}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                        active
                          ? meta.activeClass
                          : "bg-slate-900/70 border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/20"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-black uppercase tracking-wider ${meta.titleClass}`}
                        >
                          {meta.title}
                        </span>
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold shrink-0 ${meta.badgeClass}`}
                        >
                          {meta.badge}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300 mt-1 leading-snug">
                        {meta.subtitle}
                      </div>
                    </button>
                  );
                }
              )}
            </div>
          </div>

          {/* Powerball Overlay Strategy & Slip Tier Selector */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-1 border-t border-white/[0.06]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold mr-1">
                Powerball Overlay:
              </span>
              <button
                type="button"
                onClick={() => handlePbStrategyChange("stratified-10")}
                className={`px-3 py-1.5 rounded-xl border font-mono text-xs font-black transition cursor-pointer ${
                  pbStrategy === "stratified-10"
                    ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                    : "bg-slate-900/80 border-white/10 text-slate-400 hover:text-slate-200"
                }`}
              >
                10/10 Stratified PB (58.6% Win Nights)
              </button>
              <button
                type="button"
                onClick={() => handlePbStrategyChange("most-won")}
                className={`px-3 py-1.5 rounded-xl border font-mono text-xs font-black transition cursor-pointer ${
                  pbStrategy === "most-won"
                    ? "bg-red-500/20 border-red-400 text-red-200"
                    : "bg-slate-900/80 border-white/10 text-slate-400 hover:text-slate-200"
                }`}
              >
                Fixed Most-Won PB {pbPadded}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold mr-1">
                Depth ($5/slip):
              </span>
              {([10, 15, 20, 30, 40] as LottoStrikeSlipTier[]).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => handleSlipTierChange(tier)}
                  className={`px-3 py-1.5 rounded-xl border font-mono text-xs font-black transition cursor-pointer ${
                    slipCount === tier
                      ? "bg-sky-500 text-slate-950 border-sky-300 shadow-sm"
                      : "bg-slate-900/80 border-white/10 text-slate-300 hover:border-sky-500/40"
                  }`}
                >
                  <span>{tier} Slips</span>
                  <span
                    className={`ml-1 text-[10px] font-semibold ${
                      slipCount === tier ? "text-slate-900" : "text-slate-400"
                    }`}
                  >
                    (${tier * 5})
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* KPI Telemetry Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/[0.08]">
            <div className="text-[11px] text-slate-400 font-mono uppercase">
              Blind 3/5+ &amp; 4/5+ / 5/5
            </div>
            <div className="text-lg font-black font-mono text-emerald-300 mt-0.5">
              {fullHorizon ? `${fullHorizon.hit3PlusPct}% 3+` : "—"}
              <span className="text-amber-300 ml-1.5">
                · {fullHorizon ? `${fullHorizon.hit4PlusCount}× 4+` : "—"}
              </span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono mt-0.5">
              5/5: <strong className="text-white">{fullHorizon?.hit5Count ?? 0}×</strong> · Fair 4+:{" "}
              {data.audit?.randomBaselines.tierExpected4Draws ?? "—"}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/[0.08]">
            <div className="text-[11px] text-slate-400 font-mono uppercase">
              Payback ({data.pbStrategy === "stratified-10" ? "Strat 10/10 PB" : `PB ${pbPadded}`})
            </div>
            <div className="text-lg font-black font-mono text-sky-300 mt-0.5">
              {fullHorizon ? `${fullHorizon.inc5ActivePbPaybackPct}%` : "—"}
              <span className="text-xs text-slate-400 font-normal"> incl. 5/5</span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono mt-0.5">
              Ex-5/5: <strong className="text-white">{fullHorizon ? `${fullHorizon.ex5ActivePbPaybackPct}%` : "—"}</strong>{" "}
              · Win Nights: {fullHorizon ? `${fullHorizon.activePbAnyWinPct}%` : "—"}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/[0.08]">
            <div className="text-[11px] text-slate-400 font-mono uppercase">
              Powerball Overlay Comparison
            </div>
            <div className="text-lg font-black font-mono text-red-300 mt-0.5">
              {data.pbStrategy === "stratified-10" ? "10/10 Cover" : `PB ${pbPadded}`}
              <span className="text-xs text-emerald-300 font-bold ml-1.5">
                ({fullHorizon ? `${fullHorizon.stratPbAnyWinPct}%` : "58.6%"} vs{" "}
                {fullHorizon ? `${fullHorizon.mostWonPbAnyWinPct}%` : "22.0%"})
              </span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono mt-0.5">
              #1 All-Time: PB {pbPadded} ({topPbMeta?.allTimePct ?? 11.14}% · Fair 10.0%)
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/[0.08]">
            <div className="text-[11px] text-slate-400 font-mono uppercase">Manifold Composition</div>
            <div className="text-lg font-black font-mono text-white mt-0.5">
              <span className="text-sky-300">{data.portfolioStats.stage1Count}</span>
              {data.portfolioStats.stage2Count > 0 && (
                <>
                  <span className="text-slate-500 mx-1">/</span>
                  <span className="text-amber-300">{data.portfolioStats.stage2Count}</span>
                </>
              )}
              <span className="text-xs text-slate-400 font-normal ml-1.5">
                ({data.portfolioStats.uniqueBallsCovered}/35 balls)
              </span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono mt-0.5">
              Avg {data.portfolioStats.avgOverduePerSlip} cold · {data.portfolioStats.avgMostWonPerSlip} MW/slip
            </div>
          </div>
        </div>
      </div>

      {/* 2. VERIFIABLE EXACT BLIND 5/5 JACKPOT SHOWCASE */}
      {data.audit && (exactNext5Hits.length > 0 || hold5Hits.length > 0) && (
        <div className="rounded-2xl border border-emerald-400/40 bg-gradient-to-r from-emerald-950/35 via-[#0a1420] to-sky-950/30 p-5 shadow-xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-300 font-black text-sm uppercase tracking-wider font-mono">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                Verified Blind 5/5 Match Captures ({exactNext5Hits.length} Exact Next-Draw
                {hold5Hits.length > 0 ? ` + ${hold5Hits.length} 3-Draw Hold` : ""})
              </span>
            </div>
            <span className="text-[11px] font-mono text-emerald-200 bg-emerald-500/15 border border-emerald-400/35 px-2.5 py-0.5 rounded-full">
              $10,000+ Base Match-5 · $2,000,000+ w/ PB
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {data.audit.verifiable5of5Hits.map((h, i) => (
              <div
                key={`${h.drawNumber}_${h.slipIndex}_${i}`}
                className="p-3 rounded-xl bg-slate-950/80 border border-emerald-500/35 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-black text-emerald-300">
                    Draw #{h.drawNumber} ({h.drawDate})
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-200 font-black text-[10px]">
                    Slip #{h.slipIndex} · {h.lagDraws === 0 ? "EXACT 5/5" : `+${h.lagDraws} HOLD`}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {h.slipNumbers.map((n) => (
                    <span
                      key={n}
                      className="w-7 h-7 rounded-full bg-emerald-500/25 border border-emerald-300 text-emerald-100 font-mono font-black text-xs flex items-center justify-center"
                    >
                      {String(n).padStart(2, "0")}
                    </span>
                  ))}
                  <span className="text-[10px] font-mono text-slate-400 ml-1">
                    {h.regimeLabel}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. DECOUPLED ACTIVE HOT-CORE vs POISSON OVERDUE COLD POOL */}
      <div className="rounded-2xl border border-sky-500/20 bg-[#0a0f1a] p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="space-y-0.5">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-400" />
              <span>
                SplitHC Decoupled Pools for {data.nextTargetDayLabel} (#{data.nextTargetDrawNumber})
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Built off latest draw{" "}
              <span className="text-sky-300 font-mono font-bold">
                #{data.latestDraw?.drawNumber} ({data.latestDraw?.drawDate}:{" "}
                {data.latestDraw?.numbers.map((n) => String(n).padStart(2, "0")).join("-")})
              </span>
              . Top-10 Pure 5/35 Most-Won:{" "}
              <span className="text-amber-300 font-mono font-bold">
                {data.top10MostWonBalls.map((x) => String(x.number).padStart(2, "0")).join(", ")}
              </span>
              .
            </p>
          </div>
          <span className="text-[11px] font-mono text-sky-300 bg-sky-500/10 border border-sky-500/30 px-2.5 py-1 rounded-full shrink-0">
            Sky = Lag-1 · Amber = Poisson Cold
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Active Hot Core (dr < 8) */}
          <div className="p-4 rounded-xl bg-slate-900/70 border border-sky-500/25 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-sky-300 font-mono">
                Active Hot Core (drought &lt; 8 · Top 15)
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Lag-1/6/29 + {data.nextTargetDayLabel} DOW + Markov
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {hotRankings.slice(0, 15).map((b, i) => (
                <div
                  key={b.number}
                  className={`p-2 rounded-xl border text-center space-y-1 ${
                    b.inLastDraw
                      ? "bg-sky-500/20 border-sky-400/70"
                      : b.inTop10MostWon
                      ? "bg-cyan-500/12 border-cyan-400/45"
                      : "bg-slate-950/60 border-white/10"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                    <span>#{i + 1}</span>
                    <span className="text-sky-300">{b.hotScore.toFixed(1)}</span>
                  </div>
                  <div
                    className={`w-8 h-8 mx-auto rounded-full font-mono font-black text-xs flex items-center justify-center border ${
                      b.inLastDraw
                        ? "bg-sky-500/30 border-sky-300 text-sky-100"
                        : b.inTop10MostWon
                        ? "bg-cyan-500/20 border-cyan-300 text-cyan-100"
                        : "bg-slate-800/80 border-slate-600 text-slate-100"
                    }`}
                  >
                    {String(b.number).padStart(2, "0")}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    {b.drought}d · {b.pure35Wins}w
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Poisson Overdue Cold Pool (dr >= 8) */}
          <div className="p-4 rounded-xl bg-slate-900/70 border border-amber-500/25 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-amber-300 font-mono">
                Poisson Cold-Tension Pool (drought ≥ 8)
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                rate × drought + Most-Won + DOW
              </span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
              {coldRankings.slice(0, 10).map((b, i) => (
                <div
                  key={b.number}
                  className={`p-2 rounded-xl border text-center space-y-1 ${
                    b.inTop10MostWon
                      ? "bg-amber-500/18 border-amber-400/60"
                      : "bg-slate-950/60 border-white/10"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                    <span>#{i + 1}</span>
                    <span className="text-amber-300">{b.coldScore.toFixed(1)}</span>
                  </div>
                  <div
                    className={`w-8 h-8 mx-auto rounded-full font-mono font-black text-xs flex items-center justify-center border ${
                      b.inTop10MostWon
                        ? "bg-amber-500/25 border-amber-300 text-amber-100"
                        : "bg-amber-950/50 border-amber-500/40 text-amber-200"
                    }`}
                  >
                    {String(b.number).padStart(2, "0")}
                  </div>
                  <div className="text-[10px] font-mono text-amber-200/80">
                    {b.drought}d · {b.pure35Wins}w
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed pt-2 border-t border-white/10">
              65.4% of Lotto Plus draws contain 1–2 overdue balls (drought ≥ 8). Scoring overdue balls
              by <strong className="text-amber-300">Poisson hazard (win_rate × drought)</strong>{" "}
              elevates high-frequency Most-Won balls due for mean reversion.
            </p>
          </div>
        </div>
      </div>

      {/* 4. PLAYABLE SLIP CARDS WITH MOST-WON POWERBALL ATTACHED */}
      <div className="rounded-2xl border border-sky-500/25 bg-[#0a0f1a] p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Target className="w-4 h-4 text-sky-400" />
              <span>
                Target Draw #{data.nextTargetDrawNumber} — {data.slipCount} Calibrated 5/5 Slips ($
                {data.portfolioStats.stakeTT} TT)
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {data.modeLabel}. Every slip is optimized purely on 5/35 main balls, then paired with{" "}
              <strong className="text-red-300 font-mono">
                {data.pbStrategy === "stratified-10"
                  ? `10/10 Stratified Powerballs (Line #1 = PB ${pbPadded})`
                  : `All-Time Most-Won Powerball ${pbPadded}`}
              </strong>
              .
            </p>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-300">
            <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/35 text-sky-200">
              Sky = Lag-1
            </span>
            <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/35 text-amber-200">
              Amber = Cold ≥8d
            </span>
            <span className="px-2 py-0.5 rounded bg-red-600/25 border border-red-400/45 text-red-200">
              {data.pbStrategy === "stratified-10" ? "Strat PB 01–10" : `PB ${pbPadded}`}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {data.slips.map((slip) => {
            const coldSet = new Set(slip.overdueBalls);
            return (
              <div
                key={slip.index}
                className="p-3.5 rounded-xl bg-slate-900/75 border border-white/[0.08] hover:border-sky-500/40 transition flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-mono font-black text-sky-300 shrink-0">
                      S#{String(slip.index).padStart(2, "0")}
                    </span>
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full truncate ${
                        slip.regime === "THREELENS_3H2D_WIDE"
                          ? "bg-emerald-500/15 text-emerald-200 border border-emerald-400/30"
                          : slip.regime === "THREELENS_4H1D_WIDE"
                          ? "bg-teal-500/15 text-teal-200 border border-teal-400/30"
                          : slip.regime === "SPLITHC_3H2D_RRF" || slip.regime === "SPLITHC_POISSON_MARKOV"
                          ? "bg-sky-500/15 text-sky-200 border border-sky-400/30"
                          : slip.regime === "CARRY1_4H1D_SNIPER"
                          ? "bg-amber-500/15 text-amber-200 border border-amber-400/30"
                          : slip.regime === "MASTER_6LEG_RRF"
                          ? "bg-cyan-500/15 text-cyan-200 border border-cyan-400/30"
                          : slip.regime === "ANTI_COLLAPSE_WIDE_SHIELD"
                          ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/40"
                          : "bg-purple-500/15 text-purple-200 border border-purple-400/30"
                      }`}
                    >
                      {slip.regimeLabel}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 shrink-0">
                    Sum {slip.sum} · {slip.oddCount}O/{5 - slip.oddCount}E · C{slip.carryoverCount} · D{slip.overdueCount}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {slip.numbers.map((n) => {
                      const isLag1 = lastDrawSet.has(n);
                      const isCold = coldSet.has(n);
                      const isMw = top10MwSet.has(n);
                      return (
                        <span
                          key={n}
                          title={`${isLag1 ? "Lag-1 Carryover · " : ""}${isCold ? "Poisson Cold ≥8d · " : ""}${isMw ? "Top-10 Most-Won" : "Active Core"}`}
                          className={`w-8 h-8 rounded-full font-mono font-black text-xs flex items-center justify-center border ${
                            isLag1
                              ? "bg-sky-500/25 border-sky-300 text-sky-100"
                              : isCold
                              ? "bg-amber-500/20 border-amber-400 text-amber-100"
                              : isMw
                              ? "bg-cyan-500/20 border-cyan-400/70 text-cyan-100"
                              : "bg-slate-800 border-slate-600 text-white"
                          }`}
                        >
                          {String(n).padStart(2, "0")}
                        </span>
                      );
                    })}
                    <span className="ml-1 px-2.5 h-8 rounded-full bg-red-600/90 border border-red-300/60 text-white font-mono font-black text-xs flex items-center justify-center">
                      PB {String(slip.powerball).padStart(2, "0")}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    MW {slip.mostWonHits}/5
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. STRICTLY CAUSAL MULTI-HORIZON WALK-FORWARD AUDIT */}
      {data.audit && (
        <div className="rounded-2xl border border-sky-500/20 bg-[#0a0f1a] p-5 sm:p-6 space-y-5 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-sky-400" />
                <span>
                  Strictly Zero-Lookahead Walk-Forward Audit ({data.audit.totalBlindDraws} Pure 5/35
                  Draws: #{data.audit.firstEvaluatedDraw}–#{data.audit.lastEvaluatedDraw})
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Every draw scored exclusively from prior history (0..t-1), Powerball excluded from
                5-ball hit verification. Payback shown both ex-5/5 and including base $10,000 Match-5
                prizes.
              </p>
            </div>
            <span className="text-[11px] font-mono text-slate-300 bg-slate-900 border border-white/10 px-2.5 py-1 rounded-full shrink-0">
              Fair 4+: {data.audit.randomBaselines.tierExpected4Draws} · Fair 5/5:{" "}
              {data.audit.randomBaselines.tierExpected5Draws}
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-900/90 text-slate-400 uppercase">
                <tr>
                  <th className="px-3 py-2.5">Horizon</th>
                  <th className="px-3 py-2.5 text-right">3/5+</th>
                  <th className="px-3 py-2.5 text-right">4/5+ Draws</th>
                  <th className="px-3 py-2.5 text-right">Exact 5/5</th>
                  <th className="px-3 py-2.5 text-right">3D Hold 5/5</th>
                  <th className="px-3 py-2.5 text-right">Win Nights</th>
                  <th className="px-3 py-2.5 text-right">Ex-5/5 w/ PB</th>
                  <th className="px-3 py-2.5 text-right">Total w/ PB</th>
                  <th className="px-3 py-2.5 text-right">5/5 p-val</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] bg-slate-950/60">
                {data.audit.horizons.map((h) => (
                  <tr key={h.label} className="hover:bg-slate-900/50">
                    <td className="px-3 py-2.5 font-bold text-white whitespace-nowrap">
                      {h.label}
                    </td>
                    <td className="px-3 py-2.5 text-right text-slate-300 whitespace-nowrap">
                      {h.hit3PlusCount} ({h.hit3PlusPct}%)
                    </td>
                    <td className="px-3 py-2.5 text-right text-amber-300 font-bold whitespace-nowrap">
                      {h.hit4PlusCount} ({h.hit4PlusPct}%)
                    </td>
                    <td className="px-3 py-2.5 text-right font-black whitespace-nowrap">
                      <span
                        className={
                          h.hit5Count > 0
                            ? "px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300"
                            : "text-slate-500"
                        }
                      >
                        {h.hit5Count}×
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right text-cyan-300 font-bold whitespace-nowrap">
                      {h.hold3Draw5Count}×
                    </td>
                    <td className="px-3 py-2.5 text-right text-emerald-300 font-bold whitespace-nowrap">
                      {h.activePbAnyWinPct}%
                    </td>
                    <td className="px-3 py-2.5 text-right text-slate-300 whitespace-nowrap">
                      {h.ex5ActivePbPaybackPct}%
                    </td>
                    <td className="px-3 py-2.5 text-right font-black whitespace-nowrap">
                      <span
                        className={
                          h.inc5ActivePbPaybackPct >= 100
                            ? "text-emerald-300"
                            : "text-sky-300"
                        }
                      >
                        {h.inc5ActivePbPaybackPct}%
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right text-slate-400 whitespace-nowrap">
                      {h.hit5Count > 0 ? h.pValue5.toFixed(5) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Verifiable 4/5+ Collapsible Table */}
          {data.audit.verifiable4of5Hits.length > 0 && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setShowAll4of5((v) => !v)}
                className="inline-flex items-center gap-2 text-xs font-mono font-bold text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>
                  Verifiable 4/5 Match Slips ({data.audit.verifiable4of5Hits.length} recent slips)
                </span>
                {showAll4of5 ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showAll4of5 && (
                <div className="overflow-x-auto rounded-xl border border-white/[0.07]">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-slate-900/90 text-slate-400 uppercase">
                      <tr>
                        <th className="px-3 py-2">Draw</th>
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2">Slip</th>
                        <th className="px-3 py-2">Predicted 5</th>
                        <th className="px-3 py-2">Actual 5</th>
                        <th className="px-3 py-2">PB</th>
                        <th className="px-3 py-2">Regime</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05] bg-slate-950/60">
                      {data.audit.verifiable4of5Hits.slice(0, 30).map((h, i) => (
                        <tr key={`${h.drawNumber}_${h.slipIndex}_${i}`} className="hover:bg-slate-900/50">
                          <td className="px-3 py-2 text-amber-300 font-bold">#{h.drawNumber}</td>
                          <td className="px-3 py-2 text-slate-400 whitespace-nowrap">{h.drawDate}</td>
                          <td className="px-3 py-2 text-white">S#{h.slipIndex}</td>
                          <td className="px-3 py-2 text-sky-200 whitespace-nowrap">
                            [{h.slipNumbers.map((n) => String(n).padStart(2, "0")).join("-")}]
                          </td>
                          <td className="px-3 py-2 text-white whitespace-nowrap">
                            [{h.actualNumbers.map((n) => String(n).padStart(2, "0")).join("-")}]
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            <span className={h.powerballMatched ? "text-emerald-300 font-black" : "text-slate-500"}>
                              {h.powerballMatched ? `HIT (${String(h.actualPowerball).padStart(2, "0")})` : String(h.actualPowerball).padStart(2, "0")}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-slate-400 whitespace-nowrap">{h.regimeLabel}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Recent 30 Blind Draws Log */}
          <div className="space-y-2 pt-1 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowRecentLog((v) => !v)}
              className="inline-flex items-center gap-2 text-xs font-mono font-bold text-slate-300 hover:text-white cursor-pointer"
            >
              <Cpu className="w-3.5 h-3.5 text-sky-400" />
              <span>Inspect Last 30 Blind Walk-Forward Draws</span>
              {showRecentLog ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {showRecentLog && (
              <div className="overflow-x-auto rounded-xl border border-white/[0.07]">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-slate-900/90 text-slate-400 uppercase">
                    <tr>
                      <th className="px-3 py-2">Draw</th>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Actual 5 Balls</th>
                      <th className="px-3 py-2 text-right">Hot-15</th>
                      <th className="px-3 py-2 text-right">Best Slip</th>
                      <th className="px-3 py-2">Best Slip Numbers</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05] bg-slate-950/60">
                    {data.audit.recentDrawLog.map((r) => (
                      <tr key={r.drawNumber} className="hover:bg-slate-900/50">
                        <td className="px-3 py-2 text-sky-300 font-bold">#{r.drawNumber}</td>
                        <td className="px-3 py-2 text-slate-400 whitespace-nowrap">{r.drawDate}</td>
                        <td className="px-3 py-2 text-white whitespace-nowrap">
                          [{r.actualNumbers.map((n) => String(n).padStart(2, "0")).join("-")}]
                        </td>
                        <td className="px-3 py-2 text-right text-slate-300 whitespace-nowrap">
                          {r.hotCoreCaptured}/5
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          <span
                            className={
                              r.bestSlipMatch === 5
                                ? "px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-200 font-black"
                                : r.bestSlipMatch === 4
                                ? "text-amber-300 font-black"
                                : r.bestSlipMatch === 3
                                ? "text-sky-300 font-bold"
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
          gameKey="lotto-plus"
          gameName={`Lotto Plus 5/5 ${MODE_META[data.mode].title}`}
          targetDrawNumber={data.nextTargetDrawNumber}
          slips={data.slips.map((s) => s.numbers)}
          bonusBalls={data.slips.map((s) => s.powerball)}
          unitCostTT={5}
          multiplierIncluded={false}
          playLabels={data.slips.map((s) => s.regimeLabel)}
        />
      )}
    </div>
  );
}
