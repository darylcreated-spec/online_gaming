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
  PlayWheOmniMarkTier,
  PlayWheOmniMode,
  PlayWheOmniStrikeOutput
} from "@/lib/playwhe_omni_strike_engine";

const MODE_META: Record<
  PlayWheOmniMode,
  {
    title: string;
    badge: string;
    subtitle: string;
    activeClass: string;
    titleClass: string;
    badgeClass: string;
  }
> = {
  "omni-bandit": {
    title: "V3 APEX Bandit-5",
    badge: "Default · 3/3 Every Horizon",
    subtitle: "Zero-Stale-Slot 5-Expert Hedge (29.6% p=0.002 @5k · 28.7% p=0.022 @10k · 3/3 Thirds)",
    activeClass:
      "bg-purple-500/20 border-purple-400 text-white shadow-[0_0_16px_rgba(168,85,247,0.28)]",
    titleClass: "text-purple-300",
    badgeClass: "bg-purple-500/25 text-purple-200"
  },
  "soft-gap-v3": {
    title: "V3 Soft-Gap Physics",
    badge: "#1 @5m · Zero Lag-Mining",
    subtitle: "Exact drawNumber Gaps: Lag-1 Preserved + Smooth 2-12 + 13-28 & 71+ Drought (16.6% @500d · p=0.0008 @5k)",
    activeClass:
      "bg-rose-500/20 border-rose-400 text-white shadow-[0_0_16px_rgba(244,63,94,0.28)]",
    titleClass: "text-rose-300",
    badgeClass: "bg-rose-500/25 text-rose-200"
  },
  "ewma-halo": {
    title: "EWMA 15/45/120/500",
    badge: "Soft-CD + +/-1 Halo",
    subtitle: "Continuous Exponential Half-Lives + Smooth Gap 2-12 + Deep Drought 71+ + Anti-Slot/D37",
    activeClass:
      "bg-cyan-500/20 border-cyan-400 text-white shadow-[0_0_16px_rgba(34,211,238,0.24)]",
    titleClass: "text-cyan-300",
    badgeClass: "bg-cyan-500/25 text-cyan-200"
  },
  "soft-cd12": {
    title: "Smooth Decay CD12",
    badge: "30.9% @2k (p=0.001)",
    subtitle: "Continuous Decay Cooldown (gap 2..12) + Lag-1 Preserved + Anti-Slot/D37 + +/-1 Halo",
    activeClass:
      "bg-amber-500/20 border-amber-400 text-white shadow-[0_0_16px_rgba(245,158,11,0.28)]",
    titleClass: "text-amber-300",
    badgeClass: "bg-amber-500/25 text-amber-200"
  },
  "omni-cd12": {
    title: "Cooled-Hot CD12",
    badge: "Classic Anchor",
    subtitle: "Hard Cooldown CD=12 + Multi-Scale Hot (30/80/300) + Anti-SameSlot + Anti-Diff37",
    activeClass:
      "bg-emerald-500/20 border-emerald-400 text-white shadow-[0_0_16px_rgba(16,185,129,0.25)]",
    titleClass: "text-emerald-300",
    badgeClass: "bg-emerald-500/25 text-emerald-200"
  },
  "3lens-slot": {
    title: "Modern Decaying Slot",
    badge: "Legacy Alias",
    subtitle: "Half-Life 400 Modern Slot Lift + Smooth Gap 2-12",
    activeClass:
      "bg-slate-500/20 border-slate-400 text-white",
    titleClass: "text-slate-300",
    badgeClass: "bg-slate-500/25 text-slate-200"
  }
};

const VISIBLE_PLAYWHE_MODES: PlayWheOmniMode[] = [
  "omni-bandit",
  "soft-gap-v3",
  "ewma-halo",
  "soft-cd12",
  "omni-cd12"
];

const MARK_TIERS: PlayWheOmniMarkTier[] = [1, 3, 5, 7, 10];

