"use client";

import React, { useState, useEffect } from "react";
import { 
  BarChart2, 
  Calendar, 
  RefreshCw, 
  Cpu, 
  Search, 
  ChevronLeft, 
  ChevronRight,
  Award,
  Clock,
  Copy,
  Check,
  Zap,
  TrendingUp,
  Activity,
  Layers,
  Brain,
  HelpCircle,
  Binary,
  ShieldCheck,
  Printer,
  Crosshair,
  GitMerge,
  Sliders
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell
} from "recharts";
import { Pick4MathPrediction, Pick4BacktestResult } from "@/lib/pick4_math_engine";
import GameHeaderBanner from "@/components/GameHeaderBanner";
import Pick4Diff9Panel from "@/components/Pick4Diff9Panel";
import Pick4AuditPanel from "@/components/Pick4AuditPanel";
import Pick4ForensicPanel from "@/components/Pick4ForensicPanel";
import Pick4OmniBoxPanel from "@/components/Pick4OmniBoxPanel";
import Lucky7EnginePanel from "@/components/Lucky7EnginePanel";
import UniversalRngLabPanel from "@/components/UniversalRngLabPanel";
import CrossEngineConsensusPanel from "@/components/CrossEngineConsensusPanel";
import BetSlipExportModal from "@/components/BetSlipExportModal";
import { copyTextToClipboard } from "@/lib/export_helpers";

interface Pick4Draw {
  id: number;
  draw_number: number;
  draw_date: string;
  draw_time_slot: string;
  digit1: number;
  digit2: number;
  digit3: number;
  digit4: number;
}

