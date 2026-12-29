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
  AlertTriangle,
  Binary
} from "lucide-react";
import BetSlipExportModal from "@/components/BetSlipExportModal";
import { triggerHaptic } from "@/lib/haptics";
import { copyTextToClipboard } from "@/lib/export_helpers";
import type {
  Pick4OmniBoxOutput,
  Pick4OmniMode,
  Pick4OmniSlipTier
} from "@/lib/pick4_4of4_omni_engine";

const MODE_META: Record<
  Pick4OmniMode,
  {
    title: string;
    badge: string;
    subtitle: string;
    activeClass: string;
    titleClass: string;
    badgeClass: string;
  }
> = {
  "omni-24w": {
    title: "OMNI-BOX 24-Way v3",
    badge: "Champion · 2.11× (101.4% @5)",
    subtitle: "Proven p=0.00041 (26/1,026 blind @5): CD-150 Bandit Steiner + 2:3:1 CarryWave + Stage-B Order",
    activeClass:
      "bg-purple-500/20 border-purple-400 text-white shadow-[0_0_16px_rgba(168,85,247,0.3)]",
    titleClass: "text-purple-300",
    badgeClass: "bg-purple-500/25 text-purple-200"
  },
  "dual-class": {
    title: "Dual-Class 24W+12W v3",
    badge: "p=0.00004 · 78.0% @20",
    subtitle: "Top-5 24-Way Sniper + 75% 24-Way & 25% 12-Way ($400) + Stage-B 4-Chamber Order",
    activeClass:
      "bg-amber-500/20 border-amber-400 text-white shadow-[0_0_16px_rgba(245,158,11,0.26)]",
    titleClass: "text-amber-300",
    badgeClass: "bg-amber-500/25 text-amber-200"
  },
  "carry-wave": {
    title: "2:3:1 CarryWave",
    badge: "69/1,026 @20",
    subtitle: "Pure Carryover-Stratified Wave (1ov/2ov/0ov Clean-Break, 3ov Suppressed) + Stage-B Order",
    activeClass:
      "bg-cyan-500/20 border-cyan-400 text-white shadow-[0_0_16px_rgba(34,211,238,0.24)]",
    titleClass: "text-cyan-300",
    badgeClass: "bg-cyan-500/25 text-cyan-200"
  },
  "bandit-steiner": {
    title: "Bandit Steiner Core",
    badge: "ov<=2 Anti-Cluster",
    subtitle: "5-Expert Online Hedge Bandit + ov<=2 Steiner Core + Stage-B 4-Chamber Order",
    activeClass:
      "bg-emerald-500/20 border-emerald-400 text-white shadow-[0_0_16px_rgba(16,185,129,0.24)]",
    titleClass: "text-emerald-300",
    badgeClass: "bg-emerald-500/25 text-emerald-200"
  },
  "3lens-dual": {
    title: "Dual-Class 24W+12W v3",
    badge: "Routed to Dual-Class",
    subtitle: "Legacy alias routed to proven CD-150 Dual-Class 24W+12W v3",
    activeClass:
      "bg-amber-500/20 border-amber-400 text-white",
    titleClass: "text-amber-300",
    badgeClass: "bg-amber-500/25 text-amber-200"
  }
};

const VISIBLE_PICK4_MODES: Pick4OmniMode[] = [
  "omni-24w",
  "dual-class",
  "carry-wave",
  "bandit-steiner"
];

const SLIP_TIERS: Pick4OmniSlipTier[] = [5, 10, 20, 30, 40, 60];

