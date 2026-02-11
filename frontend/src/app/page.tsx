"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  pentestApi,
  type DashboardStats,
  type PentestSummary,
} from "@/lib/api";
import { StatsGrid } from "@/components/stats-grid";
import { StatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/utils";
import { ArrowRight, Plus, Shield, Zap } from "lucide-react";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalPentests: 0,
    activePentests: 0,
    completedPentests: 0,
    failedPentests: 0,
    totalVulnerabilities: 0,
  });
  const [recentPentests, setRecentPentests] = useState<PentestSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [statsRes, pentestsRes] = await Promise.all([
          pentestApi.getStats(),
          pentestApi.list(),
        ]);
        if (statsRes.data) setStats(statsRes.data);
        if (pentestsRes.data) setRecentPentests(pentestsRes.data.slice(0, 5));
      } catch {
        // API may not be running yet
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Shield className="w-8 h-8 text-purple-500" />
            Dashboard
          </h1>
          <p className="text-zinc-500 mt-1">
            Monitor your AI-powered penetration testing operations
          </p>
        </div>
        <Link
          href="/pentests/new"
          className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-medium text-sm transition-all shadow-lg shadow-purple-500/20 hover:shadow-purple-500/30"
        >
          <Plus className="w-4 h-4" />
          New Pentest
        </Link>
      </div>

      {/* Stats */}
      <StatsGrid stats={stats} />

      {/* Quick Actions + Recent Pentests */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <div className="card-glow p-6">
          <h2 className="text-lg font-semibold text-white mb-4">
            Quick Actions
          </h2>
          <div className="space-y-3">
            <Link
              href="/pentests/new"
              className="flex items-center gap-3 p-3 rounded-lg bg-purple-600/10 border border-purple-500/20 hover:bg-purple-600/20 transition-all group"
            >
              <Zap className="w-5 h-5 text-purple-400" />
              <div className="flex-1">
                <p className="text-sm font-medium text-zinc-200">
                  Launch Pentest
                </p>
                <p className="text-xs text-zinc-500">
                  Start a new security assessment
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-purple-400 transition-colors" />
            </Link>

            <Link
              href="/configs"
              className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50 border border-zinc-700/50 hover:bg-zinc-800 transition-all group"
            >
              <Shield className="w-5 h-5 text-zinc-400" />
              <div className="flex-1">
                <p className="text-sm font-medium text-zinc-200">
                  Manage Configs
                </p>
                <p className="text-xs text-zinc-500">
                  Authentication & scan rules
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-zinc-400 transition-colors" />
            </Link>
          </div>
        </div>

        {/* Recent Pentests */}
        <div className="card-glow p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">
              Recent Pentests
            </h2>
            <Link
              href="/pentests"
              className="text-sm text-purple-400 hover:text-purple-300 transition-colors"
            >
              View all →
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 bg-zinc-800/50 rounded-lg animate-pulse"
                />
              ))}
            </div>
          ) : recentPentests.length === 0 ? (
            <div className="text-center py-12 text-zinc-500">
              <Shield className="w-12 h-12 mx-auto mb-3 text-zinc-700" />
              <p className="text-sm">No pentests yet</p>
              <p className="text-xs mt-1">
                Launch your first pentest to get started
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentPentests.map((pentest) => (
                <Link
                  key={pentest.id}
                  href={`/pentests/${pentest.id}`}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-zinc-800/50 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center text-xs font-mono text-zinc-400">
                      {pentest.repo.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-zinc-200 group-hover:text-white transition-colors">
                        {pentest.url}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {pentest.repo} · {formatDate(pentest.createdAt)}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={pentest.status} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
