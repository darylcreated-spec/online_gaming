"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  Copy,
  RefreshCw,
  SlidersHorizontal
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

const WEEK_SCHEDULE = [
  { dayIdx: 1, short: "Mon", cashPot2x: true, lotto: false, wfl: false },
  { dayIdx: 2, short: "Tue", cashPot2x: false, lotto: false, wfl: true },
  { dayIdx: 3, short: "Wed", cashPot2x: false, lotto: true, wfl: false },
  { dayIdx: 4, short: "Thu", cashPot2x: true, lotto: false, wfl: false },
  { dayIdx: 5, short: "Fri", cashPot2x: false, lotto: false, wfl: true },
  { dayIdx: 6, short: "Sat", cashPot2x: true, lotto: true, wfl: false },
  { dayIdx: 0, short: "Sun", cashPot2x: false, lotto: false, wfl: false }
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function getCurrentAstParts(): { isoDate: string; hour: number; minute: number } {
  const ast = new Date(Date.now() - 4 * 3600 * 1000);
  const y = ast.getUTCFullYear();
  const m = String(ast.getUTCMonth() + 1).padStart(2, "0");
  const d = String(ast.getUTCDate()).padStart(2, "0");
  return {
    isoDate: `${y}-${m}-${d}`,
    hour: ast.getUTCHours(),
    minute: ast.getUTCMinutes()
  };
}

function isPostDrawRefreshWindow(hour: number, minute: number): boolean {
  // Active NLCB draw result release windows (AST): 10:32-10:48, 13:02-13:18, 16:02-16:18, 19:02-19:20, 20:32-20:50
  if (hour === 10 && minute >= 32 && minute <= 48) return true;
  if (hour === 13 && minute >= 2 && minute <= 18) return true;
  if (hour === 16 && minute >= 2 && minute <= 18) return true;
  if (hour === 19 && minute >= 2 && minute <= 20) return true;
  if (hour === 20 && minute >= 32 && minute <= 50) return true;
  return false;
}

function accentTheme(color: PlaybookGameCard["themeColor"]) {
  switch (color) {
    case "sky":
      return {
        glow: "from-sky-500/20 via-sky-500/5 to-transparent",
        ring: "#38bdf8",
        ball: "bg-gradient-to-br from-sky-300 via-sky-500 to-blue-700 text-slate-950 shadow-[0_2px_10px_rgba(56,189,248,0.4)]",
        bonus: "bg-gradient-to-br from-rose-400 via-red-500 to-rose-700 text-white shadow-[0_2px_10px_rgba(244,63,94,0.45)]",
        border: "border-sky-500/30 hover:border-sky-400/60"
      };
    case "emerald":
      return {
        glow: "from-emerald-500/20 via-emerald-500/5 to-transparent",
        ring: "#34d399",
        ball: "bg-gradient-to-br from-emerald-300 via-emerald-500 to-teal-700 text-slate-950 shadow-[0_2px_10px_rgba(52,211,153,0.4)]",
        bonus: "bg-gradient-to-br from-amber-300 to-amber-600 text-slate-950",
        border: "border-emerald-500/30 hover:border-emerald-400/60"
      };
    case "yellow":
      return {
        glow: "from-amber-400/20 via-amber-500/5 to-transparent",
        ring: "#fbbf24",
        ball: "bg-gradient-to-br from-amber-200 via-amber-400 to-yellow-600 text-slate-950 shadow-[0_2px_10px_rgba(251,191,36,0.4)]",
        bonus: "bg-amber-500 text-slate-950",
        border: "border-amber-400/30 hover:border-amber-300/60"
      };
    case "purple":
      return {
        glow: "from-purple-500/20 via-purple-500/5 to-transparent",
        ring: "#c084fc",
        ball: "bg-gradient-to-br from-purple-300 via-purple-500 to-indigo-700 text-white shadow-[0_2px_10px_rgba(192,132,252,0.4)]",
        bonus: "bg-purple-500 text-white",
        border: "border-purple-500/30 hover:border-purple-400/60"
      };
    case "amber":
      return {
        glow: "from-orange-400/20 via-amber-500/5 to-transparent",
        ring: "#fb923c",
        ball: "bg-gradient-to-br from-amber-200 via-orange-400 to-amber-600 text-slate-950 shadow-[0_2px_10px_rgba(251,146,60,0.4)]",
        bonus: "bg-gradient-to-br from-emerald-300 via-emerald-500 to-teal-700 text-slate-950 shadow-[0_2px_10px_rgba(52,211,153,0.4)]",
        border: "border-orange-400/30 hover:border-orange-300/60"
      };
    case "rose":
      return {
        glow: "from-rose-500/20 via-rose-500/5 to-transparent",
        ring: "#fb7185",
        ball: "bg-gradient-to-br from-rose-400 via-rose-500 to-red-700 text-white shadow-[0_2px_10px_rgba(251,113,133,0.4)]",
        bonus: "bg-rose-500 text-white",
        border: "border-rose-500/30 hover:border-rose-400/60"
      };
  }
}

function actionPillStyle(tier: PlaybookActionTier): string {
  switch (tier) {
    case "PLAY_FULL":
      return "bg-emerald-500 text-slate-950 font-black shadow-[0_0_16px_rgba(16,185,129,0.4)]";
    case "STRIKE_WINDOW":
      return "bg-cyan-400 text-slate-950 font-black shadow-[0_0_14px_rgba(34,211,238,0.35)]";
    case "LEAN_SELECTIVE":
      return "bg-amber-400/20 border border-amber-400/45 text-amber-200 font-bold";
    case "LIGHT_OR_SKIP":
      return "bg-slate-800/90 border border-slate-600/60 text-slate-300 font-semibold";
    case "STOP_WIN_ONLY":
      return "bg-rose-500/20 border border-rose-400/45 text-rose-200 font-bold";
    case "HOLIDAY_PAUSE":
      return "bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold";
  }
}

/** Crisp SVG Radial Signal Index Gauge (0-100 timing & activity index, NOT win probability) */
function SignalRing({
  score,
  label,
  strokeColor
}: {
  score: number;
  label: string;
  strokeColor: string;
}) {
  const radius = 23.5;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="flex flex-col items-center shrink-0"
      title={`Signal Index ${clamped}/100 (${label}) — Daily timing, multiplier & form index. This is NOT a win percentage.`}
    >
      <div className="relative w-14 h-14 flex items-center justify-center">
        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="4"
          />
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 600ms ease-out" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
          <span className="text-xs font-black font-mono text-white tabular-nums">{clamped}</span>
          <span className="text-[8px] font-sans font-bold uppercase tracking-tight text-slate-400 mt-0.5">
            {label}
          </span>
        </div>
      </div>
      <span className="text-[9px] font-mono uppercase tracking-wider text-slate-500 -mt-0.5">
        INDEX
      </span>
    </div>
  );
}

