"use client";

import type { AgentMetrics } from "@/lib/api";
import { StatusBadge } from "./status-badge";
import { formatDuration, formatCost } from "@/lib/utils";
import {
  Search,
  Eye,
  Bug,
  Swords,
  FileText,
  Shield,
  Globe,
  Lock,
  Key,
  Server,
} from "lucide-react";

const agentIcons: Record<string, React.ComponentType<{ className?: string }>> =
  {
    "pre-recon": Search,
    recon: Eye,
    "injection-vuln": Bug,
    "injection-exploit": Swords,
    "xss-vuln": Globe,
    "xss-exploit": Swords,
    "auth-vuln": Lock,
    "auth-exploit": Key,
    "ssrf-vuln": Server,
    "ssrf-exploit": Swords,
    "authz-vuln": Shield,
    "authz-exploit": Key,
    report: FileText,
  };

interface AgentCardProps {
  agent: AgentMetrics;
}

export function AgentCard({ agent }: AgentCardProps) {
  const Icon = agentIcons[agent.name] || Shield;

  return (
    <div className="card-glow p-4 transition-all duration-200">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div
            className={`
              w-9 h-9 rounded-lg flex items-center justify-center
              ${agent.status === "completed" ? "bg-emerald-500/15 text-emerald-400" : ""}
              ${agent.status === "in_progress" ? "bg-purple-500/15 text-purple-400" : ""}
              ${agent.status === "failed" ? "bg-red-500/15 text-red-400" : ""}
              ${agent.status === "pending" ? "bg-zinc-500/15 text-zinc-500" : ""}
              ${agent.status === "rolled-back" ? "bg-yellow-500/15 text-yellow-400" : ""}
            `}
          >
            <Icon className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-medium text-zinc-200">
              {agent.displayName || agent.name}
            </p>
            <p className="text-xs text-zinc-500 font-mono">{agent.name}</p>
          </div>
        </div>
        <StatusBadge status={agent.status} />
      </div>

      {(agent.duration || agent.cost || agent.turns) && (
        <div className="flex gap-4 text-xs text-zinc-500 mt-2 pt-2 border-t border-zinc-800/50">
          {agent.duration != null && (
            <span>⏱ {formatDuration(agent.duration)}</span>
          )}
          {agent.cost != null && <span>💰 {formatCost(agent.cost)}</span>}
          {agent.turns != null && <span>🔄 {agent.turns} turns</span>}
          {agent.model && <span className="text-zinc-600">{agent.model}</span>}
        </div>
      )}
    </div>
  );
}
