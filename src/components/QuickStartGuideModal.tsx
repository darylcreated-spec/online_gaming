"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  HelpCircle,
  Compass,
  BookOpen,
  ShieldCheck,
  Target,
  Cpu,
  Camera,
  Users,
  Settings,
  Gamepad2,
  Home,
  ArrowRight,
  CheckCircle2,
  Info
} from "lucide-react";

export type GuideTabKey = "start" | "tabs" | "glossary";

interface QuickStartGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: GuideTabKey;
  onNavigate?: (tab: string) => void;
}

const APP_SECTIONS = [
  {
    id: "welcome",
    title: "Home Dashboard",
    icon: Home,
    accent: "text-sky-400 border-sky-500/25 bg-sky-500/10",
    summary:
      "Start here every day. View Today's Playbook, compare exact prize odds across budgets, check the latest official draw results for all 6 NLCB games, or generate instant quick picks."
  },
  {
    id: "cashpot",
    title: "Game Pages (All 6 NLCB Games)",
    icon: Gamepad2,
    accent: "text-amber-400 border-amber-500/25 bg-amber-500/10",
    summary:
      "Open Games in the top menu for Cash Pot, Lotto Plus, Win For Life, Play Whe, Pick 4, or Fast Cash. Each page includes hot/cold stats, Strike engines, Consensus Lock, Chinapoo Dictionary (Play Whe), Ticket Builder, and full past draw archives."
  },
  {
    id: "engine-tracker",
    title: "Engines (Live Benchmark Tracker)",
    icon: Cpu,
    accent: "text-cyan-400 border-cyan-500/25 bg-cyan-500/10",
    summary:
      "Transparent scoreboard grading all active prediction models against official draws. Picks are locked before draw time and audited automatically so you can inspect verified hit rates and simulated profit/loss."
  },
  {
    id: "scanner",
    title: "Ticket Scanner & Ask the Database",
    icon: Camera,
    accent: "text-purple-400 border-purple-500/25 bg-purple-500/10",
    summary:
      "Scan or enter your printed NLCB ticket to check matches and 10% Trinidad & Tobago tax above $1,000 TT, or type everyday questions to search over 22,500 historical draws."
  },
  {
    id: "syndicate",
    title: "Group Pools (Syndicates)",
    icon: Users,
    accent: "text-violet-400 border-violet-500/25 bg-violet-500/10",
    summary:
      "Split larger 15-slip ($75) or 20-slip ($100) non-overlapping ticket sets with family or coworkers for Cash Pot, Lotto Plus, Win For Life, Play Whe, or Pick 4, and share directly via WhatsApp."
  },
  {
    id: "settings",
    title: "Settings & Live Sync",
    icon: Settings,
    accent: "text-slate-300 border-slate-500/25 bg-slate-500/10",
    summary:
      "Tap Sync Recent All to pull the latest official NLCB results into the database, inspect archive counts, or manage alerts."
  }
];

const GLOSSARY_ITEMS = [
  {
    term: "Signal Index (0 to 100)",
    meaning:
      "A daily timing and activity index combining draw schedule, Sure Call multiplier days, jackpot size, and recent tracked model form. It is NOT your chance of winning a prize."
  },
  {
    term: "Non-Overlapping (Steiner) Slips",
    meaning:
      "Mathematical slip layouts that spread your numbers with minimal repeated pairs. For the same dollar budget, non-overlapping slips cover more distinct outcomes than random quick picks."
  },
  {
    term: "Zero-Lookahead (Causal) Backtest",
    meaning:
      "Historical testing that predicts each past draw using strictly earlier draws only—never peeking at future results—so reported hit counts stay honest."
  },
  {
    term: "Conviction Gate / Percentile",
    meaning:
      "Compares today's model score separation against prior draws. High percentile means top candidates stand out more sharply than usual; neutral means scores are flatter."
  },
  {
    term: "Stratified Powerball / Independent Cash Ball",
    meaning:
      "Spreads your slips across all 10 Lotto Plus Powerballs (1–10) or ranks Win For Life's 3 Cash Balls (1–3) separately from the main pool so one bonus ball does not bottleneck your whole ticket set."
  },
  {
    term: "Sure Call Multiplier (Mon / Thu / Sat)",
    meaning:
      "Official NLCB Cash Pot days when the random Multiplier is guaranteed to land on 2x, 3x, or 4x (multiplying Match 3 and Match 4 prizes; Match 5 jackpot does not multiply)."
  },
  {
    term: "Pick 4 Straight vs. Box",
    meaning:
      "Straight wins $5,000 per $1 only if all 4 digits match in exact order. Box wins if your 4 digits appear in any order: $200 (24-Way all unique), $400 (12-Way one pair), $800 (6-Way two pairs), or $1,200 (4-Way triple)."
  },
  {
    term: "Binomial p-value",
    meaning:
      "Measures how likely pure random chance alone would match or beat a model's historical hit count. Values near 0.50–1.00 are normal random variance; values below 0.05 indicate a statistically unusual streak."
  },
  {
    term: "Shannon Entropy & Lag Autocorrelation",
    meaning:
      "Entropy measures how evenly spread recent draws are (100% = completely uniform). Lag autocorrelation checks whether specific marks tended to reappear 2–4 draws later in history."
  },
  {
    term: "Chinapoo Mark (Play Whe)",
    meaning:
      "Traditional Trinidad & Tobago Play Whe dream and symbol name associated with each mark from 01 (Centipede) through 36 (Donkey)."
  }
];

