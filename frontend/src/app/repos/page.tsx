"use client";

import { useEffect, useState } from "react";
import { repoApi } from "@/lib/api";
import { FolderGit2, Folder } from "lucide-react";

export default function ReposPage() {
  const [repos, setRepos] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await repoApi.list();
        if (res.data) setRepos(res.data);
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
          <FolderGit2 className="w-8 h-8 text-purple-500" />
          Repositories
        </h1>
        <p className="text-zinc-500 mt-1">
          Target repositories available for pentesting
        </p>
      </div>

      <div className="card-glow p-6">
        <div className="mb-6 p-4 rounded-lg bg-zinc-800/30 border border-zinc-700/30">
          <p className="text-sm text-zinc-400">
            Place your target repositories in{" "}
            <code className="px-1.5 py-0.5 bg-zinc-800 rounded text-purple-400 text-xs">
              shannon-core/repos/
            </code>{" "}
            directory. Clone them using:
          </p>
          <pre className="mt-2 text-xs text-zinc-500 font-mono bg-zinc-900/50 p-3 rounded-lg">
            git clone https://github.com/your-org/your-repo.git ./shannon-core/repos/your-repo
          </pre>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-14 bg-zinc-800/50 rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : repos.length === 0 ? (
          <div className="text-center py-12">
            <FolderGit2 className="w-12 h-12 mx-auto mb-3 text-zinc-700" />
            <p className="text-zinc-400">No repositories found</p>
            <p className="text-xs text-zinc-600 mt-1">
              Clone a repo into shannon-core/repos/ to get started
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {repos.map((repo) => (
              <div
                key={repo}
                className="flex items-center gap-3 p-4 rounded-lg bg-zinc-800/30 border border-zinc-700/30 hover:border-purple-500/30 transition-all"
              >
                <Folder className="w-5 h-5 text-purple-400" />
                <span className="text-sm font-mono text-zinc-200">{repo}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