export default function Pick4OmniBoxPanel() {
  const [data, setData] = useState<Pick4OmniBoxOutput | null>(null);
  const [mode, setMode] = useState<Pick4OmniMode>("omni-24w");
  const [slipCount, setSlipCount] = useState<Pick4OmniSlipTier>(20);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [copiedAll, setCopiedAll] = useState<boolean>(false);
  const [copiedSlipIdx, setCopiedSlipIdx] = useState<number | null>(null);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [showAllHits, setShowAllHits] = useState<boolean>(false);
  const [showRecentLog, setShowRecentLog] = useState<boolean>(false);
  const reqIdRef = useRef<number>(0);

  const fetchOmniData = useCallback(
    async (
      nextMode: Pick4OmniMode,
      nextSlips: Pick4OmniSlipTier,
      isInitial = false
    ) => {
      const reqId = ++reqIdRef.current;
      if (isInitial) setLoading(true);
      else setRefreshing(true);
      setError(null);

      try {
        const res = await fetch(
          `/api/pick4/omni-box?mode=${nextMode}&slips=${nextSlips}&audit=true`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (reqId !== reqIdRef.current) return;
        if (!res.ok || !json.success) {
          throw new Error(json.error || "Failed to execute Pick 4 4/4 OMNI-BOX Engine.");
        }
        setData(json.data as Pick4OmniBoxOutput);
      } catch (err: any) {
        if (reqId !== reqIdRef.current) return;
        setError(err?.message || "Failed to compute Pick 4 OMNI-BOX portfolio.");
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
    fetchOmniData("omni-24w", 20, true);
  }, [fetchOmniData]);

  const handleModeChange = (nextMode: Pick4OmniMode) => {
    if (nextMode === mode) return;
    triggerHaptic("selection");
    setMode(nextMode);
    fetchOmniData(nextMode, slipCount);
  };

  const handleSlipTierChange = (nextSlips: Pick4OmniSlipTier) => {
    if (nextSlips === slipCount) return;
    triggerHaptic("selection");
    setSlipCount(nextSlips);
    fetchOmniData(mode, nextSlips);
  };

  const handleCopyAll = async () => {
    if (!data) return;
    triggerHaptic("selection");
    const lines = [
      `Pick 4 4/4 OMNI-BOX Engine (${data.engineVersion}) — Target Draw #${data.nextTargetDrawNumber} (${data.nextTargetDrawDate} ${data.nextTargetTimeSlot})`,
      `Mode: ${MODE_META[data.mode].title} | ${data.slipCount} Unordered Box Slips ($${data.portfolioStats.stakePer1TT} @ $1 / $${data.portfolioStats.stakePer2TT} @ $2)`,
      `Conviction Gate: ${data.conviction.percentile}th pct (${data.conviction.label}) | Top-4 Hot Digits: ${data.conviction.top4Digits.join(", ")}`,
      ...data.slips.map(
        (s) =>
          `Slip #${String(s.index).padStart(2, "0")}: ${s.digits.join("-")}  [${s.boxLabel} Box · $${s.payoutPer1TT}/$1] (${s.regimeLabel})`
      )
    ];
    const ok = await copyTextToClipboard(lines.join("\n"));
    if (ok) {
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    }
  };

  const handleCopySingle = async (digits: number[], boxLabel: string, idx: number) => {
    triggerHaptic("selection");
    const ok = await copyTextToClipboard(`${digits.join("-")} (${boxLabel} Box)`);
    if (ok) {
      setCopiedSlipIdx(idx);
      setTimeout(() => setCopiedSlipIdx(null), 1600);
    }
  };

  if (loading) {
    return (
      <div className="p-10 rounded-2xl bg-slate-900/70 border border-purple-500/25 flex flex-col items-center justify-center gap-3 text-center">
        <Cpu className="w-8 h-8 text-purple-400 animate-pulse" />
        <p className="text-sm font-mono font-bold text-white uppercase tracking-wider">
          Running 715-Space 4/4 OMNI-BOX Walk-Forward Calibration...
        </p>
        <p className="text-xs font-mono text-slate-400 max-w-md">
          Computing 4-Chamber Bayesian Marginalization, CD-150 Cooldown, Stage-B Chamber Order, and Online Hedge Bandit across live blind draws.
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-2xl bg-rose-950/30 border border-rose-500/30 flex flex-col items-center gap-3 text-center">
        <AlertTriangle className="w-6 h-6 text-rose-400" />
        <p className="text-sm font-mono text-rose-200">{error || "Unable to load OMNI-BOX data."}</p>
        <button
          onClick={() => fetchOmniData(mode, slipCount, true)}
          className="px-4 py-2 rounded-lg bg-purple-500 text-slate-950 font-mono font-bold text-xs cursor-pointer"
        >
          Retry Calculation
        </button>
      </div>
    );
  }

  const fullHorizon = data.audit?.horizons[data.audit.horizons.length - 1] ?? null;
  const top30Gate = data.audit?.convictionGating[1] ?? null;
  const top20Gate = data.audit?.convictionGating[2] ?? null;
  const displayedHits = showAllHits
    ? data.audit?.verifiable4of4Hits || []
    : (data.audit?.verifiable4of4Hits || []).slice(0, 12);

  const convBadgeClass =
    data.conviction.signal === "PEAK_STRIKE"
      ? "bg-emerald-500/20 border-emerald-400/60 text-emerald-200"
      : data.conviction.signal === "HIGH_CONVICTION"
      ? "bg-amber-500/20 border-amber-400/60 text-amber-200"
      : "bg-slate-800/80 border-slate-600/60 text-slate-300";

  const regimeBadgeStyle = (regime: string) => {
    switch (regime) {
      case "BANDIT_STEINER_CORE":
        return "bg-purple-500/20 border-purple-400/40 text-purple-200";
      case "DOUBLE_12W_SNIPER":
      case "THREELENS_12W_DUAL":
        return "bg-amber-500/20 border-amber-400/40 text-amber-200";
      case "THREELENS_24W_DUAL":
        return "bg-teal-500/20 border-teal-400/40 text-teal-200";
      case "CARRY_WAVE_2OV":
        return "bg-cyan-500/20 border-cyan-400/40 text-cyan-200";
      case "CARRY_WAVE_1OV":
        return "bg-sky-500/20 border-sky-400/40 text-sky-200";
      case "CLEAN_BREAK_0OV":
        return "bg-emerald-500/20 border-emerald-400/40 text-emerald-200";
      default:
        return "bg-indigo-500/20 border-indigo-400/40 text-indigo-200";
    }
  };

  return (
    <div className="space-y-6 font-mono">
      {/* 1. Header & Controls Banner */}
      <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-slate-900/95 via-purple-950/30 to-slate-900/95 border border-purple-500/30 shadow-xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/50 text-purple-200 text-[11px] font-black uppercase tracking-wider">
                <Crosshair className="w-3.5 h-3.5" />
                715-SPACE 4/4 BOX ENGINE v3
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-800 border border-white/10 text-slate-300 text-[11px] font-bold">
                ORDER-INVARIANT ANY ORDER
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-black uppercase tracking-wide ${convBadgeClass}`}
              >
                <Target className="w-3 h-3" />
                CONVICTION {data.conviction.percentile}% · {data.conviction.signal.replace("_", " ")}
              </span>
            </div>

            <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
              Pick 4{" "}
              <span className="text-purple-300">4/4 OMNI-BOX v3</span> Strike Terminal — Target{" "}
              <span className="text-amber-300">#{data.nextTargetDrawNumber}</span>
            </h2>
            <p className="text-xs text-purple-200/90 font-sans leading-relaxed max-w-3xl">
              <strong>In plain English:</strong> Generates Any-Order Box combinations ($200 for 24-Way all-different digits; $400 for 12-Way one pair) with each digit ordered into its highest-scoring chamber so you also maximize Pair/Straight bonus coverage.
            </p>
            <p className="text-xs text-slate-300 font-sans leading-relaxed max-w-3xl">
              Next Draw:{" "}
              <strong className="text-white font-mono">
                {data.nextTargetDrawDate} · {data.nextTargetTimeSlot}
              </strong>{" "}
              {data.latestDraw && (
                <>
                  | Anchored off{" "}
                  <strong className="text-purple-200 font-mono">
                    #{data.latestDraw.drawNumber} ({data.latestDraw.digits.join("-")})
                  </strong>{" "}
                  · Unordered Box{" "}
                  <strong className="text-white font-mono">{data.latestDraw.boxKey}</strong> · 9&apos;s
                  Comp <strong className="text-cyan-300 font-mono">{data.latestDraw.complement9Key}</strong>
                  {data.latestDraw.antiLag4M9Digits?.length > 0 && (
                    <>
                      {" "}· Anti-Lag-4 Suppress{" "}
                      <strong className="text-rose-300 font-mono">
                        [{data.latestDraw.antiLag4M9Digits.join(",")}]
                      </strong>
                    </>
                  )}
                  {data.latestDraw.lag8EchoDigits?.length > 0 && (
                    <>
                      {" "}· Lag-8 Echo{" "}
                      <strong className="text-emerald-300 font-mono">
                        [{data.latestDraw.lag8EchoDigits.join(",")}]
                      </strong>
                    </>
                  )}
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={handleCopyAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-slate-950 font-black text-xs transition-all cursor-pointer"
            >
              {copiedAll ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedAll ? "COPIED SLIPS" : `COPY ${data.slipCount} SLIPS`}
            </button>
            <button
              onClick={() => {
                triggerHaptic("selection");
                setShowExportModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-white font-bold text-xs transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-purple-300" />
              PRINT / EXPORT
            </button>
            <button
              onClick={() => fetchOmniData(mode, slipCount)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 font-bold text-xs transition-all cursor-pointer disabled:opacity-50"
              title="Recompute from latest Turso DB"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-purple-300" : ""}`} />
            </button>
          </div>
        </div>

        {/* Mode Selector Grid (4 Proven CD-150 Modes — Broken 3lens-dual Retired in v3) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {VISIBLE_PICK4_MODES.map((mKey) => {
            const meta = MODE_META[mKey];
            const active = mode === mKey;
            return (
              <button
                key={mKey}
                onClick={() => handleModeChange(mKey)}
                disabled={refreshing}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? meta.activeClass
                    : "bg-slate-950/60 border-white/10 text-slate-400 hover:border-purple-400/40 hover:text-slate-200"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className={`text-xs font-black uppercase ${active ? meta.titleClass : "text-slate-200"}`}>
                    {meta.title}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${active ? meta.badgeClass : "bg-white/5 text-slate-400"}`}>
                    {meta.badge}
                  </span>
                </div>
                <p className="text-[11px] font-sans text-slate-400 leading-snug line-clamp-2">
                  {meta.subtitle}
                </p>
              </button>
            );
          })}
        </div>

        {/* Slip Tier Selector Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-white/10">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-400 uppercase font-bold mr-1">
              Box Portfolio Size:
            </span>
            {SLIP_TIERS.map((tier) => (
              <button
                key={tier}
                onClick={() => handleSlipTierChange(tier)}
                disabled={refreshing}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  slipCount === tier
                    ? "bg-purple-500 text-slate-950 shadow-[0_0_12px_rgba(168,85,247,0.4)]"
                    : "bg-slate-950/80 border border-white/10 text-slate-300 hover:border-purple-400/50"
                }`}
              >
                {tier} Slips
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
            <span>
              Stake: <strong className="text-white">${data.portfolioStats.stakePer1TT}</strong> ($1/Box) ·{" "}
              <strong className="text-purple-300">${data.portfolioStats.stakePer2TT}</strong> ($2 NLCB min)
            </span>
            <span className="text-slate-500">|</span>
            <span>
              Mix:{" "}
              <strong className="text-white">{data.portfolioStats.count24Way}× 24-Way</strong>
              {data.portfolioStats.count12Way > 0 && (
                <>
                  {" + "}
                  <strong className="text-amber-300">{data.portfolioStats.count12Way}× 12-Way</strong>
                </>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Zero-Lookahead KPI Telemetry Strip */}
      {fullHorizon && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl bg-slate-900/80 border border-purple-500/25 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>BLIND 4/4 BOX HITS</span>
              <Target className="w-3.5 h-3.5 text-purple-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-white">
                {fullHorizon.exact4of4Hits}
              </span>
              <span className="text-xs font-bold text-emerald-300">
                {fullHorizon.winRatePct}% ({fullHorizon.liftVsFair}× fair)
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              p={fullHorizon.pValue.toFixed(5)} · Thirds {fullHorizon.thirds.join("/")} (fair{" "}
              {fullHorizon.thirdsFairEach})
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-cyan-500/25 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>CALENDAR-DAY WIN RATE</span>
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-cyan-300">
                {fullHorizon.calendarDayWinRatePct}%
              </span>
              <span className="text-xs font-bold text-slate-300">
                ({fullHorizon.calendarDays} days)
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              2-Day (8-draw) capture: <strong className="text-white">{fullHorizon.twoDayCapturePct}%</strong>
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-amber-500/25 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>CAUSAL TOP-20% GATE</span>
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-amber-300">
                {top20Gate ? `${top20Gate.winRatePct}%` : "—"}
              </span>
              <span className="text-xs font-bold text-emerald-300">
                {top20Gate ? `${top20Gate.realizedPaybackPct}% pay` : ""}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Top-30% gate:{" "}
              <strong className="text-white">
                {top30Gate ? `${top30Gate.winRatePct}% (${top30Gate.realizedPaybackPct}%)` : "—"}
              </strong>
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-emerald-500/25 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>REALIZED BOX PAYBACK</span>
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span
                className={`text-2xl font-black ${
                  fullHorizon.realizedPaybackPct >= 100
                    ? "text-emerald-300"
                    : fullHorizon.realizedPaybackPct >= 70
                    ? "text-purple-200"
                    : "text-white"
                }`}
              >
                {fullHorizon.realizedPaybackPct}%
              </span>
              <span className="text-xs font-bold text-slate-400">vs 48.0% fair</span>
            </div>
            <p className="text-[11px] text-slate-400">
              CD-150 clear: <strong className="text-white">{data.portfolioStats.cd150ClearCount}/{data.slips.length}</strong> ·{" "}
              {data.portfolioStats.uniqueDigitsCovered}/10 digits
            </p>
          </div>
        </div>
      )}

      {/* 3. Playable Unordered 4/4 Box Slips Grid */}
      <div className="p-5 rounded-2xl bg-slate-900/70 border border-purple-500/25 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-purple-400" />
              Active 4/4 Box + Stage-B Chamber-Ordered Selections ({data.slips.length} Slips · Target #{data.nextTargetDrawNumber})
            </h3>
            <p className="text-xs text-slate-400 font-sans mt-0.5">
              Digits are ordered by our independent <strong className="text-emerald-300">Stage-B PChPos9 4-Chamber Model</strong> for Straight (<strong className="text-white">$5,000</strong>), Front/Back-3 (<strong className="text-white">$500</strong>) &amp; Pairs (<strong className="text-white">$50</strong>), while preserving 100% identical <strong className="text-slate-200">Box (Any Order)</strong> coverage ($200 24-Way / $400 12-Way).
            </p>
            {data.audit?.positionalOrderTelemetry && (
              <p className="text-[11px] font-mono text-emerald-300/90 mt-1">
                Stage-B Order Lift (Blind {fullHorizon?.drawsEvaluated || 0}d):{" "}
                <strong>
                  {data.audit.positionalOrderTelemetry.pairLiftPct >= 0 ? "+" : ""}
                  {data.audit.positionalOrderTelemetry.pairLiftPct}% Pairs
                </strong>{" "}
                ({data.audit.positionalOrderTelemetry.pairHits} vs {data.audit.positionalOrderTelemetry.sortedPairBaseline} sorted) ·{" "}
                <strong>{data.audit.positionalOrderTelemetry.frontBack3Hits} F3/B3</strong> ·{" "}
                <strong>{data.audit.positionalOrderTelemetry.straightHits} Straight</strong>
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5 text-[10px]">
            <span className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-200 font-bold">
              S1 Bandit: {data.portfolioStats.stage1Count}
            </span>
            <span className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-bold">
              S2 Wave/12W: {data.portfolioStats.stage2Count}
            </span>
            {data.portfolioStats.stage3Count > 0 && (
              <span className="px-2 py-0.5 rounded bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 font-bold">
                S3 Submod+kNN: {data.portfolioStats.stage3Count}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {data.slips.map((slip) => (
            <div
              key={slip.index}
              className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
                slip.boxWays === 12
                  ? "bg-amber-950/20 border-amber-500/35 hover:border-amber-400/70"
                  : slip.index <= 5
                  ? "bg-purple-950/25 border-purple-400/40 hover:border-purple-300/80"
                  : "bg-slate-950/70 border-white/10 hover:border-purple-400/40"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-black text-slate-300">
                  #{String(slip.index).padStart(2, "0")}
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-black border ${
                    slip.boxWays === 12
                      ? "bg-amber-500/20 border-amber-400/40 text-amber-200"
                      : "bg-slate-800 border-white/10 text-slate-200"
                  }`}
                >
                  {slip.boxLabel} · ${slip.payoutPer1TT}
                </span>
              </div>

              <div className="flex items-center justify-center gap-1.5 py-0.5">
                {slip.digits.map((d, di) => {
                  const isCarry = slip.carryoverDigits.includes(d);
                  return (
                    <span
                      key={di}
                      className={`w-9 h-9 rounded-lg border font-black text-base flex items-center justify-center ${
                        slip.boxWays === 12
                          ? "bg-amber-500/20 border-amber-400/60 text-amber-100"
                          : isCarry
                          ? "bg-cyan-500/20 border-cyan-400/60 text-cyan-100"
                          : "bg-purple-500/20 border-purple-400/50 text-white"
                      }`}
                    >
                      {d}
                    </span>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`px-1.5 py-0.5 rounded border text-[9px] font-bold truncate ${regimeBadgeStyle(
                      slip.regime
                    )}`}
                  >
                    {slip.regimeLabel}
                  </span>
                  <button
                    onClick={() => handleCopySingle(slip.digits, slip.boxLabel, slip.index)}
                    className="p-1 rounded bg-white/5 hover:bg-white/15 text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
                    title="Copy Box"
                  >
                    {copiedSlipIdx === slip.index ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>
                    Box {slip.boxKey} · Sum {slip.sum} · {slip.carryoverCount}ov
                  </span>
                  <span
                    className={
                      slip.drawsSinceLastHit > 150 ? "text-emerald-300 font-bold" : "text-slate-500"
                    }
                  >
                    {slip.drawsSinceLastHit >= 900
                      ? "Unhit"
                      : `${slip.drawsSinceLastHit}d gap`}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. 10-Digit Heat & 4-Chamber Bayesian Matrix + Online Hedge Bandit Weights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 p-5 rounded-2xl bg-slate-900/70 border border-white/10 space-y-3">
          <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
            <Binary className="w-4 h-4 text-purple-400" />
            10-Digit Multi-Scale Heat &amp; 4-Chamber Bayesian Marginal Probabilities
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[10px] text-slate-400 uppercase">
                  <th className="py-2 pr-2">Digit</th>
                  <th className="py-2 px-2 text-right">Score</th>
                  <th className="py-2 px-2 text-right">z30 / z50</th>
                  <th className="py-2 px-2 text-right">D1 %</th>
                  <th className="py-2 px-2 text-right">D2 %</th>
                  <th className="py-2 px-2 text-right">D3 %</th>
                  <th className="py-2 px-2 text-right">D4 %</th>
                  <th className="py-2 pl-2">Signals</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {data.digitRankings.map((row, idx) => (
                  <tr key={row.digit} className={idx < 4 ? "bg-purple-500/[0.06]" : ""}>
                    <td className="py-2 pr-2">
                      <span
                        className={`inline-flex w-7 h-7 rounded-lg items-center justify-center font-black text-sm border ${
                          idx < 4
                            ? "bg-purple-500/25 border-purple-400 text-white"
                            : "bg-slate-950 border-white/10 text-slate-300"
                        }`}
                      >
                        {row.digit}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-right font-bold text-white">
                      {row.compositeScore >= 0 ? "+" : ""}
                      {row.compositeScore.toFixed(2)}
                    </td>
                    <td className="py-2 px-2 text-right text-slate-300 whitespace-nowrap">
                      {row.z30 >= 0 ? "+" : ""}
                      {row.z30.toFixed(1)} / {row.z50 >= 0 ? "+" : ""}
                      {row.z50.toFixed(1)}
                    </td>
                    {row.chamberProbs.map((cp, ci) => (
                      <td
                        key={ci}
                        className={`py-2 px-2 text-right ${
                          cp >= 11.2 ? "text-emerald-300 font-bold" : "text-slate-400"
                        }`}
                      >
                        {cp.toFixed(1)}%
                      </td>
                    ))}
                    <td className="py-2 pl-2">
                      <div className="flex flex-wrap gap-1">
                        {row.tags.map((tg) => (
                          <span
                            key={tg}
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                              tg === "9-Comp"
                                ? "bg-cyan-500/20 text-cyan-200"
                                : tg.startsWith("Hot")
                                ? "bg-emerald-500/20 text-emerald-200"
                                : tg === "Lag-1"
                                ? "bg-purple-500/20 text-purple-200"
                                : "bg-slate-800 text-slate-400"
                            }`}
                          >
                            {tg}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Online Adaptive Hedge Bandit Weights & Carryover Telemetry */}
        <div className="p-5 rounded-2xl bg-slate-900/70 border border-white/10 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Cpu className="w-4 h-4 text-purple-400" />
              Live Online Hedge Bandit Weights
            </h3>
            <p className="text-[11px] font-sans text-slate-400 leading-relaxed">
              Causal rolling allocation across 5 orthogonal base experts (updated strictly after each resolved draw).
            </p>
            <div className="space-y-2.5 pt-1">
              {data.banditWeights.map((bw) => (
                <div key={bw.expert} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-300 truncate pr-2">{bw.expert}</span>
                    <span className="text-purple-300 font-black">{bw.weightPct.toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-400"
                      style={{ width: `${Math.min(100, bw.weightPct * 2.5)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {data.audit && (
            <div className="pt-3 border-t border-white/10 space-y-2">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">
                Empirical 24-Way Lag-1 Carryover Spectrum
              </span>
              <div className="grid grid-cols-4 gap-1.5 text-center text-[11px]">
                <div className="p-2 rounded-lg bg-slate-950/80 border border-white/5">
                  <span className="text-[9px] text-slate-400 block">0-Carry</span>
                  <strong className="text-emerald-300">{data.audit.carryoverDistribution24w.ov0Pct}%</strong>
                </div>
                <div className="p-2 rounded-lg bg-slate-950/80 border border-white/5">
                  <span className="text-[9px] text-slate-400 block">1-Carry</span>
                  <strong className="text-sky-300">{data.audit.carryoverDistribution24w.ov1Pct}%</strong>
                </div>
                <div className="p-2 rounded-lg bg-slate-950/80 border border-cyan-500/30">
                  <span className="text-[9px] text-slate-400 block">2-Carry</span>
                  <strong className="text-cyan-300">{data.audit.carryoverDistribution24w.ov2Pct}%</strong>
                </div>
                <div className="p-2 rounded-lg bg-slate-950/80 border border-white/5">
                  <span className="text-[9px] text-slate-400 block">3+ Supp</span>
                  <strong className="text-rose-300">{data.audit.carryoverDistribution24w.ov3PlusPct}%</strong>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 5. Multi-Horizon Walk-Forward Audit & Conviction Gating Tables */}
      {data.audit && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="xl:col-span-2 p-5 rounded-2xl bg-slate-900/70 border border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Zero-Lookahead Walk-Forward Multi-Horizon Audit (From #{data.audit.blindStartDrawNumber})
              </h3>
              <span className="text-[10px] text-slate-400">Strict 0..t-1 Causal Execution</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] text-slate-400 uppercase">
                    <th className="py-2 pr-3">Horizon</th>
                    <th className="py-2 px-2 text-right">4/4 Hits</th>
                    <th className="py-2 px-2 text-right">Win %</th>
                    <th className="py-2 px-2 text-right">Lift</th>
                    <th className="py-2 px-2 text-right">p-Value</th>
                    <th className="py-2 px-2 text-right">Day Win %</th>
                    <th className="py-2 px-2 text-right">2-Day %</th>
                    <th className="py-2 pl-2 text-right">Payback</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {data.audit.horizons.map((h, i) => {
                    const isFull = i === data.audit!.horizons.length - 1;
                    return (
                      <tr key={h.label} className={isFull ? "bg-purple-500/10 font-bold" : ""}>
                        <td className="py-2.5 pr-3 text-white whitespace-nowrap">{h.label}</td>
                        <td className="py-2.5 px-2 text-right text-white whitespace-nowrap">
                          {h.exact4of4Hits}{" "}
                          <span className="text-[10px] text-slate-400">
                            (f:{h.fairExpectedHits})
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-right text-purple-200">{h.winRatePct}%</td>
                        <td className="py-2.5 px-2 text-right text-emerald-300 font-bold">
                          {h.liftVsFair}×
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-300">
                          {h.pValue < 0.001 ? h.pValue.toFixed(5) : h.pValue.toFixed(4)}
                        </td>
                        <td className="py-2.5 px-2 text-right text-cyan-300">
                          {h.calendarDayWinRatePct}%
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-200">
                          {h.twoDayCapturePct}%
                        </td>
                        <td
                          className={`py-2.5 pl-2 text-right font-black ${
                            h.realizedPaybackPct >= 100
                              ? "text-emerald-300"
                              : h.realizedPaybackPct >= 65
                              ? "text-amber-200"
                              : "text-slate-200"
                          }`}
                        >
                          {h.realizedPaybackPct}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/70 border border-amber-500/20 space-y-3">
            <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Target className="w-4 h-4 text-amber-400" />
              Causal Conviction Gating Audit
            </h3>
            <p className="text-[11px] font-sans text-slate-400 leading-relaxed">
              Win rate &amp; ROI when playing only strictly causal peak-separation draws vs. every draw.
            </p>
            <div className="space-y-2.5 pt-1">
              {data.audit.convictionGating.map((g) => (
                <div
                  key={g.label}
                  className="p-3 rounded-xl bg-slate-950/75 border border-white/10 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">{g.label}</span>
                    <span className="text-[10px] text-slate-400">{g.drawsTriggered} draws</span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-base font-black text-amber-300">
                      {g.winRatePct}%{" "}
                      <span className="text-[11px] text-slate-400 font-normal">
                        ({g.exact4of4Hits} hits · {g.liftVsFair}×)
                      </span>
                    </span>
                    <span
                      className={`text-xs font-black ${
                        g.realizedPaybackPct >= 100 ? "text-emerald-300" : "text-purple-200"
                      }`}
                    >
                      {g.realizedPaybackPct}% pay
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. Verifiable Exact 4/4 Box Hits Ledger & Collapsible Recent Audit Log */}
      {data.audit && (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-slate-900/70 border border-emerald-500/25 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Verifiable Blind Exact 4/4 Box Hits ({data.audit.verifiable4of4Hits.length} Latest Shown)
              </h3>
              {data.audit.verifiable4of4Hits.length > 12 && (
                <button
                  onClick={() => setShowAllHits((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-purple-300 hover:text-purple-200 cursor-pointer"
                >
                  {showAllHits ? (
                    <>
                      Show Latest 12 <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      Show All {data.audit.verifiable4of4Hits.length} <ChevronDown className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              )}
            </div>

            {displayedHits.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                No verifiable hits recorded in this horizon.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-[10px] text-slate-400 uppercase">
                      <th className="py-2 pr-2">Draw #</th>
                      <th className="py-2 px-2">Date / Slot</th>
                      <th className="py-2 px-2">Drawn</th>
                      <th className="py-2 px-2">Matched Box</th>
                      <th className="py-2 px-2 text-right">Slip #</th>
                      <th className="py-2 px-2">Regime</th>
                      <th className="py-2 pl-2 text-right">Payout ($1)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {displayedHits.map((h) => (
                      <tr key={`${h.drawNumber}-${h.slipIndex}`} className="hover:bg-white/[0.03]">
                        <td className="py-2 pr-2 font-black text-white">#{h.drawNumber}</td>
                        <td className="py-2 px-2 text-slate-300 whitespace-nowrap">
                          {h.drawDate}{" "}
                          <span className="text-[10px] text-slate-400">{h.drawTimeSlot}</span>
                        </td>
                        <td className="py-2 px-2 font-bold text-slate-200">
                          {h.actualDigits.join("-")}
                        </td>
                        <td className="py-2 px-2">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-black">
                            {h.actualBoxKey} ({h.boxWays}w)
                          </span>
                        </td>
                        <td className="py-2 px-2 text-right font-black text-purple-300">
                          S#{h.slipIndex}
                        </td>
                        <td className="py-2 px-2 text-[11px] text-slate-300 whitespace-nowrap">
                          {h.regimeLabel}
                        </td>
                        <td className="py-2 pl-2 text-right font-black text-emerald-300">
                          ${h.payoutPer1TT}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Collapsible Last 20 Blind Draws Audit Log */}
          <div className="rounded-2xl bg-slate-900/60 border border-white/10 overflow-hidden">
            <button
              onClick={() => setShowRecentLog((v) => !v)}
              className="w-full px-5 py-3.5 flex items-center justify-between text-xs font-black text-slate-200 hover:bg-white/[0.03] transition-colors cursor-pointer"
            >
              <span className="uppercase tracking-wider">
                Recent 20 Blind Draws Audit Telemetry
              </span>
              {showRecentLog ? (
                <ChevronUp className="w-4 h-4 text-purple-300" />
              ) : (
                <ChevronDown className="w-4 h-4 text-purple-300" />
              )}
            </button>
            {showRecentLog && (
              <div className="px-5 pb-4 overflow-x-auto border-t border-white/10">
                <table className="w-full text-left text-xs border-collapse mt-2">
                  <thead>
                    <tr className="border-b border-white/10 text-[10px] text-slate-400 uppercase">
                      <th className="py-2 pr-2">Draw</th>
                      <th className="py-2 px-2">Date / Slot</th>
                      <th className="py-2 px-2">Result (Box)</th>
                      <th className="py-2 px-2 text-right">Best Overlap</th>
                      <th className="py-2 px-2 text-right">Conviction</th>
                      <th className="py-2 pl-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {data.audit.recentAuditLog.map((r) => (
                      <tr key={r.drawNumber} className={r.hit4of4 ? "bg-emerald-500/10" : ""}>
                        <td className="py-2 pr-2 font-bold text-white">#{r.drawNumber}</td>
                        <td className="py-2 px-2 text-slate-300 whitespace-nowrap">
                          {r.drawDate} <span className="text-[10px] text-slate-500">{r.drawTimeSlot}</span>
                        </td>
                        <td className="py-2 px-2 text-slate-200 whitespace-nowrap">
                          {r.actualDigits.join("-")} → <strong>{r.actualBoxKey}</strong> ({r.actualWays}w)
                        </td>
                        <td className="py-2 px-2 text-right text-slate-300">{r.bestOverlap}/4</td>
                        <td className="py-2 px-2 text-right text-slate-300">{r.convictionPct}%</td>
                        <td className="py-2 pl-2 text-right">
                          {r.hit4of4 ? (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/25 text-emerald-200 font-black">
                              4/4 HIT (S#{r.hitSlipIndex}) +${r.payoutPer1TT}
                            </span>
                          ) : (
                            <span className="text-slate-500">Miss</span>
                          )}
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

      {/* Print / Export Playslip Modal */}
      <BetSlipExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        gameKey="pick4"
        gameName={`Pick 4 4/4 OMNI-BOX (${MODE_META[data.mode].title})`}
        targetDrawNumber={data.nextTargetDrawNumber}
        slips={data.slips.map((s) => s.digits)}
        unitCostTT={2}
        playLabels={data.slips.map((s) => `${s.boxLabel} Box · ${s.regimeLabel}`)}
      />
    </div>
  );
}
