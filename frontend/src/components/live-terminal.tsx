"use client";

import { useEffect, useRef, useState } from "react";
import type { TerminalLogEntry } from "@/lib/api";
import {
  Terminal,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  Trash2,
  Search,
} from "lucide-react";

interface LiveTerminalProps {
  logs: TerminalLogEntry[];
  isRunning: boolean;
}

const TYPE_COLORS: Record<TerminalLogEntry["type"], string> = {
  info: "text-zinc-400",
  tool: "text-cyan-400",
  result: "text-emerald-400",
  error: "text-red-400",
  phase: "text-purple-400",
  system: "text-yellow-400",
};

const TYPE_PREFIXES: Record<TerminalLogEntry["type"], string> = {
  info: "INFO",
  tool: "EXEC",
  result: "  OK",
  error: " ERR",
  phase: ">>>>",
  system: " SYS",
};

const AGENT_COLORS: Record<string, string> = {
  "pre-recon": "text-blue-400",
  recon: "text-sky-400",
  "injection-vuln": "text-orange-400",
  "injection-exploit": "text-orange-300",
  "xss-vuln": "text-amber-400",
  "xss-exploit": "text-amber-300",
  "auth-vuln": "text-rose-400",
  "auth-exploit": "text-rose-300",
  "authz-vuln": "text-pink-400",
  "authz-exploit": "text-pink-300",
  "ssrf-vuln": "text-teal-400",
  "ssrf-exploit": "text-teal-300",
  report: "text-violet-400",
  system: "text-zinc-500",
};

