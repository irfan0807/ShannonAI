"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { pentestApi, type PentestSummary } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { FileText, Download, Shield } from "lucide-react";

export default function ReportsListPage() {
  const [pentests, setPentests] = useState<PentestSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await pentestApi.list();
        if (res.data) {
          setPentests(
            res.data.filter((p) => p.status === "completed")
          );
        }
      } catch {
        // API error
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <FileText className="w-8 h-8 text-purple-500" />
          Reports
        </h1>
        <p className="text-zinc-500 mt-1">
          Security assessment reports from completed pentests
        </p>
      </div>

      <div className="space-y-3">
        {loading ? (
          [1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 bg-zinc-800/50 rounded-xl animate-pulse"
            />
          ))
        ) : pentests.length === 0 ? (
          <div className="card-glow p-16 text-center">
            <Shield className="w-12 h-12 mx-auto mb-3 text-zinc-700" />
            <p className="text-zinc-400">No completed reports yet</p>
            <p className="text-xs text-zinc-600 mt-1">
              Reports appear here after a pentest completes
            </p>
          </div>
        ) : (
          pentests.map((p) => (
            <div
              key={p.id}
              className="card-glow p-5 flex items-center justify-between"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-zinc-200">
                    {p.url}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {p.repo} · Completed {formatDate(p.completedAt || p.updatedAt)}
                  </p>
                </div>
              </div>
              <Link
                href={`/pentests/${p.id}/report`}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600/10 border border-purple-500/20 text-purple-400 hover:bg-purple-600/20 text-sm transition-colors"
              >
                <Download className="w-4 h-4" />
                View Report
              </Link>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