function flagBadgeStyle(flag: string): string {
  switch (flag) {
    case "COOLED_HOT":
      return "bg-emerald-500/20 border-emerald-400/40 text-emerald-200";
    case "CONSENSUS_CORE":
      return "bg-amber-500/20 border-amber-400/40 text-amber-200";
    case "HALO_1":
      return "bg-cyan-500/20 border-cyan-400/40 text-cyan-200";
    case "LAG1_BOUNCE":
      return "bg-purple-500/20 border-purple-400/40 text-purple-200";
    case "SLOT_FAVORED":
      return "bg-rose-500/20 border-rose-400/45 text-rose-200";
    case "LAG15_ECHO":
      return "bg-sky-500/20 border-sky-400/40 text-sky-200";
    case "DEEP_DROUGHT_71":
      return "bg-amber-500/20 border-amber-400/45 text-amber-200";
    case "LAG20_ECHO":
      return "bg-sky-500/20 border-sky-400/40 text-sky-200";
    case "ANTI_SLOT":
    case "ANTI_D37":
    case "ANTI_L28_MIRROR":
    case "COOLDOWN_PENALTY":
      return "bg-rose-500/15 border-rose-400/35 text-rose-300";
    default:
      return "bg-slate-800 border-slate-700 text-slate-300";
  }
}

function flagLabel(flag: string): string {
  switch (flag) {
    case "COOLED_HOT":
      return "Cooled-Hot";
    case "CONSENSUS_CORE":
      return "4+ Experts";
    case "HALO_1":
      return "+/-1 Halo";
    case "LAG1_BOUNCE":
      return "Lag-1";
    case "SLOT_FAVORED":
      return "Slot Fav";
    case "LAG15_ECHO":
      return "Lag-15";
    case "DEEP_DROUGHT_71":
      return "71+ Drought";
    case "LAG20_ECHO":
      return "Lag-20";
    case "ANTI_L28_MIRROR":
      return "L28 Mirror";
    case "ANTI_SLOT":
      return "SameSlot Pen";
    case "ANTI_D37":
      return "D37 Pen";
    case "COOLDOWN_PENALTY":
      return "CD<=12";
    default:
      return flag;
  }
}

