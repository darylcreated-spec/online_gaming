"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Crosshair,
  RefreshCw,
  ShieldCheck,
  Target,
  TrendingUp
} from "lucide-react";
import type {
  HighEvPlaybookReport,
  PlaybookActionTier,
  PlaybookGameCard
} from "@/lib/high_ev_playbook";
import type { GameKey } from "@/components/WelcomeTab";
import { copyTextToClipboard } from "@/lib/export_helpers";
import { triggerHaptic } from "@/lib/haptics";

interface HighEvPlaybookPanelProps {
  onSelectGame?: (game: GameKey) => void;
}

function tierBadgeClass(tier: PlaybookActionTier): string {
  switch (tier) {
    case "PLAY_FULL":
      return "bg-emerald-500/20 border-emerald-400/50 text-emerald-300";
    case "STRIKE_WINDOW":
      return "bg-cyan-500/20 border-cyan-400/50 text-cyan-200";
    case "LEAN_SELECTIVE":
      return "bg-amber-500/15 border-amber-400/40 text-amber-200";
    case "LIGHT_OR_SKIP":
      return "bg-slate-800/90 border-slate-600/60 text-slate-300";
    case "STOP_WIN_ONLY":
      return "bg-rose-500/15 border-rose-400/40 text-rose-200";
    case "HOLIDAY_PAUSE":
      return "bg-amber-500/20 border-amber-400/50 text-amber-200";
  }
}

function cardBorderClass(tier: PlaybookActionTier): string {
  switch (tier) {
    case "PLAY_FULL":
      return "border-emerald-500/35 hover:border-emerald-400/60";
    case "STRIKE_WINDOW":
      return "border-cyan-500/35 hover:border-cyan-400/60";
    case "LEAN_SELECTIVE":
      return "border-amber-500/25 hover:border-amber-400/50";
    case "STOP_WIN_ONLY":
      return "border-rose-500/25 hover:border-rose-400/45";
    default:
      return "border-white/[0.08] hover:border-white/20";
  }
}

function gameAccentDot(color: PlaybookGameCard["themeColor"]): string {
  switch (color) {
    case "emerald":
      return "bg-emerald-400";
    case "sky":
      return "bg-sky-400";
    case "amber":
      return "bg-amber-400";
    case "yellow":
      return "bg-yellow-400";
    case "purple":
      return "bg-purple-400";
    case "rose":
      return "bg-rose-400";
  }
}

