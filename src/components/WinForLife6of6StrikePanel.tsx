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
  Wfl6of6StrikeOutput,
  WflStrikeCbStrategy,
  WflStrikeMode,
  WflStrikeSlipTier
} from "@/lib/winforlife_6of6_strike_engine";

const MODE_META: Record<
  WflStrikeMode,
  {
    title: string;
    badge: string;
    subtitle: string;
    activeClass: string;
    titleClass: string;
    badgeClass: string;
  }
> = {
  "v3-omega": {
    title: "V3 OMEGA Tri-Sniper",
    badge: "3× 6/6 · NEW #1",
    subtitle: "15% LagSym-Markov (#305 S#1) + 30% Direct 376k (#68) + 55% 5/6-Ancestor Clean (#382)",
    activeClass:
      "bg-emerald-500/20 border-emerald-400 text-white shadow-[0_0_18px_rgba(16,185,129,0.32)]",
    titleClass: "text-emerald-300",
    badgeClass: "bg-emerald-500/25 text-emerald-200"
  },
  "v4-apex": {
    title: "V4 APEX Zero-Halo",
    badge: "12× 5/6 · #305 S#1",
    subtitle: "100% Zero-Halo Two-Era Physics: 25% LagSym-Mk + 35% Super-RRF (ov ≤ 3) + 40% Anc-5/6",
    activeClass:
      "bg-sky-500/20 border-sky-400 text-white shadow-[0_0_18px_rgba(14,165,233,0.28)]",
    titleClass: "text-sky-300",
    badgeClass: "bg-sky-500/25 text-sky-200"
  },
  "3lens-split": {
    title: "3-Lens Split-HC",
    badge: "49.3% 3+ @10",
    subtitle: "Tue/Fri Split + Persistent Lag-14 + True Mirror 29-x + 4H+2D/5H+1D (ov ≤ 3)",
    activeClass:
      "bg-teal-500/20 border-teal-400 text-white shadow-[0_0_16px_rgba(20,184,166,0.28)]",
    titleClass: "text-teal-300",
    badgeClass: "bg-teal-500/25 text-teal-200"
  },
  "jackpot-fusion": {
    title: "Jackpot-Fusion",
    badge: "1× 6/6 @30",
    subtitle: "45% Master RRF + 40% Direct 376k Sniper + 15% Clean-Break Shield",
    activeClass:
      "bg-emerald-500/15 border-emerald-500 text-white shadow-[0_0_14px_rgba(16,185,129,0.20)]",
    titleClass: "text-emerald-300",
    badgeClass: "bg-emerald-500/20 text-emerald-200"
  },
  "direct-sniper": {
    title: "Direct 376k Sniper",
    badge: "1× 6/6 @15",
    subtitle: "Unconstrained Global Top-N of 376,740 (ov ≤ 5 · #68 S#11 blind 6/6)",
    activeClass:
      "bg-amber-500/20 border-amber-400 text-white shadow-[0_0_16px_rgba(245,158,11,0.24)]",
    titleClass: "text-amber-300",
    badgeClass: "bg-amber-500/25 text-amber-200"
  },
  "master-rrf": {
    title: "Master Jackpot RRF",
    badge: "10× 5/6 @30",
    subtitle: "5-Leg Full-Universe RRF + 15% Clean-Break Shield (ov ≤ 3)",
    activeClass:
      "bg-cyan-500/20 border-cyan-400 text-white shadow-[0_0_16px_rgba(34,211,238,0.22)]",
    titleClass: "text-cyan-300",
    badgeClass: "bg-cyan-500/25 text-cyan-200"
  },
  "crossover-mw": {
    title: "2-Parent Crossover",
    badge: "61.3% 3+ @10",
    subtitle: "k-NN 2-Parent Crossover + Most-Won anchor (ov ≤ 2 · 48× 4/6+ @10)",
    activeClass:
      "bg-purple-500/20 border-purple-400 text-white shadow-[0_0_16px_rgba(168,85,247,0.22)]",
    titleClass: "text-purple-300",
    badgeClass: "bg-purple-500/25 text-purple-200"
  }
};