export function LiveTerminal({ logs, isRunning }: LiveTerminalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);

  // Auto-scroll to bottom when new logs arrive
  useEffect(() => {
    if (autoScroll && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  // Detect manual scroll
  function handleScroll() {
    if (!containerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    const atBottom = scrollHeight - scrollTop - clientHeight < 40;
    setAutoScroll(atBottom);
  }

  // Filter logs
  const filteredLogs = logs.filter((log) => {
    if (selectedAgent && log.agent !== selectedAgent) return false;
    if (filter && !log.content.toLowerCase().includes(filter.toLowerCase())) return false;
    return true;
  });

  // Get unique agents for filter
  const agents = Array.from(new Set(logs.map((l) => l.agent))).sort();

  function formatTime(ts: string): string {
    try {
      const d = new Date(ts);
      return d.toLocaleTimeString("en-US", {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    } catch {
      return "--:--:--";
    }
  }

  return (
    <div
      className={`card-glow flex flex-col overflow-hidden transition-all duration-300 ${
        expanded ? "fixed inset-4 z-50 m-0 rounded-xl" : ""
      }`}
    >
      {/* Terminal Header */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#0c0c14] border-b border-zinc-800/80">
        <div className="flex items-center gap-3">
          {/* macOS-style dots */}
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500/80 hover:bg-red-500 transition-colors" />
            <div className="w-3 h-3 rounded-full bg-yellow-500/80 hover:bg-yellow-500 transition-colors" />
            <div className="w-3 h-3 rounded-full bg-green-500/80 hover:bg-green-500 transition-colors" />
          </div>
          <div className="flex items-center gap-2 text-zinc-400">
            <Terminal className="w-3.5 h-3.5" />
            <span className="text-xs font-medium">
              Shannon Terminal
            </span>
            {isRunning && (
              <span className="flex items-center gap-1.5 ml-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] text-emerald-400 uppercase tracking-wider font-medium">
                  Live
                </span>
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* Agent filter dropdown */}
          <select
            value={selectedAgent || ""}
            onChange={(e) => setSelectedAgent(e.target.value || null)}
            className="text-[11px] bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-zinc-400 focus:outline-none focus:border-purple-500/40 appearance-none cursor-pointer"
          >
            <option value="">All agents</option>
            {agents.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <button
            onClick={() => setShowSearch(!showSearch)}
            className="p-1.5 rounded hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors"
            title="Search"
          >
            <Search className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setExpanded(!expanded)}
            className="p-1.5 rounded hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors"
            title={expanded ? "Minimize" : "Maximize"}
          >
            {expanded ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Search bar */}
      {showSearch && (
        <div className="px-4 py-2 bg-[#0a0a12] border-b border-zinc-800/50">
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter logs..."
            className="w-full text-xs bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-purple-500/40"
            autoFocus
          />
        </div>
      )}

      {/* Terminal Body */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className={`overflow-y-auto overflow-x-hidden bg-[#08080e] font-mono text-[12px] leading-[1.7] ${
          expanded ? "flex-1" : "h-[380px]"
        }`}
      >
        {filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-zinc-600 gap-3">
            <Terminal className="w-8 h-8 opacity-40" />
            <div className="text-center">
              <p className="text-sm">
                {isRunning
                  ? "Waiting for agent output..."
                  : "No terminal logs available"}
              </p>
              <p className="text-xs text-zinc-700 mt-1">
                {isRunning
                  ? "Logs will stream here in real time"
                  : "Start a pentest to see live execution logs"}
              </p>
            </div>
          </div>
        ) : (
          <div className="p-3 space-y-0">
            {filteredLogs.map((log, i) => (
              <div
                key={i}
                className="flex gap-0 hover:bg-white/[0.02] rounded px-1 -mx-1 group"
              >
                {/* Line number */}
                <span className="text-zinc-700 select-none w-8 text-right shrink-0 pr-3 text-[11px]">
                  {i + 1}
                </span>

                {/* Timestamp */}
                <span className="text-zinc-600 shrink-0 w-[70px] text-[11px]">
                  {formatTime(log.timestamp)}
                </span>

                {/* Type badge */}
                <span
                  className={`shrink-0 w-[42px] text-[10px] font-bold tracking-tight ${TYPE_COLORS[log.type]}`}
                >
                  {TYPE_PREFIXES[log.type]}
                </span>

                {/* Agent */}
                <span
                  className={`shrink-0 w-[130px] text-[11px] truncate ${
                    AGENT_COLORS[log.agent] || "text-zinc-500"
                  }`}
                >
                  [{log.agent}]
                </span>

                {/* Content */}
                <span
                  className={`flex-1 break-all ${
                    log.type === "error"
                      ? "text-red-300/90"
                      : log.type === "phase"
                        ? "text-purple-300 font-semibold"
                        : log.type === "tool"
                          ? "text-cyan-300/80"
                          : log.type === "result"
                            ? "text-emerald-300/80"
                            : "text-zinc-400"
                  }`}
                >
                  {log.content}
                </span>
              </div>
            ))}

            {/* Blinking cursor */}
            {isRunning && (
              <div className="flex items-center gap-0 px-1 mt-0.5">
                <span className="text-zinc-700 select-none w-8 text-right pr-3 text-[11px]">
                  {filteredLogs.length + 1}
                </span>
                <span className="w-[70px]" />
                <span className="w-[42px]" />
                <span className="w-[130px]" />
                <span className="w-2 h-4 bg-purple-500/80 animate-pulse rounded-sm" />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer status bar */}
      <div className="flex items-center justify-between px-4 py-1.5 bg-[#0c0c14] border-t border-zinc-800/80 text-[10px] text-zinc-600">
        <span>
          {filteredLogs.length} line{filteredLogs.length !== 1 ? "s" : ""}
          {filter || selectedAgent
            ? ` (filtered from ${logs.length})`
            : ""}
        </span>
        <div className="flex items-center gap-3">
          {!autoScroll && (
            <button
              onClick={() => {
                setAutoScroll(true);
                containerRef.current?.scrollTo({
                  top: containerRef.current.scrollHeight,
                  behavior: "smooth",
                });
              }}
              className="flex items-center gap-1 text-purple-400 hover:text-purple-300 transition-colors"
            >
              <ChevronDown className="w-3 h-3" />
              Scroll to bottom
            </button>
          )}
          <span>UTF-8</span>
          <span>zsh</span>
        </div>
      </div>
    </div>
  );
}
