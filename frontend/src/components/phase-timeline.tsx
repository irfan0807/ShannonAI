"use client";

import { getPhaseLabel } from "@/lib/utils";

const PHASES = [
  "pre-recon",
  "recon",
  "vulnerability-analysis",
  "exploitation",
  "reporting",
];

interface PhaseTimelineProps {
  currentPhase: string | null;
  completedAgents: string[];
  totalAgents: number;
}

export function PhaseTimeline({
  currentPhase,
  completedAgents,
  totalAgents,
}: PhaseTimelineProps) {
  const currentIdx = currentPhase ? PHASES.indexOf(currentPhase) : -1;
  const progress =
    totalAgents > 0 ? (completedAgents.length / totalAgents) * 100 : 0;

  return (
    <div className="space-y-4">
      {/* Overall progress bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs text-zinc-400">
          <span>Overall Progress</span>
          <span>
            {completedAgents.length}/{totalAgents} agents
          </span>
        </div>
        <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-purple-600 to-violet-500 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Phase steps */}
      <div className="flex items-center gap-1">
        {PHASES.map((phase, idx) => {
          const isCompleted = idx < currentIdx;
          const isCurrent = idx === currentIdx;
          const isPending = idx > currentIdx;

          return (
            <div key={phase} className="flex-1 flex flex-col items-center">
              <div className="flex items-center w-full">
                <div
                  className={`
                    w-full h-1 rounded-full transition-all duration-300
                    ${isCompleted ? "bg-emerald-500" : ""}
                    ${isCurrent ? "bg-purple-500 animate-pulse" : ""}
                    ${isPending ? "bg-zinc-800" : ""}
                  `}
                />
              </div>
              <span
                className={`
                  mt-2 text-[10px] font-medium text-center leading-tight
                  ${isCompleted ? "text-emerald-400" : ""}
                  ${isCurrent ? "text-purple-400" : ""}
                  ${isPending ? "text-zinc-600" : ""}
                `}
              >
                {getPhaseLabel(phase)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