export default function PlayWheOmniStrikePanel() {
  const [data, setData] = useState<PlayWheOmniStrikeOutput | null>(null);
  const [mode, setMode] = useState<PlayWheOmniMode>("omni-bandit");
  const [markCount, setMarkCount] = useState<PlayWheOmniMarkTier>(10);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [copiedAll, setCopiedAll] = useState<boolean>(false);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [showFullMatrix, setShowFullMatrix] = useState<boolean>(false);
  const [showRecentLog, setShowRecentLog] = useState<boolean>(false);
  const reqIdRef = useRef<number>(0);

  const fetchOmniData = useCallback(
    async (
      nextMode: PlayWheOmniMode,
      nextMarks: PlayWheOmniMarkTier,
      isInitial = false
    ) => {
      const reqId = ++reqIdRef.current;
      if (isInitial) setLoading(true);
      else setRefreshing(true);
      setError(null);

      try {
        const res = await fetch(
          `/api/playwhe/omni-strike?mode=${nextMode}&marks=${nextMarks}&audit=true`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (reqId !== reqIdRef.current) return;
        if (!res.ok || !json.success) {
          throw new Error(json.error || "Failed to execute Play Whe 1/36 OMNI-STRIKE Engine.");
        }
        setData(json.data as PlayWheOmniStrikeOutput);
      } catch (err: any) {
        if (reqId !== reqIdRef.current) return;
        setError(err?.message || "Unexpected error loading Play Whe OMNI-STRIKE Engine.");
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
    fetchOmniData(mode, markCount, true);
  }, [fetchOmniData, mode, markCount]);

  const handleCopyAll = async () => {
    if (!data) return;
    const lines = [
      `Play Whe 1/36 OMNI-STRIKE (${data.modeLabel}) — Target #${data.nextTarget.drawNumber} ${data.nextTarget.timeSlot} (${data.nextTarget.slotTimeLabel})`,
      `Conviction: ${data.conviction.tier} (${data.conviction.percentile}th pct) | Top ${data.markCount} Marks ($${data.markCount} stake, $26 payout):`,
      ...data.selectedMarks.map(
        (m) => `#${m.rank}: ${String(m.markNumber).padStart(2, "0")} ${m.markName} (Gap ${m.gap} · r30:${m.r30} · r80:${m.r80} · Experts ${m.expertVotes}/5)`
      )
    ];
    await copyTextToClipboard(lines.join("\n"));
    triggerHaptic("success");
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  if (loading && !data) {
    return (
      <div className="glass-panel rounded-2xl border border-amber-500/25 bg-slate-950/80 p-8 text-center space-y-3">
        <div className="w-10 h-10 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin mx-auto" />
        <p className="text-sm font-mono text-amber-300 font-bold uppercase tracking-wider">
          Running Strictly Causal 10,000-Draw Play Whe OMNI-STRIKE Audit...
        </p>
        <p className="text-xs text-slate-400">
          Streaming Cooled-Hot CD12 + Anti-SameSlot + EWMA-Halo + 5-Expert Hedge Bandit across 7+ years of live Turso draws
        </p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="glass-panel rounded-2xl border border-rose-500/35 bg-rose-950/20 p-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          <div>
            <p className="text-sm font-bold text-rose-200">Play Whe OMNI-STRIKE Error</p>
            <p className="text-xs text-rose-300/80">{error}</p>
          </div>
        </div>
        <button
          onClick={() => fetchOmniData(mode, markCount, true)}
          className="px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-bold hover:bg-rose-500/30 cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const h500 = data.audit?.horizons.find((h) => h.drawsEvaluated === 500);
  const h2000 = data.audit?.horizons.find((h) => h.drawsEvaluated === 2000);
  const h5000 = data.audit?.horizons.find((h) => h.drawsEvaluated === 5000);
  const h10000 = data.audit?.horizons.find((h) => h.drawsEvaluated === 10000);
  const convBadgeClass =
    data.conviction.tier === "HIGH"
      ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-300"
      : data.conviction.tier === "ELEVATED"
      ? "bg-amber-500/20 border-amber-400/50 text-amber-300"
      : "bg-slate-800/80 border-slate-600/60 text-slate-300";

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-panel rounded-2xl border border-amber-500/30 bg-gradient-to-br from-slate-950 via-slate-900/95 to-amber-950/20 p-5 md:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[11px] font-mono font-bold uppercase tracking-wider">
                <Crosshair className="w-3.5 h-3.5" />
                Play Whe 1/36 OMNI-STRIKE v3
              </span>
              <span className="px-2 py-0.5 rounded-md bg-slate-800/90 border border-slate-700 text-slate-300 text-[11px] font-mono">
                {data.totalDrawsLoaded.toLocaleString()} Causal Draws · {data.executionMs}ms
              </span>
              <span className={`px-2 py-0.5 rounded-md border text-[11px] font-mono font-bold uppercase ${convBadgeClass}`}>
                Conviction: {data.conviction.tier} ({data.conviction.percentile}th pct)
              </span>
            </div>
            <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">
              Target Draw #{data.nextTarget.drawNumber} · {data.nextTarget.timeSlot} ({data.nextTarget.slotTimeLabel})
            </h2>
            <p className="text-xs text-slate-400 font-mono">
              Latest Result: #{data.latestDraw.drawNumber} ({data.latestDraw.drawDate} {data.latestDraw.timeSlot}) →{" "}
              <span className="text-amber-300 font-bold">
                #{String(data.latestDraw.winningNumber).padStart(2, "0")} {data.latestDraw.markName}
              </span>{" "}
              · Official NLCB Payout: $26 / $1 (72.2% Fair Baseline)
            </p>
            <p className="text-xs text-amber-200/90 font-sans leading-relaxed max-w-3xl">
              <strong className="text-white">In plain English:</strong> Ranks all 36 Chinapoo marks using strictly prior draws and recommends your top 5–12 marks for the upcoming time slot ($1 per mark pays $26 if any single mark hits).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => fetchOmniData(mode, markCount, false)}
              disabled={refreshing}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 hover:border-amber-400/50 text-xs font-mono font-bold cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-amber-400" : ""}`} />
              Refresh
            </button>
            <button
              onClick={handleCopyAll}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 hover:border-emerald-400/50 text-xs font-mono font-bold cursor-pointer"
            >
              {copiedAll ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedAll ? "Copied" : "Copy Picks"}
            </button>
            <button
              onClick={() => {
                triggerHaptic("light");
                setShowExportModal(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 hover:bg-amber-400 text-xs font-mono font-black cursor-pointer shadow-[0_0_16px_rgba(245,158,11,0.3)]"
            >
              <Printer className="w-3.5 h-3.5" />
              Export Slip (${data.markCount})
            </button>
          </div>
        </div>

        {/* Mode Selector (5 Orthogonal Calibrated V3 Modes) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 mt-5">
          {VISIBLE_PLAYWHE_MODES.map((mKey) => {
            const meta = MODE_META[mKey];
            const active = mode === mKey;
            return (
              <button
                key={mKey}
                onClick={() => {
                  triggerHaptic("selection");
                  setMode(mKey);
                }}
                className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? meta.activeClass
                    : "bg-slate-900/70 border-slate-800 hover:border-slate-600 text-slate-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className={`text-xs font-black font-mono uppercase tracking-wider ${active ? meta.titleClass : "text-white"}`}>
                    {meta.title}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${active ? meta.badgeClass : "bg-slate-800 text-slate-400"}`}>
                    {meta.badge}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">{meta.subtitle}</p>
              </button>
            );
          })}
        </div>

        {/* Mark Tier Selector (1 / 3 / 5 / 7 / 10 Marks) */}
        <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mr-1">
              Mark Coverage Tier:
            </span>
            {MARK_TIERS.map((tier) => {
              const active = markCount === tier;
              return (
                <button
                  key={tier}
                  onClick={() => {
                    triggerHaptic("selection");
                    setMarkCount(tier);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer border ${
                    active
                      ? "bg-amber-500 text-slate-950 border-amber-400 font-black shadow-[0_0_12px_rgba(245,158,11,0.3)]"
                      : "bg-slate-900 border-slate-700 text-slate-300 hover:border-amber-500/40"
                  }`}
                >
                  {tier === 1 ? "1 Banker ($1)" : `${tier} Marks ($${tier})`}
                </button>
              );
            })}
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            Fair Rate: <span className="text-slate-200 font-bold">{((markCount / 36) * 100).toFixed(1)}%</span> · Win Profit:{" "}
            <span className="text-emerald-400 font-bold">+${26 - markCount} TT</span> on $26 payout
          </div>
        </div>
      </div>

      {/* Top Selected Marks — Active Playable Board */}
      <div className="glass-panel rounded-2xl border border-amber-500/25 bg-slate-950/75 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-black font-mono uppercase tracking-wider text-white">
              Active {data.markCount}-Mark Strike Selection · Draw #{data.nextTarget.drawNumber} ({data.nextTarget.timeSlot})
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Expert Agreement: <strong className="text-amber-300">{data.conviction.expertAgreement}/25</strong> · Score Margin:{" "}
            <strong className="text-emerald-300">{data.conviction.scoreMargin > 0 ? `+${data.conviction.scoreMargin}` : data.conviction.scoreMargin}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {data.selectedMarks.map((m) => (
            <div
              key={m.markNumber}
              className="rounded-xl border border-amber-500/30 bg-gradient-to-b from-slate-900/95 to-slate-950 p-3.5 space-y-2.5 hover:border-amber-400/60 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-mono font-black">
                  RANK #{m.rank}
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {m.expertVotes}/5 Experts
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-amber-400 text-slate-950 font-black text-lg font-mono flex items-center justify-center shadow-[0_0_14px_rgba(251,191,36,0.45)] shrink-0">
                  {String(m.markNumber).padStart(2, "0")}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-black text-white truncate">{m.markName}</div>
                  <div className="text-[11px] font-mono text-slate-400">
                    Gap <span className="text-slate-200 font-bold">{m.gap}d</span> · Score{" "}
                    <span className="text-emerald-300 font-bold">{m.score}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1 text-center pt-1.5 border-t border-slate-800/80 text-[10px] font-mono">
                <div className="bg-slate-900/90 rounded py-1">
                  <div className="text-slate-500">30d</div>
                  <div className="text-white font-bold">{m.r30}</div>
                </div>
                <div className="bg-slate-900/90 rounded py-1">
                  <div className="text-slate-500">80d</div>
                  <div className="text-white font-bold">{m.r80}</div>
                </div>
                <div className="bg-slate-900/90 rounded py-1">
                  <div className="text-slate-500">EWMA</div>
                  <div className="text-cyan-300 font-bold">{m.ewmaScore.toFixed(1)}</div>
                </div>
              </div>

              {m.flags.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {m.flags.slice(0, 3).map((fl) => (
                    <span
                      key={fl}
                      className={`px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold uppercase ${flagBadgeStyle(fl)}`}
                    >
                      {flagLabel(fl)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <p className="text-xs text-slate-400 font-mono bg-slate-900/60 border border-slate-800 rounded-xl px-3.5 py-2.5">
          <strong className="text-amber-300">Causal Conviction Signal:</strong> {data.conviction.recommendation}
        </p>
      </div>

      {/* KPI Strip: Modern Headline Verification */}
      {h2000 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="glass-panel rounded-xl border border-emerald-500/25 bg-slate-950/75 p-4">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              2,000-Draw Blind Hit Rate
            </div>
            <div className="text-2xl font-black font-mono text-emerald-400 mt-1">
              {h2000.hitRatePct}%
            </div>
            <div className="text-[11px] font-mono text-slate-400 mt-0.5">
              {h2000.hits}/{h2000.drawsEvaluated} ({h2000.liftVsFair}x fair · p={h2000.pValue})
            </div>
          </div>

          <div className="glass-panel rounded-xl border border-amber-500/25 bg-slate-950/75 p-4">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              2,000-Draw Payback (Fair 72.2%)
            </div>
            <div className="text-2xl font-black font-mono text-amber-300 mt-1">
              {h2000.paybackPct}%
            </div>
            <div className="text-[11px] font-mono text-slate-400 mt-0.5">
              Top-50% Conv Gate: <span className="text-emerald-300 font-bold">{h2000.top50ConvPaybackPct}%</span> ({h2000.top50ConvHitRatePct}%)
            </div>
          </div>

          <div className="glass-panel rounded-xl border border-cyan-500/25 bg-slate-950/75 p-4">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              4-Draw Full-Day Strike Rate
            </div>
            <div className="text-2xl font-black font-mono text-cyan-300 mt-1">
              {h2000.dayHitRatePct}%
            </div>
            <div className="text-[11px] font-mono text-slate-400 mt-0.5">
              {h2000.daysEvaluated} calendar days · Thirds {h2000.thirdHits.join("/")} ({h2000.thirdsBeatingFair}/3+)
            </div>
          </div>

          <div className="glass-panel rounded-xl border border-purple-500/25 bg-slate-950/75 p-4">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              500d & 5,000d Continuity
            </div>
            <div className="text-2xl font-black font-mono text-purple-300 mt-1">
              {h500 ? `${h500.paybackPct}%` : "—"} <span className="text-xs text-slate-400">500d</span>
            </div>
            <div className="text-[11px] font-mono text-slate-400 mt-0.5">
              {h5000 ? `5,000d: ${h5000.hits}/5k (${h5000.hitRatePct}%, p=${h5000.pValue})` : "—"}
              {h10000 ? ` · 10k p=${h10000.pValue}` : ""}
            </div>
          </div>
        </div>
      )}

      {/* Live Modern Physics Telemetry + 5-Expert Bandit Weights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Modern Physics Strip */}
        <div className="glass-panel rounded-2xl border border-slate-800 bg-slate-950/75 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              <h3 className="text-xs font-black font-mono uppercase tracking-wider text-white">
                Live Empirical Physics ({data.physics.windowDraws.toLocaleString()}-Draw Window)
              </h3>
            </div>
            <span className="text-[10px] font-mono text-slate-400">Dynamic DB Telemetry</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono">
            <div className="rounded-xl bg-slate-900/90 border border-rose-500/25 p-2.5">
              <div className="text-[10px] text-slate-400">Same-Slot Repeat</div>
              <div className="text-base font-black text-rose-300">{data.physics.sameSlotRepeatMultiple}x</div>
              <div className="text-[10px] text-slate-500">Penalizes #{data.physics.suppressedSameSlotMark}</div>
            </div>
            <div className="rounded-xl bg-slate-900/90 border border-rose-500/25 p-2.5">
              <div className="text-[10px] text-slate-400">37 - x Mirror (D37)</div>
              <div className="text-base font-black text-rose-300">{data.physics.diff37MirrorMultiple}x</div>
              <div className="text-[10px] text-slate-500">Penalizes #{data.physics.suppressedDiff37Mark}</div>
            </div>
            <div className="rounded-xl bg-slate-900/90 border border-cyan-500/25 p-2.5">
              <div className="text-[10px] text-slate-400">+/-1 Circular Halo</div>
              <div className="text-base font-black text-cyan-300">{data.physics.halo1Multiple}x</div>
              <div className="text-[10px] text-slate-500">
                Boosts #{data.physics.haloMarks[0]} & #{data.physics.haloMarks[1]}
              </div>
            </div>
            <div className="rounded-xl bg-slate-900/90 border border-purple-500/25 p-2.5">
              <div className="text-[10px] text-slate-400">Lag-1 Bounce</div>
              <div className="text-base font-black text-purple-300">{data.physics.lag1BounceMultiple}x</div>
              <div className="text-[10px] text-slate-500">Prev Mark #{data.physics.prevWinningMark}</div>
            </div>
            <div className="rounded-xl bg-slate-900/90 border border-slate-700 p-2.5">
              <div className="text-[10px] text-slate-400">Gap 2–12 (Cooldown)</div>
              <div className="text-base font-black text-slate-300">{data.physics.gap2to12Multiple}x</div>
              <div className="text-[10px] text-slate-500">Suppressed zone</div>
            </div>
            <div className="rounded-xl bg-slate-900/90 border border-emerald-500/25 p-2.5">
              <div className="text-[10px] text-slate-400">Gap 13–35 (Cooled-Hot)</div>
              <div className="text-base font-black text-emerald-300">{data.physics.gap13to35Multiple}x</div>
              <div className="text-[10px] text-slate-500">Active release zone</div>
            </div>
          </div>
        </div>

        {/* 5-Expert Adaptive Hedge Bandit Weights */}
        <div className="glass-panel rounded-2xl border border-slate-800 bg-slate-950/75 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-purple-400" />
              <h3 className="text-xs font-black font-mono uppercase tracking-wider text-white">
                5-Expert Online Adaptive Hedge Bandit Weights
              </h3>
            </div>
            <span className="text-[10px] font-mono text-slate-400">Strictly Causal Live State</span>
          </div>

          <div className="space-y-2.5">
            {data.banditExperts.map((ex) => (
              <div key={ex.id} className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-slate-200 font-semibold">{ex.label}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400">
                      Top 5: [{ex.top5Marks.map((n) => String(n).padStart(2, "0")).join(", ")}]
                    </span>
                    <span className="text-purple-300 font-black w-12 text-right">{ex.weightPct}%</span>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-purple-400"
                    style={{ width: `${Math.min(100, Math.max(4, ex.weightPct))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3-Lens Time-Slot Empirical Bias & Mirror Telemetry */}
      {data.slotBias && (
        <div className="glass-panel rounded-2xl border border-rose-500/25 bg-slate-950/75 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-rose-400" />
              <h3 className="text-xs font-black font-mono uppercase tracking-wider text-white">
                3-Lens Time-Slot Empirical Bias · {data.slotBias.targetSlot} Regime ({data.slotBias.slotDrawsAnalyzed.toLocaleString()} Slot Draws)
              </h3>
            </div>
            <span className="text-[11px] font-mono text-slate-300">
              Slot Chi2(35) = <strong className="text-rose-300">{data.slotBias.slotChiSquare}</strong>{" "}
              (p = {data.slotBias.slotPValue.toFixed(4)}) · Lag-20 Boost:{" "}
              <strong className="text-sky-300">#{String(data.slotBias.lag20BoostMark).padStart(2, "0")}</strong> · Anti-Lag28 Mirror:{" "}
              <strong className="text-rose-300">#{String(data.slotBias.suppressedLag28MirrorMark).padStart(2, "0")}</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono uppercase text-slate-400 mr-1">
              Top {data.slotBias.targetSlot} Bayesian Marks:
            </span>
            {data.slotBias.topSlotMarks.map((sm) => (
              <span
                key={sm.markNumber}
                className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/35 text-xs font-mono text-rose-200 flex items-center gap-1.5"
              >
                <strong className="text-white">#{String(sm.markNumber).padStart(2, "0")}</strong>
                <span className="text-slate-300">{sm.markName}</span>
                <span className="text-emerald-300 font-bold">{sm.liftMultiple.toFixed(2)}x</span>
              </span>
            ))}
          </div>

          <p className="text-[11px] font-mono text-slate-400">
            {data.slotBias.numerologyAuditNote}
          </p>
        </div>
      )}

      {/* Multi-Horizon Walk-Forward Audit Table (500 / 2,000 / 5,000 / 10,000 Draws) */}
      {data.audit && (
        <div className="glass-panel rounded-2xl border border-slate-800 bg-slate-950/75 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-black font-mono uppercase tracking-wider text-white">
                Multi-Horizon Zero-Lookahead Walk-Forward Audit ({data.modeLabel} · {data.markCount} Marks)
              </h3>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              Official $26/$1 Payout · Fair Payback = 72.2%
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs font-mono border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                  <th className="py-2 px-2.5 text-left">Horizon</th>
                  <th className="py-2 px-2.5 text-right">Blind Hits</th>
                  <th className="py-2 px-2.5 text-right">Hit Rate (Fair)</th>
                  <th className="py-2 px-2.5 text-right">Lift / p-Value</th>
                  <th className="py-2 px-2.5 text-right">Payback</th>
                  <th className="py-2 px-2.5 text-right">Top-50% Gate</th>
                  <th className="py-2 px-2.5 text-right">Day Strike</th>
                  <th className="py-2 px-2.5 text-right">Thirds (T1/T2/T3)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {data.audit.horizons.map((h) => (
                  <tr key={h.label} className="hover:bg-slate-900/50">
                    <td className="py-2.5 px-2.5 font-bold text-white whitespace-nowrap">{h.label}</td>
                    <td className="py-2.5 px-2.5 text-right text-slate-200 whitespace-nowrap">
                      {h.hits}/{h.drawsEvaluated.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                      <span className={h.hitRatePct >= h.fairRatePct ? "text-emerald-300 font-bold" : "text-slate-300"}>
                        {h.hitRatePct}%
                      </span>{" "}
                      <span className="text-slate-500">({h.fairRatePct}%)</span>
                    </td>
                    <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                      <span className={h.pValue <= 0.05 ? "text-emerald-400 font-bold" : "text-slate-300"}>
                        {h.liftVsFair}x · p={h.pValue.toFixed(4)}
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-bold whitespace-nowrap">
                      <span className={h.paybackPct >= 100 ? "text-emerald-400" : h.paybackPct >= 78 ? "text-amber-300" : "text-slate-300"}>
                        {h.paybackPct}%
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                      <span className={h.top50ConvPaybackPct >= 100 ? "text-emerald-400 font-black" : "text-cyan-300 font-bold"}>
                        {h.top50ConvPaybackPct}%
                      </span>{" "}
                      <span className="text-slate-500">({h.top50ConvHitRatePct}%)</span>
                    </td>
                    <td className="py-2.5 px-2.5 text-right text-cyan-300 font-bold whitespace-nowrap">
                      {h.dayHitRatePct}%
                    </td>
                    <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                      <span className={h.thirdsBeatingFair === 3 ? "text-emerald-300 font-bold" : "text-slate-300"}>
                        {h.thirdHits.join("/")} ({h.thirdsBeatingFair}/3+)
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-[11px] font-mono text-slate-400 pt-1">
            <strong className="text-slate-200">Deployed Baseline Comparison:</strong> {data.audit.deployedBaselineNote}
          </p>
        </div>
      )}

      {/* Collapsible Full 36-Mark Ranking Matrix */}
      <div className="glass-panel rounded-2xl border border-slate-800 bg-slate-950/75 overflow-hidden">
        <button
          onClick={() => setShowFullMatrix((v) => !v)}
          className="w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-slate-900/50 cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-black font-mono uppercase tracking-wider text-white">
              Full 36-Mark Live Causal Ranking Matrix (Draw #{data.nextTarget.drawNumber})
            </span>
          </div>
          {showFullMatrix ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {showFullMatrix && (
          <div className="px-5 pb-4 overflow-x-auto border-t border-slate-800/80">
            <table className="w-full text-xs font-mono border-collapse mt-2">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                  <th className="py-2 px-2 text-left">Rank</th>
                  <th className="py-2 px-2 text-left">Mark</th>
                  <th className="py-2 px-2 text-right">Score</th>
                  <th className="py-2 px-2 text-right">Gap</th>
                  <th className="py-2 px-2 text-right">30d / 80d / 300d</th>
                  <th className="py-2 px-2 text-right">EWMA</th>
                  <th className="py-2 px-2 text-right">Experts</th>
                  <th className="py-2 px-2 text-left">Physics Flags</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {data.allRankedMarks.map((m) => (
                  <tr
                    key={m.markNumber}
                    className={
                      m.rank <= data.markCount
                        ? "bg-amber-500/10 hover:bg-amber-500/15"
                        : "hover:bg-slate-900/50"
                    }
                  >
                    <td className="py-2 px-2 font-bold text-slate-300">#{m.rank}</td>
                    <td className="py-2 px-2 font-bold text-white whitespace-nowrap">
                      {String(m.markNumber).padStart(2, "0")} · {m.markName}
                    </td>
                    <td className="py-2 px-2 text-right text-emerald-300 font-bold">{m.score}</td>
                    <td className="py-2 px-2 text-right text-slate-300">{m.gap}d</td>
                    <td className="py-2 px-2 text-right text-slate-300">
                      {m.r30} / {m.r80} / {m.r300}
                    </td>
                    <td className="py-2 px-2 text-right text-cyan-300">{m.ewmaScore.toFixed(1)}</td>
                    <td className="py-2 px-2 text-right text-amber-300 font-bold">{m.expertVotes}/5</td>
                    <td className="py-2 px-2">
                      <div className="flex flex-wrap gap-1">
                        {m.flags.map((fl) => (
                          <span
                            key={fl}
                            className={`px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase ${flagBadgeStyle(fl)}`}
                          >
                            {flagLabel(fl)}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Collapsible Recent 25 Verifiable Blind Draws Log */}
      {data.audit && data.audit.recentLog.length > 0 && (
        <div className="glass-panel rounded-2xl border border-slate-800 bg-slate-950/75 overflow-hidden">
          <button
            onClick={() => setShowRecentLog((v) => !v)}
            className="w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-slate-900/50 cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Binary className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-black font-mono uppercase tracking-wider text-white">
                Recent 25 Verifiable Blind Draws Audit Log ({data.markCount}-Mark Mode)
              </span>
            </div>
            {showRecentLog ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {showRecentLog && (
            <div className="px-5 pb-4 overflow-x-auto border-t border-slate-800/80">
              <table className="w-full text-xs font-mono border-collapse mt-2">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                    <th className="py-2 px-2 text-left">Draw</th>
                    <th className="py-2 px-2 text-left">Actual Mark</th>
                    <th className="py-2 px-2 text-left">Causal Top-{data.markCount} Picks</th>
                    <th className="py-2 px-2 text-center">Conv</th>
                    <th className="py-2 px-2 text-right">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {data.audit.recentLog.map((row) => (
                    <tr
                      key={row.drawNumber}
                      className={row.isHit ? "bg-emerald-500/10" : "hover:bg-slate-900/40"}
                    >
                      <td className="py-2 px-2 text-slate-300 whitespace-nowrap">
                        #{row.drawNumber} · {row.drawDate} {row.timeSlot}
                      </td>
                      <td className="py-2 px-2 font-bold text-white whitespace-nowrap">
                        {String(row.actualMark).padStart(2, "0")} {row.actualMarkName}
                      </td>
                      <td className="py-2 px-2 text-slate-300">
                        <div className="flex flex-wrap gap-1">
                          {row.predictedMarks.map((pm) => (
                            <span
                              key={pm}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                pm === row.actualMark
                                  ? "bg-emerald-500 text-slate-950 font-black"
                                  : "bg-slate-800 text-slate-300"
                              }`}
                            >
                              {String(pm).padStart(2, "0")}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-2 px-2 text-center text-[10px] text-slate-400">
                        {row.convictionTier}
                      </td>
                      <td className="py-2 px-2 text-right whitespace-nowrap">
                        {row.isHit ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-black">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            HIT R#{row.hitRank} (+${row.netTT})
                          </span>
                        ) : (
                          <span className="text-slate-500">-${row.stakeTT}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {showExportModal && (
        <BetSlipExportModal
          isOpen={true}
          onClose={() => setShowExportModal(false)}
          gameKey="play-whe"
          gameName={`Play Whe 1/36 OMNI-STRIKE (${data.modeLabel})`}
          slips={data.selectedMarks.map((m) => [m.markNumber])}
          unitCostTT={1}
        />
      )}
    </div>
  );
}