export default function Pick4Tab() {
  const [activeSubTab, setActiveSubTab] = useState<"dashboard" | "omni-box" | "consensus" | "lucky7" | "rng-lab" | "math" | "diff-9" | "audit" | "forensic" | "backtest" | "archive" | "explain">("dashboard");
  const [draws, setDraws] = useState<Pick4Draw[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [selectedPick4Draw, setSelectedPick4Draw] = useState<Pick4Draw | null>(null);

  // Math engine state
  const [mathData, setMathData] = useState<Pick4MathPrediction | null>(null);
  const [backtestData, setBacktestData] = useState<Pick4BacktestResult | null>(null);
  const [mathLoading, setMathLoading] = useState(true);
  const [backtestLoading, setBacktestLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string>("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);

  // Archive filters
  const [search, setSearch] = useState("");
  const [slotFilter, setSlotFilter] = useState("");
  const [digitFilter, setDigitFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalDraws, setTotalDraws] = useState(0);

  const fetchStats = async () => {
    try {
      setStatsLoading(true);
      const res = await fetch("/api/pick4/stats", { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setStats(data);
      }
    } catch (e) {
      console.error("Error fetching Pick 4 stats:", e);
    } finally {
      setStatsLoading(false);
    }
  };

  const fetchDraws = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "16",
        search,
        slot: slotFilter,
        digit: digitFilter
      });
      const res = await fetch(`/api/pick4/draws?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setDraws(data.draws);
        setTotalPages(data.pagination.pages);
        setTotalDraws(data.pagination.total);
      }
    } catch (err) {
      console.error("Error fetching Pick 4 draws:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMathEngine = async (runBacktest: boolean = false) => {
    try {
      if (runBacktest) setBacktestLoading(true);
      else setMathLoading(true);

      const params = new URLSearchParams();
      if (selectedSlot) params.set("slot", selectedSlot);
      if (runBacktest) {
        params.set("backtest", "true");
        params.set("sampleSize", "100");
      }

      const res = await fetch(`/api/pick4/math-engine?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setMathData(data.prediction);
        if (data.backtest) {
          setBacktestData(data.backtest);
        }
      }
    } catch (err) {
      console.error("Error fetching Pick 4 math engine:", err);
    } finally {
      setMathLoading(false);
      setBacktestLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchMathEngine(false);
  }, []);

  useEffect(() => {
    fetchDraws();
  }, [page, search, slotFilter, digitFilter]);

  useEffect(() => {
    fetchMathEngine(false);
  }, [selectedSlot]);

  const copyToClipboard = async (text: string, id: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const slots = ["MORNING", "MIDDAY", "AFTERNOON", "EVENING"];

  const latestDrawItem = stats?.latestDraw || (draws.length > 0 ? draws[0] : null);

  return (
    <div className="space-y-6">
      {/* Game Hero Header Banner */}
      <GameHeaderBanner
        game="pick4"
        title="Pick 4"
        subtitle="Pick 4 digits from 0 to 9. Draws 4 times daily from Monday to Sunday starting at $1.00 per play. Play Exact Order or 24-Way Box."
        themeColor="purple"
        iconSrc="/images/pick_four_icon.png"
        totalDrawsCount={stats?.totalDraws || totalDraws}
        loading={statsLoading}
        latestDraw={
          latestDrawItem
            ? {
                draw_number: latestDrawItem.draw_number,
                draw_date: latestDrawItem.draw_date,
                time_slot: latestDrawItem.draw_time_slot,
                winning_display: (
                  <div className="flex items-center gap-1.5">
                    {[latestDrawItem.digit1, latestDrawItem.digit2, latestDrawItem.digit3, latestDrawItem.digit4].map((d: number, idx: number) => (
                      <span
                        key={idx}
                        className="w-7 h-7 rounded-lg bg-purple-500/20 border border-purple-400 text-purple-200 font-black text-sm flex items-center justify-center font-mono shadow-[0_0_8px_rgba(168,85,247,0.4)]"
                      >
                        {d}
                      </span>
                    ))}
                    <span className="text-xs text-gray-400 font-mono ml-1">
                      (Sum: {Number(latestDrawItem.digit1) + Number(latestDrawItem.digit2) + Number(latestDrawItem.digit3) + Number(latestDrawItem.digit4)})
                    </span>
                  </div>
                ),
              }
            : null
        }
      />

      {/* Subtab Navigator */}
      <div className="flex bg-slate-900/60 p-1 rounded-xl border border-purple-500/20 w-full md:w-fit mb-6 overflow-x-auto flex-nowrap scrollbar-none gap-1">
        <button
          onClick={() => setActiveSubTab("dashboard")}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold font-mono tracking-wider transition-all whitespace-nowrap cursor-pointer ${
            activeSubTab === "dashboard"
              ? "bg-purple-500 text-slate-950 font-black shadow-[0_0_15px_rgba(168,85,247,0.3)]"
              : "text-gray-400 hover:text-purple-300 hover:bg-purple-500/10"
          }`}
        >
          <BarChart2 className="w-3.5 h-3.5" />
          DASHBOARD & STATS
        </button>

        <button
          onClick={() => setActiveSubTab("omni-box")}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold font-mono tracking-wider transition-all whitespace-nowrap cursor-pointer ${
            activeSubTab === "omni-box"
              ? "bg-gradient-to-r from-purple-500 to-fuchsia-500 text-slate-950 font-black shadow-[0_0_15px_rgba(168,85,247,0.45)]"
              : "text-fuchsia-300/95 hover:text-fuchsia-200 hover:bg-purple-500/15"
          }`}
        >
          <Crosshair className="w-3.5 h-3.5" />
          4/4 OMNI-BOX
        </button>

        <button
          onClick={() => setActiveSubTab("consensus")}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold font-mono tracking-wider transition-all whitespace-nowrap cursor-pointer ${
            activeSubTab === "consensus"
              ? "bg-purple-500 text-slate-950 font-black shadow-[0_0_15px_rgba(168,85,247,0.3)]"
              : "text-purple-400/90 hover:text-purple-300 hover:bg-purple-500/10"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          CONSENSUS LOCK
        </button>

        <button
          onClick={() => setActiveSubTab("lucky7")}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold font-mono tracking-wider transition-all whitespace-nowrap cursor-pointer ${
            activeSubTab === "lucky7"
              ? "bg-purple-500 text-slate-950 font-black shadow-[0_0_15px_rgba(168,85,247,0.3)]"
              : "text-purple-400/90 hover:text-purple-300 hover:bg-purple-500/10"
          }`}
        >
          <GitMerge className="w-3.5 h-3.5" />
          LUCKY 7
        </button>

        <button
          onClick={() => setActiveSubTab("rng-lab")}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold font-mono tracking-wider transition-all whitespace-nowrap cursor-pointer ${
            activeSubTab === "rng-lab"
              ? "bg-purple-500 text-slate-950 font-black shadow-[0_0_15px_rgba(168,85,247,0.3)]"
              : "text-purple-400/90 hover:text-purple-300 hover:bg-purple-500/10"
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          RNG LAB
        </button>

        <button
          onClick={() => setActiveSubTab("math")}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold font-mono tracking-wider transition-all whitespace-nowrap cursor-pointer ${
            activeSubTab === "math"
              ? "bg-purple-500 text-slate-950 font-black shadow-[0_0_15px_rgba(168,85,247,0.3)]"
              : "text-purple-400/90 hover:text-purple-300 hover:bg-purple-500/10"
          }`}
        >
          <Brain className="w-3.5 h-3.5" />
          MATHEMATICAL ENGINE
        </button>

        <button
          onClick={() => setActiveSubTab("diff-9")}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold font-mono tracking-wider transition-all whitespace-nowrap cursor-pointer ${
            activeSubTab === "diff-9"
              ? "bg-purple-500 text-slate-950 font-black shadow-[0_0_15px_rgba(168,85,247,0.3)]"
              : "text-purple-400/90 hover:text-purple-300 hover:bg-purple-500/10"
          }`}
        >
          <Binary className="w-3.5 h-3.5" />
          SUM-9 QUANT ENGINE
        </button>

        <button
          onClick={() => setActiveSubTab("audit")}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold font-mono tracking-wider transition-all whitespace-nowrap cursor-pointer ${
            activeSubTab === "audit"
              ? "bg-emerald-400 text-slate-950 font-black shadow-[0_0_15px_rgba(52,211,153,0.4)]"
              : "text-emerald-400/90 hover:text-emerald-300 hover:bg-emerald-500/10"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          100% QUANT AUDIT
        </button>

        <button
          onClick={() => setActiveSubTab("forensic")}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold font-mono tracking-wider transition-all whitespace-nowrap cursor-pointer ${
            activeSubTab === "forensic"
              ? "bg-violet-500 text-slate-950 font-black shadow-[0_0_15px_rgba(139,92,246,0.4)]"
              : "text-violet-400/90 hover:text-violet-300 hover:bg-violet-500/10"
          }`}
        >
          <Binary className="w-3.5 h-3.5" />
          FORENSIC ENGINE
        </button>

        <button
          onClick={() => {
            setActiveSubTab("backtest");
            if (!backtestData) fetchMathEngine(true);
          }}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold font-mono tracking-wider transition-all whitespace-nowrap cursor-pointer ${
            activeSubTab === "backtest"
              ? "bg-purple-500 text-slate-950 font-black shadow-[0_0_15px_rgba(168,85,247,0.3)]"
              : "text-gray-400 hover:text-purple-300 hover:bg-purple-500/10"
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          PREDICTION HITS (BACKTEST)
        </button>

        <button
          onClick={() => setActiveSubTab("archive")}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold font-mono tracking-wider transition-all whitespace-nowrap cursor-pointer ${
            activeSubTab === "archive"
              ? "bg-purple-500 text-slate-950 font-black shadow-[0_0_15px_rgba(168,85,247,0.3)]"
              : "text-gray-400 hover:text-purple-300 hover:bg-purple-500/10"
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          DRAW LOG ARCHIVE
        </button>

        <button
          onClick={() => setActiveSubTab("explain")}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold font-mono tracking-wider transition-all whitespace-nowrap cursor-pointer ${
            activeSubTab === "explain"
              ? "bg-purple-500 text-slate-950 font-black shadow-[0_0_15px_rgba(168,85,247,0.3)]"
              : "text-gray-400 hover:text-purple-300 hover:bg-purple-500/10"
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          HOW IT WORKS
        </button>
      </div>

      {/* Subtab: Dashboard & Stats */}
      {activeSubTab === "dashboard" && (
        <div className="space-y-6 font-mono">
          {/* Positional Frequency Matrix */}
          <div className="p-6 rounded-2xl bg-slate-900/60 border border-purple-500/20 space-y-4">
            <h3 className="text-base font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-purple-400" />
              Global Digit Frequency Across 100% of Draws (Digits 0 to 9)
            </h3>
            <p className="text-xs text-gray-400">
              Total historical occurrence of each digit across all 4 positions in the Turso database.
            </p>

            <div className="h-64 w-full">
              {stats?.globalDigitFrequencies ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.globalDigitFrequencies} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="digit" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#020617", borderColor: "rgba(168,85,247,0.4)", borderRadius: "8px" }}
                      formatter={(val: any) => [`${val} times`, "Digit Frequency"]}
                      labelFormatter={(label) => `Digit ${label}`}
                    />
                    <Bar dataKey="count" fill="#a855f7" radius={[4, 4, 0, 0]}>
                      {stats.globalDigitFrequencies.map((entry: any) => (
                        <Cell key={entry.digit} fill="#c084fc" />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-gray-500 text-xs">
                  Computing 100% digit frequency matrix...
                </div>
              )}
            </div>
          </div>

          {/* Positional Breakdown (Pos 1 to 4) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(pos => {
              const posData = stats?.positionFrequencies?.[`pos${pos}`] || [];
              const maxFreq = Math.max(...posData.map((p: any) => p.count), 1);
              return (
                <div key={pos} className="p-4 rounded-xl bg-slate-900/60 border border-purple-500/20 space-y-3">
                  <span className="text-xs font-black text-purple-300 uppercase">Position {pos} (Digit {pos})</span>
                  <div className="space-y-1.5 text-xs">
                    {posData.map((item: any) => (
                      <div key={item.digit} className="flex items-center justify-between gap-2">
                        <span className="w-5 h-5 rounded bg-purple-500/20 text-purple-300 font-bold flex items-center justify-center text-xs shrink-0">
                          {item.digit}
                        </span>
                        <div className="flex-1 bg-slate-800 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-purple-400 h-full rounded-full"
                            style={{ width: `${(item.count / maxFreq) * 100}%` }}
                          />
                        </div>
                        <span className="text-xs text-gray-400 tabular-nums shrink-0">{item.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Patterns Breakdown */}
          {stats?.patternCounts && (
            <div className="p-6 rounded-2xl bg-slate-900/60 border border-purple-500/20 space-y-3">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                Historical Box Permutation Classifications
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-black/40 border border-white/5 rounded-xl">
                  <span className="text-gray-400 block text-xs">24-WAY (ALL 4 UNIQUE)</span>
                  <span className="text-lg font-black text-white">{stats.patternCounts.unique}</span>
                </div>
                <div className="p-3 bg-black/40 border border-white/5 rounded-xl">
                  <span className="text-gray-400 block text-xs">12-WAY (ONE PAIR)</span>
                  <span className="text-lg font-black text-purple-300">{stats.patternCounts.double}</span>
                </div>
                <div className="p-3 bg-black/40 border border-white/5 rounded-xl">
                  <span className="text-gray-400 block text-xs">4-WAY (TRIPLE)</span>
                  <span className="text-lg font-black text-white">{stats.patternCounts.triple}</span>
                </div>
                <div className="p-3 bg-black/40 border border-white/5 rounded-xl">
                  <span className="text-gray-400 block text-xs">1-WAY (QUAD / 4 EQUAL)</span>
                  <span className="text-lg font-black text-white">{stats.patternCounts.quad}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeSubTab === "omni-box" && (
        <Pick4OmniBoxPanel />
      )}

      {/* Subtab: Mathematical Engine */}
      {activeSubTab === "consensus" && (
        <CrossEngineConsensusPanel game="pick4" />
      )}

      {activeSubTab === "lucky7" && (
        <Lucky7EnginePanel game="pick4" />
      )}

      {activeSubTab === "rng-lab" && (
        <UniversalRngLabPanel game="pick4" />
      )}

      {activeSubTab === "math" && (
        <div className="space-y-6 font-mono">
          {/* Target Slot Selector */}
          <div className="flex items-center justify-between flex-wrap gap-4 bg-slate-900/60 p-4 rounded-2xl border border-purple-500/20">
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-400">Target Draw Slot:</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setSelectedSlot("")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    selectedSlot === ""
                      ? "bg-purple-500 text-slate-950 font-black"
                      : "bg-white/5 text-gray-400 hover:bg-white/10"
                  }`}
                >
                  ALL SLOTS
                </button>
                {slots.map(s => (
                  <button
                    key={s}
                    onClick={() => setSelectedSlot(s)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      selectedSlot === s
                        ? "bg-purple-500 text-slate-950 font-black"
                        : "bg-white/5 text-gray-400 hover:bg-white/10"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {mathLoading ? (
            <div className="p-12 text-center text-gray-500 text-xs">
              Computing Positional Markov Matrices and Joint Probability Distributions...
            </div>
          ) : mathData ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-sans font-semibold text-slate-300">
                  Recommended Pick 4 Plays (Straight, 24-Way Box, and 12-Way Box)
                </span>
                <button
                  type="button"
                  onClick={() => setShowExportModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-sans font-bold text-xs transition cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print or Export All 3</span>
                </button>
              </div>
              {/* Top Recommended Tickets Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Optimal Straight Ticket */}
                <div className="p-5 rounded-2xl bg-slate-900/60 border border-purple-500/30 shadow-xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 px-3 py-1 bg-purple-500/20 text-purple-300 text-xs font-bold rounded-bl-xl border-l border-b border-purple-500/30">
                    EXACT ORDER (STRAIGHT)
                  </div>
                  <span className="text-xs text-gray-400 block mb-1">
                    Maximum Joint MAP Posterior
                  </span>
                  <div className="flex items-center gap-2 my-3">
                    {mathData.optimalStraightTicket.digits.map((d, i) => (
                      <span
                        key={i}
                        className="w-11 h-11 rounded-xl bg-gradient-to-br from-purple-400 to-purple-600 text-slate-950 font-black text-xl flex items-center justify-center shadow-md"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-gray-400 border-t border-white/5 pt-3">
                    <div><span>Straight Payout:</span> <strong className="text-white">$5,000</strong></div>
                    <div><span>Confidence:</span> <strong className="text-purple-400">{mathData.optimalStraightTicket.confidenceScore}%</strong></div>
                    <div><span>Sum:</span> <strong className="text-white">{mathData.optimalStraightTicket.sum}</strong></div>
                    <div><span>Parity:</span> <strong className="text-white">{mathData.optimalStraightTicket.evenOddRatio}</strong></div>
                  </div>
                  <button
                    onClick={() => copyToClipboard(mathData.optimalStraightTicket.digitsString, "straight")}
                    className="w-full mt-4 py-2 rounded-xl bg-purple-500 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 hover:brightness-110 transition-all cursor-pointer"
                  >
                    {copiedId === "straight" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedId === "straight" ? "Copied to Clipboard" : "Copy Straight Ticket"}
                  </button>
                </div>

                {/* 2. Optimal 24-Way Box Ticket */}
                <div className="p-5 rounded-2xl bg-slate-900/60 border border-white/10 relative overflow-hidden">
                  <div className="absolute top-0 right-0 px-3 py-1 bg-white/10 text-gray-300 text-xs font-bold rounded-bl-xl border-l border-b border-white/10">
                    24-WAY BOX (ANY ORDER)
                  </div>
                  <span className="text-xs text-gray-400 block mb-1">
                    4 Distinct High-Probability Digits
                  </span>
                  <div className="flex items-center gap-2 my-3">
                    {mathData.optimalBoxTickets.twentyFourWay.digits.map((d, i) => (
                      <span
                        key={i}
                        className="w-11 h-11 rounded-xl bg-white/10 text-white font-bold text-xl flex items-center justify-center border border-white/10"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-gray-400 border-t border-white/5 pt-3">
                    <div><span>Box Payout:</span> <strong className="text-white">$208</strong></div>
                    <div><span>Box Ways:</span> <strong className="text-white">24 Ways</strong></div>
                    <div><span>Sum:</span> <strong className="text-white">{mathData.optimalBoxTickets.twentyFourWay.sum}</strong></div>
                    <div><span>Box EV:</span> <strong className="text-purple-400">${mathData.optimalBoxTickets.twentyFourWay.boxEV}</strong></div>
                  </div>
                  <button
                    onClick={() => copyToClipboard(mathData.optimalBoxTickets.twentyFourWay.digitsString, "box24")}
                    className="w-full mt-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all border border-white/10 cursor-pointer"
                  >
                    {copiedId === "box24" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedId === "box24" ? "Copied" : "Copy 24-Way Box"}
                  </button>
                </div>

                {/* 3. Optimal 12-Way Box Ticket */}
                <div className="p-5 rounded-2xl bg-slate-900/60 border border-white/10 relative overflow-hidden">
                  <div className="absolute top-0 right-0 px-3 py-1 bg-white/10 text-gray-300 text-xs font-bold rounded-bl-xl border-l border-b border-white/10">
                    12-WAY BOX (ONE PAIR)
                  </div>
                  <span className="text-xs text-gray-400 block mb-1">
                    Pair Cluster Multiplier
                  </span>
                  <div className="flex items-center gap-2 my-3">
                    {mathData.optimalBoxTickets.twelveWay.digits.map((d, i) => (
                      <span
                        key={i}
                        className="w-11 h-11 rounded-xl bg-white/10 text-white font-bold text-xl flex items-center justify-center border border-white/10"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-gray-400 border-t border-white/5 pt-3">
                    <div><span>Box Payout:</span> <strong className="text-white">$417</strong></div>
                    <div><span>Box Ways:</span> <strong className="text-white">12 Ways</strong></div>
                    <div><span>Sum:</span> <strong className="text-white">{mathData.optimalBoxTickets.twelveWay.sum}</strong></div>
                    <div><span>Box EV:</span> <strong className="text-purple-400">${mathData.optimalBoxTickets.twelveWay.boxEV}</strong></div>
                  </div>
                  <button
                    onClick={() => copyToClipboard(mathData.optimalBoxTickets.twelveWay.digitsString, "box12")}
                    className="w-full mt-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all border border-white/10 cursor-pointer"
                  >
                    {copiedId === "box12" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedId === "box12" ? "Copied" : "Copy 12-Way Box"}
                  </button>
                </div>
              </div>

              {/* Positional Probability Heatmap */}
              <div className="bg-slate-900/60 border border-purple-500/20 rounded-2xl p-6 space-y-4">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-purple-400" />
                  Positional Posterior Probabilities Heatmap (Dirichlet-Markov Matrix)
                </h4>
                <div className="overflow-x-auto sleek-scrollbar">
                  <table className="w-full text-center text-xs min-w-[580px]">
                    <thead>
                      <tr className="border-b border-white/10 text-gray-400 text-xs">
                        <th className="py-2 px-3 text-left">Position</th>
                        {Array.from({ length: 10 }, (_, i) => (
                          <th key={i} className="py-2 px-2">{i}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {[0, 1, 2, 3].map(pos => (
                        <tr key={pos} className="hover:bg-white/[0.02]">
                          <td className="py-2.5 px-3 text-left font-bold text-white">
                            Position {pos + 1}
                          </td>
                          {Array.from({ length: 10 }, (_, d) => {
                            const p = mathData.positionalProbabilities[pos][d];
                            const isMax = p === Math.max(...mathData.positionalProbabilities[pos]);
                            return (
                              <td key={d} className="py-2.5 px-2">
                                <span className={`px-2 py-1 rounded font-bold text-xs ${
                                  isMax 
                                    ? "bg-purple-500 text-slate-950 font-black shadow-sm" 
                                    : p > 0.12 
                                      ? "bg-purple-500/20 text-purple-300" 
                                      : "text-gray-500"
                                }`}>
                                  {(p * 100).toFixed(1)}%
                                </span>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* Subtab: Sum-9 Difference Quantitative Engine */}
      {activeSubTab === "diff-9" && (
        <div className="tab-content-enter">
          <Pick4Diff9Panel />
        </div>
      )}

      {/* Subtab: Prediction Hits / Backtest */}
      {activeSubTab === "backtest" && (
        <div className="space-y-6 font-mono">
          <div className="flex justify-between items-center bg-slate-900/60 p-4 rounded-xl border border-purple-500/20">
            <div>
              <h3 className="text-base font-bold text-white uppercase">Walk-Forward Accuracy Grading</h3>
              <p className="text-xs text-gray-400">Backtested against past historical Pick 4 winning draws.</p>
            </div>
            <button
              onClick={() => fetchMathEngine(true)}
              disabled={backtestLoading}
              className="px-4 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${backtestLoading ? "animate-spin" : ""}`} />
              {backtestLoading ? "Simulating..." : "Re-Run 100-Draw Backtest"}
            </button>
          </div>

          {backtestData ? (
            <div className="p-6 rounded-2xl bg-slate-900/60 border border-purple-500/20 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Activity className="w-4 h-4 text-purple-400" />
                  Out-Of-Sample Results ({backtestData.sampleSize} Evaluated Draws)
                </h4>
                <span className="text-xs px-2.5 py-1 rounded bg-purple-500/20 text-purple-300 font-bold">
                  Box Multiplier: {backtestData.boxEfficiencyRatio}x Random Baseline
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-black/40 border border-white/5">
                  <div className="text-gray-500 text-xs">STRAIGHT EXACT HITS</div>
                  <div className="text-lg font-black text-white mt-1">{backtestData.straightMatches}</div>
                  <div className="text-xs text-gray-400">Rate: {(backtestData.straightMatchRate * 100).toFixed(2)}%</div>
                </div>
                <div className="p-3 rounded-xl bg-black/40 border border-white/5">
                  <div className="text-gray-500 text-xs">BOX ANY-ORDER HITS</div>
                  <div className="text-lg font-black text-purple-400 mt-1">{backtestData.boxMatches}</div>
                  <div className="text-xs text-gray-400">Rate: {(backtestData.boxMatchRate * 100).toFixed(2)}%</div>
                </div>
                <div className="p-3 rounded-xl bg-black/40 border border-white/5">
                  <div className="text-gray-500 text-xs">3-OF-4 DIGITS MATCHED</div>
                  <div className="text-lg font-black text-white mt-1">{backtestData.threeDigitMatches}</div>
                  <div className="text-xs text-gray-400">Rate: {(backtestData.threeDigitMatchRate * 100).toFixed(2)}%</div>
                </div>
                <div className="p-3 rounded-xl bg-black/40 border border-white/5">
                  <div className="text-gray-500 text-xs">2-OF-4 DIGITS MATCHED</div>
                  <div className="text-lg font-black text-white mt-1">{backtestData.twoDigitMatches}</div>
                  <div className="text-xs text-gray-400">Rate: {(backtestData.twoDigitMatchRate * 100).toFixed(2)}%</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-gray-500 text-xs">
              Click &quot;Re-Run 100-Draw Backtest&quot; to execute out-of-sample prediction grading.
            </div>
          )}
        </div>
      )}

      {/* Subtab: Archive / Log */}
      {activeSubTab === "archive" && (
        <div className="space-y-4 font-mono">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search draw # or date..."
                className="w-full pl-9 pr-3 py-2 bg-slate-900/80 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-400"
              />
            </div>
            <div className="text-xs text-gray-400">
              Showing {draws.length} of {totalDraws} recorded draws
            </div>
          </div>

          {/* Main Content Split: Table on left, Investigation Drawer on right */}
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Table Container */}
            <div className={`transition-all duration-300 ${selectedPick4Draw ? "w-full lg:w-2/3" : "w-full"}`}>
              <div className="bg-slate-900/60 border border-white/10 rounded-2xl overflow-x-auto sleek-scrollbar max-h-[600px] relative">
                <table className="w-full text-left text-xs min-w-[480px]">
                  <thead className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur-md text-gray-400 border-b border-white/5 uppercase text-xs">
                    <tr>
                      <th className="py-3 px-4 bg-slate-950">Draw #</th>
                      <th className="py-3 px-4 bg-slate-950">Date</th>
                      <th className="py-3 px-4 bg-slate-950">Time Slot</th>
                      <th className="py-3 px-4 bg-slate-950">Digits</th>
                      <th className="py-3 px-4 bg-slate-950">Sum</th>
                      <th className="py-3 px-3 bg-slate-950 text-right">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {loading ? (
                      <tr><td colSpan={6} className="py-8 text-center text-gray-500">Loading draws...</td></tr>
                    ) : draws.length === 0 ? (
                      <tr><td colSpan={6} className="py-8 text-center text-gray-500">No draws found.</td></tr>
                    ) : (
                      draws.map(d => {
                        const isSelected = selectedPick4Draw?.id === d.id;
                        const sum = Number(d.digit1) + Number(d.digit2) + Number(d.digit3) + Number(d.digit4);
                        return (
                          <tr 
                            key={d.id} 
                            onClick={() => setSelectedPick4Draw(isSelected ? null : d)}
                            className={`cursor-pointer transition-all duration-200 ${
                              isSelected 
                                ? "bg-purple-500/15 border-l-4 border-l-purple-400 text-white shadow-inner" 
                                : "hover:bg-white/[0.03] text-gray-300"
                            }`}
                          >
                            <td className="py-3 px-4 font-bold text-white">#{d.draw_number}</td>
                            <td className="py-3 px-4 text-gray-400">{d.draw_date}</td>
                            <td className="py-3 px-4">
                              <span className="px-2 py-0.5 rounded text-xs font-bold bg-white/5 border border-white/10 text-gray-300">
                                {d.draw_time_slot}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-1.5">
                                {[d.digit1, d.digit2, d.digit3, d.digit4].map((digit, i) => (
                                  <span key={i} className={`w-6 h-6 rounded-md font-bold flex items-center justify-center text-xs transition-transform ${
                                    isSelected 
                                      ? "bg-purple-400 text-slate-950 scale-105 shadow-[0_0_8px_rgba(168,85,247,0.5)]" 
                                      : "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                                  }`}>
                                    {digit}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="py-3 px-4 font-bold text-purple-300">{sum}</td>
                            <td className="py-3 px-3 text-right">
                              <span className={`text-xs uppercase font-bold px-2 py-1 rounded transition-colors ${
                                isSelected ? "bg-purple-400/20 text-purple-300" : "text-gray-500 hover:text-white"
                              }`}>
                                {isSelected ? "Selected" : "Inspect"}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>

                {totalPages > 1 && (
                  <div className="flex items-center justify-between px-4 py-3 border-t border-white/5 text-xs text-gray-400">
                    <span>Page {page} of {totalPages}</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="p-1.5 rounded-lg border border-white/10 hover:bg-white/5 disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                        className="p-1.5 rounded-lg border border-white/10 hover:bg-white/5 disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Split-View Investigation Panel (SaaS Drawer Pattern) */}
            {selectedPick4Draw && (
              <div className="w-full lg:w-1/3 glass-panel p-5 rounded-2xl border border-purple-500/30 bg-slate-950/95 space-y-4 animate-in fade-in slide-in-from-right-4 duration-300 relative shadow-2xl shrink-0">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-purple-400" />
                    <div>
                      <h4 className="text-xs font-black uppercase text-white tracking-wider">
                        Draw #{selectedPick4Draw.draw_number} Deep-Dive
                      </h4>
                      <span className="text-xs text-slate-400">
                        {selectedPick4Draw.draw_date}, {selectedPick4Draw.draw_time_slot}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedPick4Draw(null)}
                    className="px-2 py-1 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition text-xs font-sans font-semibold cursor-pointer"
                    title="Close details panel"
                  >
                    Close
                  </button>
                </div>

                {/* Digits Display */}
                {(() => {
                  const digits = [
                    Number(selectedPick4Draw.digit1),
                    Number(selectedPick4Draw.digit2),
                    Number(selectedPick4Draw.digit3),
                    Number(selectedPick4Draw.digit4),
                  ];
                  const sum = digits.reduce((a, b) => a + b, 0);
                  const digitalRoot = 1 + ((sum - 1) % 9);
                  const uniqueCount = new Set(digits).size;

                  // Box classification
                  let boxType = "24-Way Box";
                  let boxPayout = "$200";
                  let boxOdds = "1 in 416.6";

                  if (uniqueCount === 1) {
                    boxType = "Quad (Straight Only)";
                    boxPayout = "$5,000";
                    boxOdds = "1 in 10,000";
                  } else if (uniqueCount === 2) {
                    const counts = digits.reduce((acc: any, d) => { acc[d] = (acc[d] || 0) + 1; return acc; }, {});
                    const maxCount = Math.max(...(Object.values(counts) as number[]));
                    if (maxCount === 3) {
                      boxType = "4-Way Box (3 Identical)";
                      boxPayout = "$1,200";
                      boxOdds = "1 in 2,500";
                    } else {
                      boxType = "6-Way Box (2 Pairs)";
                      boxPayout = "$800";
                      boxOdds = "1 in 1,666.6";
                    }
                  } else if (uniqueCount === 3) {
                    boxType = "12-Way Box (1 Pair)";
                    boxPayout = "$400";
                    boxOdds = "1 in 833.3";
                  }

                  const isManifoldPassed = sum >= 6 && sum <= 30;

                  return (
                    <div className="space-y-4">
                      {/* Digit Blocks */}
                      <div className="p-4 rounded-xl bg-slate-900/80 border border-white/5 flex items-center justify-center gap-2">
                        {digits.map((d, i) => (
                          <div key={i} className="w-12 h-14 rounded-xl bg-purple-500/20 border-2 border-purple-400 text-purple-200 font-black text-2xl flex flex-col items-center justify-center shadow-[0_0_12px_rgba(168,85,247,0.3)]">
                            <span>{d}</span>
                            <span className="text-xs text-gray-400 uppercase font-normal">Pos {i + 1}</span>
                          </div>
                        ))}
                      </div>

                      {/* Draw Sum and Digit Root Summary */}
                      <div className="p-3.5 rounded-xl bg-black/40 border border-white/5 space-y-2.5 font-sans">
                        <span className="text-xs font-bold text-purple-400 uppercase tracking-wider block">
                          Digit Sum and Pattern Summary
                        </span>
                        <div className="grid grid-cols-2 gap-2 text-center">
                          <div className="p-2.5 rounded-lg bg-slate-900 border border-white/5">
                            <span className="text-xs text-slate-400 block">Digit Sum</span>
                            <span className="text-base font-bold text-purple-300 font-mono">{sum}</span>
                            <span className={`text-xs block mt-0.5 font-semibold ${isManifoldPassed ? "text-emerald-400" : "text-rose-400"}`}>
                              {isManifoldPassed ? "Typical Range (6 to 30)" : "Unusual Sum"}
                            </span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-slate-900 border border-white/5">
                            <span className="text-xs text-slate-400 block">Digital Root</span>
                            <span className="text-base font-bold text-cyan-300 font-mono">{digitalRoot}</span>
                            <span className="text-xs text-slate-400 block mt-0.5">Reduced sum (1 to 9)</span>
                          </div>
                        </div>
                      </div>

                      {/* Box Permutation Details */}
                      <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/5 space-y-2 text-xs">
                        <div className="flex items-center justify-between border-b border-white/5 pb-2">
                          <span className="text-xs text-gray-400 uppercase">Permutation Type</span>
                          <span className="font-bold text-white text-xs">{boxType}</span>
                        </div>
                        <div className="flex items-center justify-between border-b border-white/5 pb-2">
                          <span className="text-xs text-gray-400 uppercase">Fixed Box Payout</span>
                          <span className="font-bold text-emerald-400 font-mono">{boxPayout}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-400 uppercase">Box Hit Odds</span>
                          <span className="font-bold text-purple-300">{boxOdds}</span>
                        </div>
                      </div>

                      {/* Parity Sequence */}
                      <div className="p-3 rounded-xl bg-black/40 border border-white/5 text-xs flex items-center justify-between text-gray-400">
                        <span>Parity Pattern:</span>
                        <div className="flex items-center gap-1 font-bold">
                          {digits.map((d, i) => (
                            <span key={i} className={`px-1.5 py-0.5 rounded text-xs ${
                              d % 2 === 0 ? "bg-sky-500/20 text-sky-300" : "bg-amber-500/20 text-amber-300"
                            }`}>
                              {d % 2 === 0 ? "E" : "O"}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Subtab: How It Works */}
      {activeSubTab === "explain" && (
        <div className="glass-panel border border-purple-500/20 p-6 rounded-2xl bg-slate-950/40 space-y-4 font-sans">
          <h3 className="text-base font-bold text-purple-400 border-b border-white/5 pb-2.5">
            How Pick 4 Analysis Works
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-300 leading-relaxed">
            <div className="space-y-2">
              <h4 className="text-sm text-purple-300 font-bold">1. Position Tracking Across 4 Models</h4>
              <p className="text-slate-300">
                Pick 4 allows repeated digits across positions 1 to 4. The app tracks recent position patterns across 4 independent models and compares every result against official draws.
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm text-purple-300 font-bold">2. Pairing 12-Way and 24-Way Box Plays</h4>
              <p className="text-slate-300">
                Each tracked card pairs <strong className="text-white">two 12-Way Box</strong> sets (covering draws with one repeated digit) with <strong className="text-white">two 24-Way Box</strong> sets (4 different digits), checked for Exact Order ($5,000), Box, Front or Back 3 ($500), and Pair hits ($50).
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm text-purple-300 font-bold">3. Balanced Digit Sum Range (11 to 23)</h4>
              <p className="text-slate-300">
                Pick 4 digit sums run from 0 to 36. Most winning draws fall between <strong className="text-white">11 and 23</strong>, so candidate plays stay inside this balanced middle zone.
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm text-purple-300 font-bold">4. Automatic 4-Draw Verification</h4>
              <p className="text-slate-300">
                After the Morning (10:30 AM), Midday (1:00 PM), Afternoon (4:00 PM), and Evening (7:00 PM) draws, the <strong className="text-white">Engines</strong> tab checks every tracked pick and updates verified hit rates automatically.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Subtab: 100% Quant Audit Panel */}
      {activeSubTab === "audit" && <Pick4AuditPanel />}

      {/* Subtab: Forensic Engine Panel */}
      {activeSubTab === "forensic" && <Pick4ForensicPanel />}

      {mathData && (
        <BetSlipExportModal
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          gameKey="pick4"
          gameName="Pick 4"
          targetDrawNumber={latestDrawItem?.draw_number ? latestDrawItem.draw_number + 1 : undefined}
          slips={[
            mathData.optimalStraightTicket.digits,
            mathData.optimalBoxTickets.twentyFourWay.digits,
            mathData.optimalBoxTickets.twelveWay.digits
          ]}
          playLabels={[
            "Straight (Exact Order)",
            "24-Way Box (Any Order)",
            "12-Way Twin Box (Any Order)"
          ]}
          unitCostTT={1}
        />
      )}
    </div>
  );
}