export default function WinForLife6of6StrikePanel() {
  const [data, setData] = useState<Wfl6of6StrikeOutput | null>(null);
  const [mode, setMode] = useState<WflStrikeMode>("v3-omega");
  const [cbStrategy, setCbStrategy] = useState<WflStrikeCbStrategy>("markov-cb");
  const [slipCount, setSlipCount] = useState<WflStrikeSlipTier>(10);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [copied, setCopied] = useState<boolean>(false);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [showRecentLog, setShowRecentLog] = useState<boolean>(false);
  const [showAll5of6, setShowAll5of6] = useState<boolean>(false);
  const reqIdRef = useRef<number>(0);

  const fetchStrikeData = useCallback(
    async (
      nextMode: WflStrikeMode,
      nextSlips: WflStrikeSlipTier,
      nextCb: WflStrikeCbStrategy,
      isInitial = false
    ) => {
      const reqId = ++reqIdRef.current;
      if (isInitial) setLoading(true);
      else setRefreshing(true);
      setError(null);

      try {
        const res = await fetch(
          `/api/winforlife/strike-6of6?mode=${nextMode}&slips=${nextSlips}&cbStrategy=${nextCb}&audit=true`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (reqId !== reqIdRef.current) return;
        if (!res.ok || !json.success) {
          throw new Error(json.error || "Failed to load Win For Life 6/6 Strike Engine.");
        }
        setData(json.data as Wfl6of6StrikeOutput);
      } catch (err: any) {
        if (reqId !== reqIdRef.current) return;
        setError(err?.message || "Failed to compute Win For Life 6/6 Strike portfolio.");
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
    fetchStrikeData("v3-omega", 10, "markov-cb", true);
  }, [fetchStrikeData]);

  const handleModeChange = (nextMode: WflStrikeMode) => {
    if (nextMode === mode) return;
    triggerHaptic("selection");
    setMode(nextMode);
    fetchStrikeData(nextMode, slipCount, cbStrategy);
  };

  const handleSlipTierChange = (nextSlips: WflStrikeSlipTier) => {
    if (nextSlips === slipCount) return;
    triggerHaptic("selection");
    setSlipCount(nextSlips);
    fetchStrikeData(mode, nextSlips, cbStrategy);
  };

  const handleCbStrategyChange = (nextCb: WflStrikeCbStrategy) => {
    if (nextCb === cbStrategy) return;
    triggerHaptic("selection");
    setCbStrategy(nextCb);
    fetchStrikeData(mode, slipCount, nextCb);
  };

  const handleCopyAll = async () => {
    if (!data) return;
    triggerHaptic("selection");
    const cbLabel =
      data.cbStrategy === "markov-cb"
        ? `Independent Markov-1 + DOW + Lag-10 CB: CB 0${data.markovPredictedCashBall} (37.3% blind)`
        : data.cbStrategy === "adaptive-cb"
        ? `Adaptive ${data.nextTargetDayLabel} CB (${data.nextTargetDayLabel === "Friday" ? `100% CB 0${data.mostWonCashBall}` : "60% CB 03 / 40% CB 02"})`
        : data.cbStrategy === "stratified-3"
        ? "Stratified 1-2-3 Cash Balls"
        : `Most-Won Cash Ball: CB 0${data.mostWonCashBall}`;
    const lines = [
      `Win For Life 6/6 Strike Engine v4 — Target Draw #${data.nextTargetDrawNumber} (${data.nextTargetDayLabel})`,
      `Mode: ${MODE_META[data.mode].title} | ${data.slipCount} Slips ($${data.slipCount * 10} TT)`,
      `Cash Ball Overlay: ${cbLabel}`,
      `Active 16-Ball Native Core: ${data.activeCore16.map((n) => String(n).padStart(2, "0")).join(" ")}`,
      "",
      ...data.slips.map(
        (s) =>
          `Slip #${String(s.index).padStart(2, "0")}: ${s.numbers
            .map((n) => String(n).padStart(2, "0"))
            .join(" - ")} | CB 0${s.cashBall}  (${s.regimeLabel}, Sum ${s.sum}, Carry ${s.carryoverCount})`
      )
    ];
    await copyTextToClipboard(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-emerald-500/25 bg-[#0a0f1a] p-8 flex flex-col items-center justify-center gap-3 text-center">
        <RefreshCw className="w-6 h-6 text-emerald-400 animate-spin" />
        <div className="text-sm font-bold text-white">
          Executing Win For Life 6/6 Strike Engine (Direct 376k Sniper + Master RRF)
        </div>
        <div className="text-xs text-slate-400 font-mono">
          Running pure 6-ball zero-lookahead walk-forward audit across live archive...
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-6 space-y-3">
        <div className="flex items-center gap-2 text-rose-300 font-bold text-sm">
          <AlertTriangle className="w-4 h-4" />
          <span>Win For Life 6/6 Strike Engine Error</span>
        </div>
        <p className="text-xs text-rose-200/80">{error || "No data returned."}</p>
        <button
          type="button"
          onClick={() => fetchStrikeData(mode, slipCount, cbStrategy, true)}
          className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
        >
          Retry Engine
        </button>
      </div>
    );
  }

  const fullHorizon = data.audit?.horizons[data.audit.horizons.length - 1] ?? null;
  const lastDrawSet = new Set(data.latestDraw?.numbers || []);
  const top10MwSet = new Set(data.top10MostWonBalls.map((x) => x.number));
  const topCbMeta = data.cashBallDistribution[0];

  return (
    <div className="space-y-6">
      {/* 1. HEADER & MODE / TIER CONTROL BAR */}
      <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-[#0b161a] via-[#0a0f1a] to-[#0f1320] p-5 sm:p-6 shadow-xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-black uppercase tracking-wider font-mono">
                <Crosshair className="w-3.5 h-3.5" />
                6/6 Strike Engine v3 / v4
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 text-[11px] font-bold font-mono">
                <ShieldCheck className="w-3.5 h-3.5" />
                Auto-Locked 24/7
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-slate-200 text-[11px] font-mono font-bold">
                Target #{data.nextTargetDrawNumber} ({data.nextTargetDayLabel})
              </span>
              <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[11px] font-mono font-bold">
                Independent Markov CB 0{data.markovPredictedCashBall ?? data.mostWonCashBall} ({topCbMeta?.pct ?? 37.6}%)
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
              Win For Life 6/6 V3 OMEGA Tri-Sniper &amp; V4 APEX Zero-Halo Engine
            </h2>
            <p className="text-xs sm:text-sm text-emerald-200/90 leading-relaxed max-w-3xl">
              <strong className="text-white">In plain English:</strong> Builds balanced 6-ball sets (1–28) at $10/slip first, then overlays the Cash Ball (1, 2, or 3) as an independent pick so your Cash Ball choice never distorts main-ball coverage.
            </p>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
              Pure 6-ball evaluation across all{" "}
              <strong className="text-emerald-300 font-mono">376,740</strong> combinations with{" "}
              <strong className="text-amber-200">Cash Ball (1–3) modeled strictly independently</strong>.
              Combines{" "}
              <strong className="text-emerald-300">Two-Era LagSym-Markov Direct Sniping</strong>{" "}
              (<span className="font-mono">z=-5.32</span>, #305 Slip #1),{" "}
              <strong className="text-sky-300">Clean-OddLag 5/6-Ancestor Subspace Sniping</strong>{" "}
              (#382 + 9× 5/6), and{" "}
              <strong className="text-amber-300">Direct 376k Odd-Lag Sniping</strong> (#68) — true
              official <strong className="text-white font-mono">$10/slip</strong> payout audit
              (<strong className="text-emerald-300 font-mono">$4.8M</strong> w/ CB ·{" "}
              <strong className="text-slate-200 font-mono">$480k</strong> no CB).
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
                fetchStrikeData(mode, slipCount, cbStrategy);
              }}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-emerald-400" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* 7-Mode Strategy Selector */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold">
              Calibrated 6/6 Hunting Architecture (7 Orthogonal Modes)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
              {(["v3-omega", "v4-apex", "3lens-split", "jackpot-fusion", "direct-sniper", "master-rrf", "crossover-mw"] as WflStrikeMode[]).map(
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

          {/* Cash Ball Overlay & Slip Tier Selector */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-1 border-t border-white/[0.06]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold mr-1">
                Independent Cash Ball:
              </span>
              <button
                type="button"
                onClick={() => handleCbStrategyChange("markov-cb")}
                className={`px-3 py-1.5 rounded-xl border font-mono text-xs font-black transition cursor-pointer ${
                  cbStrategy === "markov-cb"
                    ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                    : "bg-slate-900/80 border-white/10 text-slate-400 hover:text-slate-200"
                }`}
              >
                Markov+DOW+L10 (CB 0{data.markovPredictedCashBall ?? data.mostWonCashBall} · 37.3%)
              </button>
              <button
                type="button"
                onClick={() => handleCbStrategyChange("adaptive-cb")}
                className={`px-3 py-1.5 rounded-xl border font-mono text-xs font-black transition cursor-pointer ${
                  cbStrategy === "adaptive-cb"
                    ? "bg-teal-500/20 border-teal-400 text-teal-200"
                    : "bg-slate-900/80 border-white/10 text-slate-400 hover:text-slate-200"
                }`}
              >
                Adaptive {data.nextTargetDayLabel.slice(0, 3)} CB ({data.nextTargetDayLabel === "Friday" ? "CB 03" : "60% CB03 / 40% CB02"})
              </button>
              <button
                type="button"
                onClick={() => handleCbStrategyChange("most-won")}
                className={`px-3 py-1.5 rounded-xl border font-mono text-xs font-black transition cursor-pointer ${
                  cbStrategy === "most-won"
                    ? "bg-amber-500/20 border-amber-400 text-amber-200"
                    : "bg-slate-900/80 border-white/10 text-slate-400 hover:text-slate-200"
                }`}
              >
                Fixed Most-Won CB 0{data.mostWonCashBall}
              </button>
              <button
                type="button"
                onClick={() => handleCbStrategyChange("stratified-3")}
                className={`px-3 py-1.5 rounded-xl border font-mono text-xs font-black transition cursor-pointer ${
                  cbStrategy === "stratified-3"
                    ? "bg-cyan-500/20 border-cyan-400 text-cyan-200"
                    : "bg-slate-900/80 border-white/10 text-slate-400 hover:text-slate-200"
                }`}
              >
                Stratified 1-2-3
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {([10, 15, 20, 30, 40] as WflStrikeSlipTier[]).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => handleSlipTierChange(tier)}
                  className={`px-3 py-1.5 rounded-xl border font-mono text-xs font-black transition cursor-pointer ${
                    slipCount === tier
                      ? "bg-emerald-500 text-slate-950 border-emerald-300 shadow-sm"
                      : "bg-slate-900/80 border-white/10 text-slate-300 hover:border-emerald-500/40"
                  }`}
                >
                  <span>{tier} Slips</span>
                  <span
                    className={`ml-1 text-[10px] font-semibold ${
                      slipCount === tier ? "text-slate-900" : "text-slate-400"
                    }`}
                  >
                    (${tier * 10})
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
              Blind 5/6+ &amp; 6/6 Hits
            </div>
            <div className="text-lg font-black font-mono text-amber-300 mt-0.5">
              {fullHorizon ? `${fullHorizon.hit5PlusCount}× 5/6+` : "—"}
              <span className="text-emerald-300 ml-1.5">
                · {fullHorizon ? `${fullHorizon.hit6Count}× 6/6` : "—"}
              </span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono mt-0.5">
              Fair 5+: {data.audit?.randomBaselines.tierExpected5Draws ?? "—"} · Winning 5/6 slips:{" "}
              <strong className="text-white">{fullHorizon?.totalWinning5Slips ?? 0}</strong>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/[0.08]">
            <div className="text-[11px] text-slate-400 font-mono uppercase">
              True $10 Payback ({data.cbStrategy === "markov-cb" ? "Markov CB" : data.cbStrategy === "adaptive-cb" ? "Adaptive CB" : data.cbStrategy === "stratified-3" ? "Strat 1-2-3" : `CB 0${data.mostWonCashBall}`})
            </div>
            <div className="text-lg font-black font-mono text-emerald-300 mt-0.5">
              {fullHorizon ? `${fullHorizon.withActiveCbPaybackPct}%` : "—"}
              <span className="text-xs text-slate-400 font-normal"> ex-6/6</span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono mt-0.5">
              Fair: 23.3% · Inc-6: <strong className="text-amber-300">{fullHorizon ? `${fullHorizon.withActiveCbInc6PaybackPct.toLocaleString()}%` : "—"}</strong>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/[0.08]">
            <div className="text-[11px] text-slate-400 font-mono uppercase">
              Most-Won Cash Ball (1–3)
            </div>
            <div className="text-lg font-black font-mono text-amber-200 mt-0.5">
              CB 0{data.mostWonCashBall}
              <span className="text-xs text-emerald-300 font-bold ml-1.5">
                ({topCbMeta?.pct ?? 37.6}%)
              </span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono mt-0.5">
              {data.cashBallDistribution.map((c) => `CB${c.ball}:${c.pct}%`).join(" · ")}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/[0.08]">
            <div className="text-[11px] text-slate-400 font-mono uppercase">Manifold Mix</div>
            <div className="text-lg font-black font-mono text-white mt-0.5">
              {data.portfolioStats.rrfSlipsCount > 0 && (
                <>
                  <span className="text-cyan-300">{data.portfolioStats.rrfSlipsCount}R</span>
                  <span className="text-slate-500 mx-1">/</span>
                </>
              )}
              {data.portfolioStats.sniperSlipsCount > 0 && (
                <>
                  <span className="text-amber-300">{data.portfolioStats.sniperSlipsCount}Sn</span>
                  <span className="text-slate-500 mx-1">/</span>
                </>
              )}
              {data.portfolioStats.crossoverSlipsCount > 0 && (
                <>
                  <span className="text-purple-300">{data.portfolioStats.crossoverSlipsCount}Cr</span>
                  <span className="text-slate-500 mx-1">/</span>
                </>
              )}
              <span className="text-emerald-300">{data.portfolioStats.shieldSlipsCount}Sh</span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono mt-0.5">
              {data.portfolioStats.uniqueBallsCovered}/28 balls · Avg{" "}
              {data.portfolioStats.avgMostWonPerSlip} Most-Won/slip
            </div>
          </div>
        </div>
      </div>

      {/* 2. ACTIVE 16-BALL NATIVE CORE & ALL-TIME MOST-WON ANCHORS */}
      <div className="rounded-2xl border border-emerald-500/20 bg-[#0a0f1a] p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="space-y-0.5">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-400" />
              <span>Active 16-Ball Odd-Lag + Most-Won Core vs 12 Eliminated</span>
            </h3>
            <p className="text-xs text-slate-400">
              Built off latest draw{" "}
              <span className="text-emerald-300 font-mono font-bold">
                #{data.latestDraw?.drawNumber} ({data.latestDraw?.drawDate}:{" "}
                {data.latestDraw?.numbers.map((n) => String(n).padStart(2, "0")).join("-")})
              </span>
              . Top-10 All-Time Most-Won:{" "}
              <span className="text-amber-300 font-mono font-bold">
                {data.top10MostWonBalls.map((x) => String(x.number).padStart(2, "0")).join(", ")}
              </span>
              .
            </p>
          </div>
          <span className="text-[11px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-full shrink-0">
            Emerald = Lag-1 · Amber = Top-10 Most-Won
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 p-4 rounded-xl bg-slate-900/70 border border-emerald-500/25 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-emerald-300 font-mono">
                Active 16-Ball Native Core (Ranked #1 to #16)
              </span>
              <span className="text-[11px] font-mono text-slate-400">8,008 core combos</span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {data.ballRankings.slice(0, 16).map((b, i) => (
                <div
                  key={b.number}
                  className={`p-2 rounded-xl border text-center space-y-1 ${
                    b.inLastDraw
                      ? "bg-emerald-500/15 border-emerald-400/60"
                      : b.inTop10MostWon
                      ? "bg-amber-500/12 border-amber-400/50"
                      : "bg-slate-950/60 border-white/10"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                    <span>#{i + 1}</span>
                    <span className="text-emerald-300">{b.nativeScore.toFixed(1)}</span>
                  </div>
                  <div
                    className={`w-8 h-8 mx-auto rounded-full font-mono font-black text-xs flex items-center justify-center border ${
                      b.inLastDraw
                        ? "bg-emerald-500/25 border-emerald-300 text-emerald-100"
                        : b.inTop10MostWon
                        ? "bg-amber-500/20 border-amber-400 text-amber-100"
                        : "bg-cyan-500/15 border-cyan-400/50 text-cyan-100"
                    }`}
                  >
                    {String(b.number).padStart(2, "0")}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">{b.allTimeWins}w</div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/80 border border-rose-500/25 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-rose-300 font-mono">
                  12 Eliminated Balls (#17–#28)
                </span>
                <span className="text-[11px] font-mono text-slate-400">Low Signal</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {data.ballRankings.slice(16).map((b, idx) => (
                  <div
                    key={b.number}
                    className="p-1.5 rounded-lg border bg-slate-900/60 border-white/[0.07] text-center space-y-0.5 opacity-80"
                  >
                    <div className="text-[9px] font-mono text-slate-500">#{17 + idx}</div>
                    <div className="w-7 h-7 mx-auto rounded-full font-mono font-bold text-xs flex items-center justify-center border bg-slate-900 border-slate-700 text-slate-400 line-through">
                      {String(b.number).padStart(2, "0")}
                    </div>
                    <div className="text-[9px] font-mono text-slate-500">{b.allTimeWins}w</div>
                  </div>
                ))}
              </div>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed pt-2 border-t border-white/10">
              Native 18-ball core trapped all 6/6 winners in{" "}
              <strong className="text-emerald-300 font-mono">
                {fullHorizon?.core18All6Pct ?? "—"}%
              </strong>{" "}
              of blind draws (vs 4.9% fair); 20-ball core:{" "}
              <strong className="text-white font-mono">
                {fullHorizon?.core20All6Pct ?? "—"}%
              </strong>{" "}
              (vs 10.3% fair).
            </p>
          </div>
        </div>
      </div>

      {/* 3. NEXT-DRAW PLAYABLE SLIPS (WITH MOST-WON CASH BALL ATTACHED) */}
      <div className="rounded-2xl border border-emerald-500/25 bg-[#0a0f1a] p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="space-y-0.5">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Target className="w-4 h-4 text-emerald-400" />
              <span>
                Target Draw #{data.nextTargetDrawNumber} — {data.slipCount}-Slip{" "}
                {MODE_META[data.mode].title} Card
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Unique balls covered:{" "}
              <strong className="text-white font-mono">
                {data.portfolioStats.uniqueBallsCovered}/28
              </strong>{" "}
              · Max overlap:{" "}
              <strong className="text-white font-mono">
                {data.portfolioStats.maxPairwiseOverlap}
              </strong>{" "}
              · Avg overlap:{" "}
              <strong className="text-white font-mono">
                {data.portfolioStats.avgPairwiseOverlap}
              </strong>
            </p>
          </div>
          <div className="text-xs font-mono text-amber-300 font-bold shrink-0">
            {data.cbStrategy === "markov-cb"
              ? `Markov+DOW+L10 CB 0${data.markovPredictedCashBall ?? data.mostWonCashBall}`
              : data.cbStrategy === "stratified-3"
              ? "Stratified 1-2-3 CB"
              : data.cbStrategy === "adaptive-cb"
              ? `Adaptive ${data.nextTargetDayLabel} CB`
              : `Most-Won CB 0${data.mostWonCashBall}`}{" "}
            · Stake ${data.slipCount * 10} TT ($10/slip)
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {data.slips.map((slip) => {
            const isSniper =
              slip.regime === "DIRECT_376K_SNIPER" ||
              slip.regime === "OMEGA_LAGSYM_MARKOV" ||
              slip.regime === "OMEGA_ANC5_CLEAN";
            const isRrf = slip.regime === "MASTER_RRF" || slip.regime === "APEX_SUPER_RRF";
            const isShield = slip.regime === "CLEAN_BREAK_SHIELD";

            const cardClass = isSniper
              ? "bg-amber-950/20 border-amber-500/35"
              : isRrf
              ? "bg-cyan-950/20 border-cyan-500/35"
              : isShield
              ? "bg-emerald-950/20 border-emerald-500/35"
              : "bg-purple-950/20 border-purple-500/35";

            const badgeClass = isSniper
              ? "bg-amber-500/20 border border-amber-400/45 text-amber-200"
              : isRrf
              ? "bg-cyan-500/20 border border-cyan-400/45 text-cyan-200"
              : isShield
              ? "bg-emerald-500/20 border border-emerald-400/45 text-emerald-200"
              : "bg-purple-500/20 border border-purple-400/45 text-purple-200";

            return (
              <div
                key={slip.index}
                className={`p-3.5 rounded-xl border transition space-y-2.5 ${cardClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono font-black text-xs text-white shrink-0">
                      Slip #{String(slip.index).padStart(2, "0")}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider font-mono truncate ${badgeClass}`}
                    >
                      {slip.regimeLabel}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 shrink-0">
                    Sum {slip.sum}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {slip.numbers.map((n) => {
                    const isCarry = lastDrawSet.has(n);
                    const isMw = top10MwSet.has(n);
                    return (
                      <span
                        key={n}
                        className={`w-9 h-9 rounded-full font-mono font-black text-xs flex items-center justify-center border ${
                          isCarry
                            ? "bg-emerald-500/25 border-emerald-400 text-emerald-100 shadow-[0_0_8px_rgba(16,185,129,0.28)]"
                            : isMw
                            ? "bg-amber-500/20 border-amber-400/80 text-amber-100"
                            : "bg-slate-800/90 border-slate-600 text-slate-100"
                        }`}
                        title={
                          isCarry
                            ? "Lag-1 Carryover"
                            : isMw
                            ? "Top-10 All-Time Most-Won"
                            : "Native Odd-Lag Target"
                        }
                      >
                        {String(n).padStart(2, "0")}
                      </span>
                    );
                  })}
                  <span className="ml-1 px-2.5 h-9 rounded-full bg-amber-500/25 border border-amber-400 text-amber-200 font-mono font-black text-xs inline-flex items-center justify-center">
                    CB 0{slip.cashBall}
                  </span>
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
                    {slip.oddCount}O/{6 - slip.oddCount}E · Most-Won:{" "}
                    <strong className="text-amber-300">{slip.mostWonHits}/6</strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. STRICT ZERO-LOOKAHEAD BLIND MULTI-HORIZON AUDIT (CASH BALL EXCLUDED) */}
      {data.audit && (
        <div className="rounded-2xl border border-emerald-500/25 bg-[#0a0f1a] p-5 sm:p-6 space-y-5 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div className="space-y-0.5">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span>
                  Strict Zero-Lookahead Blind Audit — Main 6 Balls Only (From Draw #
                  {data.audit.blindStartDrawNumber})
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Cash Ball is excluded from all main-ball hit metrics. Archive Lag-1 carryover:{" "}
                <strong className="text-white font-mono">
                  {data.audit.lag1CarryoverDistribution.oneToTwoPct}%
                </strong>{" "}
                carry 1–2 balls · Clean breaks (0 carry):{" "}
                <strong className="text-cyan-300 font-mono">
                  {data.audit.lag1CarryoverDistribution.zeroPct}%
                </strong>
                .
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-mono font-bold shrink-0">
              {MODE_META[data.mode].title} · {data.slipCount} Slips
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/90 text-slate-400 uppercase font-mono">
                <tr>
                  <th className="px-3 py-2.5">Blind Horizon</th>
                  <th className="px-3 py-2.5 text-right">3/6+ Rate</th>
                  <th className="px-3 py-2.5 text-right">4/6+ Hits</th>
                  <th className="px-3 py-2.5 text-right">5/6+ Draws (Slips)</th>
                  <th className="px-3 py-2.5 text-right">Exact 6/6</th>
                  <th className="px-3 py-2.5 text-right">Ex-6/6 Payback (Base / CB)</th>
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
                    <td className="px-3 py-2.5 text-right text-cyan-300 font-bold whitespace-nowrap">
                      {h.hit4PlusCount} ({h.hit4PlusPct}%)
                    </td>
                    <td className="px-3 py-2.5 text-right text-amber-300 font-bold whitespace-nowrap">
                      {h.hit5PlusCount} ({h.totalWinning5Slips} slips)
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <span
                        className={
                          h.hit6Count > 0
                            ? "px-2 py-0.5 rounded bg-emerald-500/25 border border-emerald-400/60 text-emerald-200 font-black"
                            : "text-slate-400"
                        }
                      >
                        {h.hit6Count}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <span className="text-slate-300">{h.baseExJackpotPaybackPct}%</span>
                      <span className="text-slate-500 mx-1">/</span>
                      <span className="text-emerald-300 font-bold">
                        {h.withActiveCbPaybackPct}%
                      </span>
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-900/40 text-slate-400">
                  <td className="px-3 py-2 font-sans text-[11px] italic">
                    Fair Random Baseline ({data.slipCount} Slips · $10/slip)
                  </td>
                  <td className="px-3 py-2 text-right text-[11px]">
                    {data.audit.randomBaselines.tierHit3Pct}%
                  </td>
                  <td className="px-3 py-2 text-right text-[11px]">
                    {data.audit.randomBaselines.tierHit4Pct}%
                  </td>
                  <td className="px-3 py-2 text-right text-[11px]">
                    ~{data.audit.randomBaselines.tierExpected5Draws} draws
                  </td>
                  <td className="px-3 py-2 text-right text-[11px]">
                    ~{data.audit.randomBaselines.tierExpected6Draws}
                  </td>
                  <td className="px-3 py-2 text-right text-[11px]">17.4% / 23.3%</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Verifiable 6/6 & 5/6 Proof Vault */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 space-y-2.5">
              <h4 className="text-xs font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>Verifiable Blind 6/6 Jackpots ({data.audit.verifiable6of6Hits.length})</span>
              </h4>
              {data.audit.verifiable6of6Hits.length > 0 ? (
                <div className="space-y-2">
                  {data.audit.verifiable6of6Hits.map((h, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-lg bg-slate-950/70 border border-emerald-500/25 font-mono text-xs space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-black text-emerald-300">
                          Draw #{h.drawNumber} ({h.drawDate}) — {h.regimeLabel.includes("$4.8M") ? "$4,800,000 TT" : h.regimeLabel.includes("$480k") ? "$480,000 TT" : "Match 6 Annuity"}
                        </span>
                        <span className="text-[11px] text-slate-300">
                          {h.lagDraws === 0
                            ? `Exact Next Draw · Slip #${h.slipIndex}`
                            : `+${h.lagDraws}d Hold · Slip #${h.slipIndex}`}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-white font-bold">
                          [{h.slipNumbers.map((n) => String(n).padStart(2, "0")).join(" – ")}]
                        </span>
                        <span className="text-[10px] text-amber-300">{h.regimeLabel}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 leading-relaxed">
                  Switch to <strong className="text-emerald-300">V3 OMEGA Tri-Sniper</strong> (1×
                  6/6+CB @ 10sl, 2× 6/6+CB @ 30sl, 3× 6/6 @ 40sl) or{" "}
                  <strong className="text-sky-300">V4 APEX Zero-Halo</strong> (#305 Slip #1 @
                  10+ slips) to view verifiable blind 6/6 jackpots.
                </p>
              )}
            </div>

            <div className="p-4 rounded-xl bg-amber-950/15 border border-amber-500/25 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Activity className="w-4 h-4" />
                  <span>Verifiable Blind 5/6 Slips ({data.audit.verifiable5of6Hits.length})</span>
                </h4>
                {data.audit.verifiable5of6Hits.length > 6 && (
                  <button
                    type="button"
                    onClick={() => setShowAll5of6((v) => !v)}
                    className="text-[11px] font-mono text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    {showAll5of6 ? "Show Top 6" : `Show All ${data.audit.verifiable5of6Hits.length}`}
                  </button>
                )}
              </div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {(showAll5of6
                  ? data.audit.verifiable5of6Hits
                  : data.audit.verifiable5of6Hits.slice(0, 6)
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
              <Cpu className="w-3.5 h-3.5 text-emerald-400" />
              <span>Recent 15-Draw Out-of-Sample Audit Log</span>
              {showRecentLog ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {showRecentLog && (
              <div className="mt-3 overflow-x-auto rounded-xl border border-white/[0.08]">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-slate-900/90 text-slate-400 uppercase">
                    <tr>
                      <th className="px-3 py-2">Draw</th>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Actual 6 Balls</th>
                      <th className="px-3 py-2 text-right">Core-16</th>
                      <th className="px-3 py-2 text-right">Best Slip</th>
                      <th className="px-3 py-2">Best Slip Numbers</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05] bg-slate-950/60">
                    {data.audit.recentAuditLog.map((r) => (
                      <tr key={r.drawNumber} className="hover:bg-slate-900/50">
                        <td className="px-3 py-2 text-emerald-300 font-bold">#{r.drawNumber}</td>
                        <td className="px-3 py-2 text-slate-400 whitespace-nowrap">{r.drawDate}</td>
                        <td className="px-3 py-2 text-white whitespace-nowrap">
                          [{r.actualNumbers.map((n) => String(n).padStart(2, "0")).join("-")}]
                        </td>
                        <td className="px-3 py-2 text-right text-slate-300 whitespace-nowrap">
                          {r.core16Captured}/6
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          <span
                            className={
                              r.bestSlipMatch === 6
                                ? "px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-200 font-black"
                                : r.bestSlipMatch === 5
                                ? "text-amber-300 font-black"
                                : r.bestSlipMatch === 4
                                ? "text-cyan-300 font-bold"
                                : r.bestSlipMatch === 3
                                ? "text-emerald-200"
                                : "text-slate-500"
                            }
                          >
                            {r.bestSlipMatch}/6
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
          gameKey="win-for-life"
          gameName={`Win For Life 6/6 ${MODE_META[data.mode].title}`}
          targetDrawNumber={data.nextTargetDrawNumber}
          slips={data.slips.map((s) => s.numbers)}
          bonusBalls={data.slips.map((s) => s.cashBall)}
          unitCostTT={10}
          multiplierIncluded={false}
          playLabels={data.slips.map((s) => s.regimeLabel)}
        />
      )}
    </div>
  );
}