const OFFICIAL_RULES = [
  { game: "Cash Pot", format: "5 of 20 + Multiplier (1x–4x)", cost: "$5 / slip", schedule: "Daily 7:00 PM AST (Mon/Thu/Sat Sure Call 2x–4x)" },
  { game: "Lotto Plus", format: "5 of 35 + 1 of 10 Powerball", cost: "$5 / slip", schedule: "Wed & Sat 8:30 PM AST" },
  { game: "Win For Life", format: "6 of 28 + 1 of 3 Cash Ball", cost: "$10 / slip", schedule: "Tue & Fri 7:00 PM AST" },
  { game: "Play Whe", format: "1 of 36 Marks ($26 per $1)", cost: "From $1", schedule: "4x Daily: 10:30 AM, 1:00 PM, 4:00 PM, 7:00 PM" },
  { game: "Pick 4", format: "4 Digits (0–9) Straight or Box", cost: "From $1", schedule: "4x Daily: 10:30 AM, 1:00 PM, 4:00 PM, 7:00 PM" },
  { game: "Fast Cash", format: "38-Pocket Roulette (1–36, 0, 00)", cost: "From $1", schedule: "Continuous In-Store Draws" }
];

export default function QuickStartGuideModal({
  isOpen,
  onClose,
  initialTab = "start",
  onNavigate
}: QuickStartGuideModalProps) {
  const [activeTab, setActiveTab] = useState<GuideTabKey>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleJump = (tabId: string) => {
    onClose();
    if (onNavigate) onNavigate(tabId);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quickstart-guide-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0b1220] border border-sky-400/30 shadow-[0_28px_80px_-15px_rgba(0,0,0,0.95)] overflow-hidden font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3 bg-slate-950/70 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-sky-400 shrink-0">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 id="quickstart-guide-title" className="text-base sm:text-lg font-bold text-white leading-tight truncate">
                How The Win Concept Works
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Quick-start guide, tab map, official NLCB rules, and plain-English glossary
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 hover:text-white transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3-Tab Switcher */}
        <div className="px-5 py-2.5 border-b border-white/[0.07] bg-slate-950/40 flex items-center gap-2 overflow-x-auto shrink-0">
          {[
            { id: "start" as GuideTabKey, label: "1. How It Works", icon: Compass },
            { id: "tabs" as GuideTabKey, label: "2. What Each Tab Does", icon: Target },
            { id: "glossary" as GuideTabKey, label: "3. Plain-English Glossary", icon: BookOpen }
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-sky-500 text-slate-950 shadow-sm"
                    : "bg-slate-900/70 text-slate-300 hover:text-white hover:bg-slate-800 border border-white/[0.06]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {activeTab === "start" && (
            <>
              {/* 3 Steps */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    step: "01",
                    title: "Pick Your Game",
                    color: "text-sky-400 border-sky-500/25",
                    body: "Check Today's Playbook on Home to see which NLCB games draw today (and whether Cash Pot is on a Mon/Thu/Sat Sure Call 2x–4x Multiplier night)."
                  },
                  {
                    step: "02",
                    title: "Check Exact Odds",
                    color: "text-emerald-400 border-emerald-500/25",
                    body: "Use the Budget Curve & Exact Odds Planner to inspect your real chance of winning any prize, your chance of winning $0, and your total TT$ spend before buying."
                  },
                  {
                    step: "03",
                    title: "Play Smarter & Verify",
                    color: "text-amber-400 border-amber-500/25",
                    body: "Copy or print non-overlapping play slips for any official NLCB Lotto booth, then use Ticket Scanner or Engines to verify results after the draw."
                  }
                ].map((s) => (
                  <div key={s.step} className={`p-4 rounded-xl bg-slate-900/70 border ${s.color} space-y-1.5`}>
                    <div className="flex items-center gap-2">
                      <span className={`font-mono text-xs font-black px-2 py-0.5 rounded bg-slate-950 border ${s.color}`}>
                        STEP {s.step}
                      </span>
                      <h3 className="text-sm font-bold text-white">{s.title}</h3>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{s.body}</p>
                  </div>
                ))}
              </div>

              {/* Honest Math Callout */}
              <div className="p-4 rounded-xl bg-emerald-950/25 border border-emerald-500/30 space-y-2">
                <div className="flex items-center gap-2 text-emerald-300 text-sm font-bold">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>What This App Can — and Cannot — Do</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  <strong>Honest truth:</strong> Every official NLCB lottery draw is an independent game of chance. No software or math formula can guarantee winning numbers or predict random draw machines.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs text-slate-300">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>Eliminates wasted duplicate pairs across multi-slip budgets using Steiner covering designs.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>Covers all 10 Powerballs (Lotto Plus) or all 3 Cash Balls (Win For Life) evenly.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>Highlights Mon/Thu/Sat Cash Pot Sure Call 2x–4x Multiplier nights and live rollover jackpots.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>Locks every engine pick before draw time and grades every outcome transparently with zero hindsight.</span>
                  </div>
                </div>
              </div>

              {/* Quick NLCB Rules Table */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Official NLCB Trinidad &amp; Tobago Quick Reference (AST)
                </h3>
                <div className="rounded-xl border border-white/10 overflow-hidden bg-slate-950/60">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900/90 text-slate-400 uppercase font-mono text-[11px]">
                        <tr>
                          <th className="py-2.5 px-3">Game</th>
                          <th className="py-2.5 px-3">Format</th>
                          <th className="py-2.5 px-3">Cost</th>
                          <th className="py-2.5 px-3">Draw Schedule</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06] text-slate-200">
                        {OFFICIAL_RULES.map((r) => (
                          <tr key={r.game} className="hover:bg-white/[0.02]">
                            <td className="py-2 px-3 font-bold text-white whitespace-nowrap">{r.game}</td>
                            <td className="py-2 px-3 text-slate-300">{r.format}</td>
                            <td className="py-2 px-3 font-mono text-emerald-300 whitespace-nowrap">{r.cost}</td>
                            <td className="py-2 px-3 text-slate-400">{r.schedule}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>Draws run 7 days a week (including Sundays), paused only on official T&amp;T religious/public non-draw holidays.</span>
                </p>
              </div>
            </>
          )}

          {activeTab === "tabs" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {APP_SECTIONS.map((sec) => {
                const Icon = sec.icon;
                return (
                  <div
                    key={sec.id}
                    className="p-4 rounded-xl bg-slate-900/70 border border-white/10 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${sec.accent}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <h3 className="text-sm font-bold text-white">{sec.title}</h3>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{sec.summary}</p>
                    </div>
                    {onNavigate && (
                      <button
                        type="button"
                        onClick={() => handleJump(sec.id)}
                        className="self-start inline-flex items-center gap-1 text-xs font-bold text-sky-400 hover:text-sky-300 cursor-pointer"
                      >
                        <span>Open {sec.title.split(" (")[0]}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === "glossary" && (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-400 leading-relaxed">
                Seeing unfamiliar labels on the game or engine tabs? Here is what every quantitative metric means in plain English:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {GLOSSARY_ITEMS.map((item) => (
                  <div
                    key={item.term}
                    className="p-3.5 rounded-xl bg-slate-900/70 border border-white/[0.08] space-y-1"
                  >
                    <h4 className="text-xs font-bold text-sky-300">{item.term}</h4>
                    <p className="text-xs text-slate-300 leading-relaxed">{item.meaning}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-white/10 bg-slate-950/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 shrink-0">
          <span>Not affiliated with NLCB. Play responsibly and within your budget.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