/** Mini SVG Roulette Arc Gauge + Live Top 7 Spread Pills for Fast Cash */
function MiniWheelArc({
  hitPct,
  maxSpins,
  liveTopPockets
}: {
  hitPct: number;
  maxSpins: number;
  liveTopPockets: string[];
}) {
  const r = 22;
  const c = Math.PI * r;
  const dash = (Math.min(100, Math.max(0, hitPct)) / 100) * c;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-950/80 border border-rose-500/20 px-3 py-2">
        <div className="relative w-14 h-9 shrink-0 flex items-end justify-center">
          <svg viewBox="0 0 56 32" className="w-14 h-9 overflow-visible" aria-hidden="true">
            <path
              d="M 6 28 A 22 22 0 0 1 50 28"
              fill="none"
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="M 6 28 A 22 22 0 0 1 50 28"
              fill="none"
              stroke="#fb7185"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${c}`}
            />
          </svg>
          <span className="absolute bottom-0 text-[10px] font-black font-mono text-rose-200 tabular-nums">
            {hitPct.toFixed(0)}%
          </span>
        </div>
        <div className="flex-1 grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-lg bg-slate-900/90 py-1 px-1">
            <div className="text-[10px] text-slate-400">Numbers</div>
            <div className="text-xs font-black font-mono text-white">7</div>
          </div>
          <div className="rounded-lg bg-slate-900/90 py-1 px-1">
            <div className="text-[10px] text-slate-400">Max Spins</div>
            <div className="text-xs font-black font-mono text-amber-300">{maxSpins}</div>
          </div>
          <div className="rounded-lg bg-slate-900/90 py-1 px-1">
            <div className="text-[10px] text-slate-400">Spin-1 Win</div>
            <div className="text-xs font-black font-mono text-emerald-300">+$28</div>
          </div>
        </div>
      </div>

      {liveTopPockets.length > 0 && (
        <div className="flex items-center justify-between gap-1 rounded-xl bg-slate-950/70 border border-white/[0.05] px-2.5 py-1.5">
          {liveTopPockets.map((code, i) => (
            <span
              key={`${code}-${i}`}
              className={`w-7 h-7 rounded-full text-[11px] font-black font-mono flex items-center justify-center tabular-nums ${
                code === "0" || code === "00"
                  ? "bg-gradient-to-br from-emerald-400 to-emerald-700 text-slate-950"
                  : i === 0
                  ? "bg-gradient-to-br from-rose-400 via-rose-500 to-red-700 text-white shadow-[0_2px_8px_rgba(244,63,94,0.45)]"
                  : "bg-slate-800 border border-rose-500/30 text-rose-100"
              }`}
            >
              {code}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default function HighEvPlaybookPanel({ onSelectGame }: HighEvPlaybookPanelProps) {
  const [data, setData] = useState<HighEvPlaybookReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showTechDetails, setShowTechDetails] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const lastAstDateRef = useRef<string>("");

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
        throw new Error(json.error || "Failed to load Live Play Guide.");
      }
      const typed = json as HighEvPlaybookReport;
      lastAstDateRef.current = typed.astDateIso;
      setData(typed);
    } catch (err: any) {
      setError(err?.message || "Could not load today's guide.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Progressive auto-adaptation: refresh on mount, after any app sync, on tab focus,
  // during post-draw result windows, and automatically when AST day rolls over at midnight
  useEffect(() => {
    fetchPlaybook(false);

    const onSync = () => fetchPlaybook(true);
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        const nowAst = getCurrentAstParts();
        if (lastAstDateRef.current && nowAst.isoDate !== lastAstDateRef.current) {
          fetchPlaybook(true);
        } else if (isPostDrawRefreshWindow(nowAst.hour, nowAst.minute)) {
          fetchPlaybook(true);
        }
      }
    };

    window.addEventListener("win_concept_sync_completed", onSync);
    document.addEventListener("visibilitychange", onVisibility);

    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      const nowAst = getCurrentAstParts();
      if (lastAstDateRef.current && nowAst.isoDate !== lastAstDateRef.current) {
        fetchPlaybook(true);
      } else if (isPostDrawRefreshWindow(nowAst.hour, nowAst.minute)) {
        fetchPlaybook(true);
      }
    }, 90000);

    return () => {
      window.removeEventListener("win_concept_sync_completed", onSync);
      document.removeEventListener("visibilitychange", onVisibility);
      clearInterval(interval);
    };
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
        aria-label="Today's Live Play Guide"
        className="rounded-3xl bg-[#0a0f1a] border border-white/[0.08] p-5 sm:p-6 animate-pulse space-y-5"
      >
        <div className="h-24 rounded-2xl bg-slate-900/80" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-56 rounded-2xl bg-slate-900/70" />
          ))}
        </div>
      </section>
    );
  }

  if (error && !data) {
    return (
      <section className="rounded-2xl bg-[#0a0f1a] border border-rose-500/30 p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs font-sans text-rose-300">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Unable to load Today&apos;s Play Guide: {error}</span>
        </div>
        <button
          type="button"
          onClick={() => fetchPlaybook(true)}
          className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-200 hover:border-rose-400/50 cursor-pointer"
        >
          Retry
        </button>
      </section>
    );
  }

  if (!data) return null;

  const scPct = data.cashPotMultiplierProof.sureCallPaybackPct;
  const stdPct = data.cashPotMultiplierProof.standardPaybackPct;
  const maxBar = Math.max(100, scPct, stdPct);

  return (
    <section
      aria-label="Today's Adaptive Play Guide"
      className="relative overflow-hidden rounded-3xl bg-[#080d18] border border-white/[0.1] p-5 sm:p-6 space-y-6 shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
    >
      {/* Subtle Ambient Architectural Mesh Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-sky-500/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-20 w-80 h-80 rounded-full bg-emerald-500/10 blur-3xl"
      />

      {/* TOP HERO COMMAND ROW */}
      <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Plain-English Hero Spotlight + 7-Day Power Calendar */}
        <div className="lg:col-span-8 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-semibold font-sans">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Auto-Adapting Guide
                </span>
                <span className="text-xs font-medium text-slate-400 font-sans">
                  {data.astWeekday} · {data.astTimeLabel}
                </span>
                {data.totalLiveDrawsAdapted > 0 && (
                  <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.08] text-[11px] font-sans text-slate-300">
                    Learned from {data.totalLiveDrawsAdapted} live draws
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("selection");
                    setShowTechDetails((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-sans font-semibold transition cursor-pointer focus:outline-none ${
                    showTechDetails
                      ? "bg-sky-500/20 border-sky-400/50 text-sky-200"
                      : "bg-slate-900/80 border-white/10 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>{showTechDetails ? "Hide Math" : "Math Details"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => fetchPlaybook(true)}
                  disabled={refreshing}
                  aria-label="Refresh live picks"
                  className="p-1.5 rounded-full bg-slate-900/80 border border-white/10 text-slate-300 hover:text-white hover:border-white/25 transition cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-emerald-400" : ""}`} />
                </button>
              </div>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white font-sans leading-tight">
              {data.spotlightTitle}
            </h2>
            <p className="text-sm text-slate-300 font-sans max-w-2xl leading-relaxed">
              {data.spotlightSubtitle}
            </p>

            {/* Proactive Tomorrow Holiday Heads-Up Banner */}
            {data.tomorrowHoliday?.isHoliday && !data.holidayPause.isHoliday && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-200 text-xs font-sans font-medium">
                <Calendar className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                <span>
                  Holiday Notice: No NLCB draws tomorrow ({data.tomorrowHoliday.name} · {data.tomorrowHoliday.dateIso}).
                </span>
              </div>
            )}
          </div>

          {/* Visual 7-Day Power Calendar Strip */}
          <div className="space-y-1.5">
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {WEEK_SCHEDULE.map((d) => {
                const isToday = d.dayIdx === data.astDayIndex;
                return (
                  <div
                    key={d.short}
                    className={`rounded-xl px-1.5 py-2 text-center border transition-all ${
                      isToday
                        ? "bg-white/[0.1] border-sky-400/70 shadow-[0_0_20px_rgba(56,189,248,0.2)]"
                        : "bg-[#0c1322]/90 border-white/[0.06]"
                    }`}
                  >
                    <div
                      className={`text-[11px] font-sans font-bold ${
                        isToday ? "text-white" : "text-slate-400"
                      }`}
                    >
                      {d.short}
                    </div>
                    <div className="mt-1.5 flex items-center justify-center gap-1 h-2">
                      {d.cashPot2x && (
                        <span
                          title="Cash Pot 2x-4x Multiplier"
                          className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]"
                        />
                      )}
                      {d.lotto && (
                        <span
                          title="Lotto Plus Jackpot"
                          className="w-2 h-2 rounded-full bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.8)]"
                        />
                      )}
                      {d.wfl && (
                        <span
                          title="Win For Life"
                          className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.8)]"
                        />
                      )}
                      {!d.cashPot2x && !d.lotto && !d.wfl && (
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-700" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-sans text-slate-400 px-0.5">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" /> Cash Pot 2x–4x
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-sky-400" /> Lotto Plus
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" /> Win For Life
              </span>
            </div>
          </div>
        </div>

        {/* Right: Visual Cash Pot Multiplier Advantage Graphic */}
        <div className="lg:col-span-4 rounded-2xl bg-gradient-to-br from-[#0e1729] to-[#0a1220] border border-white/[0.08] p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-emerald-300 font-sans">
                Smart Timing Advantage
              </div>
              <div className="text-sm font-bold text-white font-sans mt-0.5">
                Cash Pot Return by Day Type
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold font-sans shrink-0 ${
                data.isCashPotSureCallDay
                  ? "bg-emerald-500 text-slate-950 shadow-[0_0_14px_rgba(16,185,129,0.45)]"
                  : "bg-slate-800 text-slate-300 border border-white/10"
              }`}
            >
              {data.isCashPotSureCallDay ? "2x–4x Tonight" : `Next: ${data.nextSureCallDayLabel}`}
            </span>
          </div>

          <div className="space-y-3">
            {/* Bar 1: Multiplier Nights */}
            <div className="space-y-1">
              <div className="flex items-baseline justify-between text-xs font-sans">
                <span className="text-slate-200 font-semibold">
                  Mon / Thu / Sat (2x–4x)
                </span>
                <span className="font-mono font-black text-emerald-300 tabular-nums">
                  {scPct > 0 ? `${scPct}%` : "2x–4x"}
                </span>
              </div>
              <div className="h-3 rounded-full bg-slate-900/90 overflow-hidden p-0.5 border border-white/[0.05]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-300 shadow-[0_0_12px_rgba(52,211,153,0.55)]"
                  style={{ width: `${Math.max(18, Math.min(100, (scPct / maxBar) * 100))}%` }}
                />
              </div>
            </div>

            {/* Bar 2: Standard 1x Nights */}
            <div className="space-y-1">
              <div className="flex items-baseline justify-between text-xs font-sans">
                <span className="text-slate-400">Regular 1x Nights</span>
                <span className="font-mono font-bold text-slate-400 tabular-nums">
                  {stdPct > 0 ? `${stdPct}%` : "1x"}
                </span>
              </div>
              <div className="h-3 rounded-full bg-slate-900/90 overflow-hidden p-0.5 border border-white/[0.05]">
                <div
                  className="h-full rounded-full bg-slate-600/80"
                  style={{ width: `${Math.max(12, Math.min(100, (stdPct / maxBar) * 100))}%` }}
                />
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-400 font-sans leading-relaxed">
            Real tracked draws show{" "}
            <strong className="text-slate-200">{data.cashPotMultiplierProof.advantageMultiple}× higher returns</strong>{" "}
            on multiplier nights ({data.cashPotMultiplierProof.sureCallDraws} vs {data.cashPotMultiplierProof.standardDraws} draws). Updates after every draw.
          </p>
        </div>
      </div>

      {/* 6 PROGRESSIVE GRAPHICAL GAME CARDS (PRIORITY ORDERED) */}
      <div className="relative grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.cards.map((card) => {
          const theme = accentTheme(card.themeColor);
          return (
            <article
              key={card.gameKey}
              className={`group relative overflow-hidden rounded-2xl bg-[#0c1322]/95 border p-4 sm:p-5 flex flex-col justify-between space-y-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(0,0,0,0.45)] ${theme.border}`}
            >
              {/* Subtle Corner Gradient Sheen */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b ${theme.glow}`}
              />

              <div className="relative space-y-3">
                {/* Header: Real Game Icon + Title + Radial Visual Gauge */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={card.iconSrc}
                      alt={card.gameName}
                      className="w-11 h-11 rounded-xl object-contain bg-slate-950/80 border border-white/10 p-1 shrink-0 shadow-md"
                    />
                    <div className="min-w-0">
                      <h3 className="text-base font-extrabold text-white font-sans leading-tight">
                        {card.gameName}
                      </h3>
                      <div className="text-xs text-slate-400 font-sans mt-0.5">
                        {card.drawTimeLabel}
                      </div>
                    </div>
                  </div>
                  <SignalRing
                    score={card.signalScore}
                    label={card.signalWord}
                    strokeColor={theme.ring}
                  />
                </div>

                {/* Crisp Action Pill + Draw # */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-sans tracking-tight ${actionPillStyle(
                      card.actionTier
                    )}`}
                  >
                    {card.actionLabel}
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    {card.drawNumberLabel}
                  </span>
                </div>

                {/* Progressive Live Form Pulse + Last Draw Recap */}
                <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-950/75 border border-white/[0.06] px-2.5 py-1.5">
                  <span
                    className={`text-[11px] font-sans leading-snug ${
                      card.lastDrawHit ? "text-emerald-300 font-semibold" : "text-slate-400"
                    }`}
                    title={card.lastDrawRecap}
                  >
                    {card.lastDrawRecap}
                  </span>
                  {card.recentFormDots.length > 0 && (
                    <div className="flex items-center gap-1 shrink-0" title="Recent 5 tracked draws">
                      {card.recentFormDots.map((dot, idx) => (
                        <span
                          key={`${card.gameKey}-d-${idx}`}
                          title={dot.label}
                          className={`w-2 h-2 rounded-full ${
                            dot.hit
                              ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.85)]"
                              : "bg-slate-700"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Budget + Adapted Leader Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-sans px-0.5">
                  <span className="font-semibold text-slate-100">{card.budgetHeadline}</span>
                  {card.adaptedChampionLabel && (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-900 border border-white/10 text-slate-300 truncate max-w-[190px]" title={`Active leading model: ${card.adaptedChampionLabel}`}>
                      {card.adaptedChampionLabel}
                    </span>
                  )}
                </div>

                {/* TACTILE VISUAL PICKS AREA */}
                {card.visualType === "balls" && card.visualSlips && (
                  <div className="space-y-2">
                    {card.visualSlips.map((slip, sIdx) => (
                      <div
                        key={`${card.gameKey}-sl-${sIdx}`}
                        className="flex items-center justify-between gap-1.5 rounded-xl bg-slate-950/70 border border-white/[0.05] px-2.5 py-2"
                      >
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {slip.balls.map((b, bIdx) => (
                            <span
                              key={bIdx}
                              className={`w-7 h-7 rounded-full text-xs font-black font-mono flex items-center justify-center tabular-nums ${theme.ball}`}
                            >
                              {pad2(b)}
                            </span>
                          ))}
                        </div>
                        {slip.bonus !== undefined && (
                          <span
                            className={`px-2 h-7 rounded-full text-[11px] font-black font-mono flex items-center justify-center shrink-0 tabular-nums ${theme.bonus}`}
                          >
                            {slip.bonusLabel} {slip.bonus}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {card.visualType === "marks" && card.visualMarks && (
                  <div className="grid grid-cols-5 gap-1.5">
                    {card.visualMarks.map((mk) => (
                      <div
                        key={mk.num}
                        className="rounded-xl bg-slate-950/80 border border-amber-400/25 py-2 px-1 flex flex-col items-center text-center gap-1"
                      >
                        <span
                          className={`w-8 h-8 rounded-full text-xs font-black font-mono flex items-center justify-center tabular-nums ${theme.ball}`}
                        >
                          {pad2(mk.num)}
                        </span>
                        <span className="text-[10px] font-sans font-semibold text-slate-300 leading-tight line-clamp-2 min-h-[24px] flex items-center">
                          {mk.name}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {card.visualType === "boxes" && card.visualBoxes && (
                  <div className="grid grid-cols-5 gap-1.5">
                    {card.visualBoxes.map((box, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-slate-950/85 border border-purple-400/30 py-2.5 px-1 text-center shadow-inner"
                      >
                        <div className="text-xs font-black font-mono tracking-widest text-purple-200 tabular-nums">
                          {box.join("")}
                        </div>
                        <div className="text-[9px] font-sans text-slate-500 mt-0.5">Box</div>
                      </div>
                    ))}
                  </div>
                )}

                {card.visualType === "roulette" && card.roulettePlan && (
                  <MiniWheelArc
                    hitPct={card.roulettePlan.hitWithinCapPct}
                    maxSpins={card.roulettePlan.maxSpins}
                    liveTopPockets={card.roulettePlan.liveTopPockets}
                  />
                )}

                {/* Concise Plain-English Tip */}
                <p className="text-xs text-slate-300/90 font-sans leading-relaxed">
                  {card.plainTip}
                </p>

                {/* Optional Hidden Technical Under-The-Hood Drawer */}
                {showTechDetails && (
                  <div className="rounded-xl bg-slate-950/90 border border-sky-500/25 px-3 py-2 text-[11px] font-mono text-slate-400 space-y-1">
                    <div className="text-sky-300 font-bold">{card.technicalEngine}</div>
                    <div>{card.technicalNote}</div>
                  </div>
                )}
              </div>

              {/* Clean Footer Actions */}
              <div className="relative pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyCard(card)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-white/10 text-slate-200 text-xs font-sans font-semibold transition cursor-pointer"
                >
                  {copiedKey === card.gameKey ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-white text-xs font-sans font-bold transition cursor-pointer"
                  >
                    <span>Open</span>
                    <ArrowRight className="w-3.5 h-3.5 text-sky-400" />
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
