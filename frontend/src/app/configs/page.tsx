"use client";

import { useEffect, useState } from "react";
import { configApi } from "@/lib/api";
import { Settings, Plus, Trash2, Save, X } from "lucide-react";

const EXAMPLE_CONFIG = `authentication:
  login_type: form
  login_url: "https://your-app.com/login"
  credentials:
    username: "test@example.com"
    password: "yourpassword"
    # totp_secret: "LB2E2RX7XFHSTGCK"  # Uncomment for 2FA
  login_flow:
    - "Type $username into the email field"
    - "Type $password into the password field"
    - "Click the 'Sign In' button"
  success_condition:
    type: url_contains
    value: "/dashboard"

rules:
  avoid:
    - description: "Skip logout"
      type: path
      url_path: "/logout"
  focus:
    - description: "Focus on API endpoints"
      type: path
      url_path: "/api"
`;

export default function ConfigsPage() {
  const [configs, setConfigs] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [isNew, setIsNew] = useState(false);
  const [newName, setNewName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadConfigs();
  }, []);

  async function loadConfigs() {
    setLoading(true);
    try {
      const res = await configApi.list();
      if (res.data) setConfigs(res.data);
    } catch {
      // OK
    } finally {
      setLoading(false);
    }
  }

  async function loadConfig(name: string) {
    setIsNew(false);
    setSelected(name);
    setMessage("");
    try {
      const res = await configApi.get(name);
      if (res.data) setContent(res.data.content);
    } catch {
      setContent("");
    }
  }

  function handleNew() {
    setIsNew(true);
    setSelected(null);
    setNewName("");
    setContent(EXAMPLE_CONFIG);
    setMessage("");
  }

  async function handleSave() {
    const name = isNew ? newName : selected;
    if (!name || !content) return;

    setSaving(true);
    try {
      await configApi.save(name, content);
      setMessage("Config saved successfully");
      await loadConfigs();
      if (isNew) {
        setIsNew(false);
        const fileName = name.endsWith(".yaml") || name.endsWith(".yml")
          ? name
          : `${name}.yaml`;
        setSelected(fileName);
      }
    } catch {
      setMessage("Failed to save config");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(name: string) {
    if (!confirm(`Delete ${name}?`)) return;
    await configApi.delete(name);
    if (selected === name) {
      setSelected(null);
      setContent("");
    }
    await loadConfigs();
  }

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Settings className="w-8 h-8 text-purple-500" />
            Configurations
          </h1>
          <p className="text-zinc-500 mt-1">
            Manage authentication & scan rule configs
          </p>
        </div>
        <button
          onClick={handleNew}
          className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-medium text-sm transition-all shadow-lg shadow-purple-500/20"
        >
          <Plus className="w-4 h-4" />
          New Config
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Config List */}
        <div className="card-glow p-4 space-y-2">
          <h3 className="text-sm font-medium text-zinc-400 px-2 mb-3">
            Config Files
          </h3>
          {loading ? (
            [1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-10 bg-zinc-800/50 rounded-lg animate-pulse"
              />
            ))
          ) : configs.length === 0 ? (
            <p className="text-xs text-zinc-600 px-2">No configs found</p>
          ) : (
            configs.map((c) => (
              <div
                key={c}
                className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-all ${
                  selected === c
                    ? "bg-purple-600/15 border border-purple-500/20"
                    : "hover:bg-zinc-800/50"
                }`}
              >
                <button
                  onClick={() => loadConfig(c)}
                  className="text-sm text-zinc-300 truncate flex-1 text-left"
                >
                  {c}
                </button>
                <button
                  onClick={() => handleDelete(c)}
                  className="p-1 rounded hover:bg-red-500/10 text-zinc-600 hover:text-red-400 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Editor */}
        <div className="lg:col-span-3 card-glow p-6">
          {isNew || selected ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                {isNew ? (
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="config-name.yaml"
                    className="px-3 py-1.5 bg-[#0a0a0f] border border-[#1e1e2e] rounded-lg text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-purple-500/50"
                  />
                ) : (
                  <h3 className="text-sm font-medium text-zinc-300">
                    {selected}
                  </h3>
                )}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setSelected(null);
                      setIsNew(false);
                      setContent("");
                    }}
                    className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-500"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white rounded-lg text-sm transition-all"
                  >
                    <Save className="w-4 h-4" />
                    {saving ? "Saving..." : "Save"}
                  </button>
                </div>
              </div>

              {message && (
                <p className="text-xs text-emerald-400">{message}</p>
              )}

              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full h-[500px] px-4 py-3 bg-[#0a0a0f] border border-[#1e1e2e] rounded-lg text-sm text-zinc-200 font-mono resize-none focus:outline-none focus:border-purple-500/50"
                spellCheck={false}
              />
            </div>
          ) : (
            <div className="flex items-center justify-center h-96 text-zinc-600">
              <div className="text-center">
                <Settings className="w-10 h-10 mx-auto mb-3 text-zinc-700" />
                <p className="text-sm">Select a config or create a new one</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