export default function HighEvPlaybookPanel({ onSelectGame }: HighEvPlaybookPanelProps) {
  const [data, setData] = useState<HighEvPlaybookReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fetchPlaybook = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/high-ev-playbook?_t=${Date.now()}`, {
        cache: "no-store"
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to load High-EV Playbook.");
      }
      setData(json as HighEvPlaybookReport);
    } catch (err: any) {
      setError(err?.message || "Could not load live playbook.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPlaybook(false);
    const onSync = () => fetchPlaybook(true);
    window.addEventListener("win_concept_sync_completed", onSync);
    return () => window.removeEventListener("win_concept_sync_completed", onSync);
  }, [fetchPlaybook]);

  const handleCopyCard = async (card: PlaybookGameCard) => {
    await copyTextToClipboard(card.copyText);
    triggerHaptic("success");
    setCopiedKey(card.gameKey);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  if (loading && !data) {
    return (
      <section
        aria-label="Today's High-EV Playbook"
        className="rounded-2xl bg-[#0a0f1a] border border-emerald-500/25 p-5 animate-pulse space-y-3"
      >
        <div className="flex items-center justify-between">
          <div className="h-5 w-64 rounded bg-slate-800" />
          <div className="h-5 w-32 rounded bg-slate-800" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-36 rounded-xl bg-[#070b14] border border-white/[0.05]" />
          ))}
        </div>
      </section>
    );
  }

  if (error && !data) {
    return (
      <section className="rounded-2xl bg-[#0a0f1a] border border-rose-500/30 p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs font-mono text-rose-300">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>High-EV Playbook temporarily unavailable: {error}</span>
        </div>
        <button
          type="button"
          onClick={() => fetchPlaybook(true)}
          className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono font-bold text-slate-200 hover:border-rose-400/50 cursor-pointer"
        >
          Retry
        </button>
      </section>
    );
  }

  if (!data) return null;

  return (
    <section
      aria-label="Today's High-EV Playbook and Conviction Filter"
      className="rounded-2xl bg-gradient-to-br from-[#0a0f1a] via-[#0b1220] to-[#08131a] border border-emerald-500/30 p-4 sm:p-5 space-y-4 shadow-xl"
    >
      {/* Top Executive Status Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 text-[11px] font-mono font-bold uppercase tracking-wider">
              <Crosshair className="w-3.5 h-3.5" />
              Today&apos;s High-EV Playbook
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-900/90 border border-white/10 text-slate-300 text-[11px] font-mono">
              {data.astWeekday}, {data.astDateIso} · {data.astTimeLabel}
            </span>
            <span
              className={`px-2 py-0.5 rounded-md border text-[11px] font-mono font-bold ${
                data.isCashPotSureCallDay
                  ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-300"
                  : "bg-slate-900/90 border-slate-700 text-slate-300"
              }`}
            >
              Cash Pot: {data.isCashPotSureCallDay ? "SURE CALL 2x-4x NIGHT" : `1x Day (Next 2x-4x: ${data.nextSureCallDayLabel})`}
            </span>
          </div>

          <h2 className="text-base sm:text-lg font-bold text-white tracking-tight font-sans">
            Live Conviction Filter &amp; Highest-ROI Cards Across All 6 Games
          </h2>

          <p className="text-xs font-mono text-slate-300 leading-relaxed">
            <strong className="text-emerald-300">Priority Focus:</strong> {data.headlineSummary}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start lg:self-center">
          <button
            type="button"
            onClick={() => fetchPlaybook(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-white/10 hover:border-emerald-400/50 text-slate-200 text-xs font-mono font-bold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-emerald-400" : ""}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHaptic("selection");
              setExpanded((v) => !v);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-white/10 hover:border-white/25 text-slate-300 text-xs font-mono font-semibold cursor-pointer"
          >
            <span>{expanded ? "Collapse" : "Expand"}</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Live Cash Pot Sure Call Leverage Strip (Dynamic from Turso Locks) */}
      {data.cashPotMultiplierProof.sureCallDraws > 0 && (
        <div className="rounded-xl bg-[#070b14] border border-white/[0.07] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div className="flex items-center gap-2 text-slate-300">
            <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Live Zero-Hindsight Cash Pot Multiplier Proof:{" "}
              <strong className="text-emerald-300">
                2x-4x Nights = {data.cashPotMultiplierProof.sureCallPaybackPct}% Payback
              </strong>{" "}
              ({data.cashPotMultiplierProof.sureCallDraws} draws) vs{" "}
              <strong className="text-slate-400">
                1x Nights = {data.cashPotMultiplierProof.standardPaybackPct}% Payback
              </strong>{" "}
              ({data.cashPotMultiplierProof.standardDraws} draws)
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            Computed live in {data.executionMs}ms
          </span>
        </div>
      )}

      {/* Priority-Ranked Action Cards Grid */}
      {expanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {data.cards.map((card) => (
            <article
              key={card.gameKey}
              className={`rounded-xl bg-[#070b14] border p-4 flex flex-col justify-between space-y-3 transition-colors ${cardBorderClass(
                card.actionTier
              )}`}
            >
              <div className="space-y-2.5">
                {/* Card Title + Action Pill (Stacked cleanly so zero game names or draw numbers truncate) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${gameAccentDot(card.themeColor)}`} />
                      <h3 className="text-sm font-bold text-white font-sans">
                        {card.gameName}
                      </h3>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400 shrink-0">
                      {card.targetDrawLabel}
                    </span>
                  </div>
                  <div>
                    <span
                      className={`inline-block px-2 py-0.5 rounded border text-[10px] font-mono font-bold uppercase tracking-wide ${tierBadgeClass(
                        card.actionTier
                      )}`}
                    >
                      {card.actionBadge}
                    </span>
                  </div>
                </div>

                {/* Engine & Budget Guidance */}
                <div className="rounded-lg bg-slate-900/75 border border-white/[0.06] px-2.5 py-2 space-y-1 text-[11px] font-mono">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-slate-400 shrink-0">Champion:</span>
                    <span className="text-slate-100 font-bold text-right leading-snug">
                      {card.recommendedEngine}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-slate-400 shrink-0">Budget:</span>
                    <span className="text-emerald-300 font-semibold text-right leading-snug">
                      {card.recommendedBudgetLabel}
                    </span>
                  </div>
                </div>

                {/* Primary Live Picks */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    <Target className="w-3 h-3 text-cyan-400 shrink-0" />
                    <span>{card.primaryPicksLabel}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {card.primaryPicks.map((pick, i) => (
                      <span
                        key={`${card.gameKey}-p-${i}`}
                        className="px-2 py-1 rounded-md bg-slate-900 border border-white/10 text-slate-100 font-mono text-[11px] font-bold tabular-nums"
                      >
                        {pick}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Secondary Live Picks (Optional) */}
                {card.secondaryPicks && card.secondaryPicks.length > 0 && (
                  <div className="space-y-1 pt-0.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-500">
                      <Activity className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>{card.secondaryPicksLabel}</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {card.secondaryPicks.map((pick, i) => (
                        <span
                          key={`${card.gameKey}-s-${i}`}
                          className="px-1.5 py-0.5 rounded bg-slate-900/60 border border-slate-800 text-slate-300 font-mono text-[10px] tabular-nums"
                        >
                          {pick}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Concise Rationale */}
                <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                  {card.rationale}
                </p>
              </div>

              {/* Card Footer Actions */}
              <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyCard(card)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 text-[11px] font-mono font-semibold cursor-pointer"
                >
                  {copiedKey === card.gameKey ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === card.gameKey ? "Copied" : "Copy Picks"}</span>
                </button>
                {onSelectGame && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic("selection");
                      onSelectGame(card.gameKey);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/10 text-sky-300 text-[11px] font-mono font-bold cursor-pointer"
                  >
                    <span>Open Game</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Honest Statistical Footer Note */}
      <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 pt-1 border-t border-white/[0.05]">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        <span>
          Discipline Filter: Concentrate stakes on Sure Call 2x-4x nights, active Jackpot nights with 10/10 Stratified PB, and HIGH-conviction daily slots — skip or reduce low-EV spots.
        </span>
      </div>
    </section>
  );
}
