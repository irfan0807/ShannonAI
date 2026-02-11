const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  return res.json() as Promise<ApiResponse<T>>;
}

// Types matching the API
export interface PentestSummary {
  id: string;
  workflowId: string;
  url: string;
  repo: string;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  progress?: PentestProgress;
}

export interface PentestProgress {
  workflowId: string;
  status: string;
  currentPhase: string | null;
  currentAgent: string | null;
  completedAgents: string[];
  totalAgents: number;
  elapsedTime: number;
  metrics: AgentMetrics[];
  error?: string;
}

export interface AgentMetrics {
  name: string;
  displayName: string;
  status: string;
  duration?: number;
  cost?: number;
  model?: string;
  turns?: number;
  startedAt?: string;
  completedAt?: string;
}

export interface TerminalLogEntry {
  timestamp: string;
  agent: string;
  type: 'info' | 'tool' | 'result' | 'error' | 'phase' | 'system';
  content: string;
}

export interface DashboardStats {
  totalPentests: number;
  activePentests: number;
  completedPentests: number;
  failedPentests: number;
  totalVulnerabilities: number;
}

export interface ConfigFile {
  name: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

// Pentests
export const pentestApi = {
  list: () => request<PentestSummary[]>('/api/pentests'),

  get: (id: string) => request<PentestSummary>(`/api/pentests/${id}`),

  start: (data: {
    url: string;
    repo: string;
    config?: string;
    outputDir?: string;
    pipelineTesting?: boolean;
    router?: boolean;
  }) =>
    request<PentestSummary>('/api/pentests', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  cancel: (id: string) =>
    request(`/api/pentests/${id}/cancel`, { method: 'POST' }),

  delete: (id: string) =>
    request(`/api/pentests/${id}`, { method: 'DELETE' }),

  getReport: (id: string) =>
    request<{ content: string; workflowId: string }>(
      `/api/pentests/${id}/report`
    ),

  getSession: (id: string) =>
    request<Record<string, unknown>>(`/api/pentests/${id}/session`),

  getStats: () => request<DashboardStats>('/api/pentests/stats'),

  getLogs: (id: string, offset = 0) =>
    request<{ logs: TerminalLogEntry[]; offset: number }>(
      `/api/pentests/${id}/logs?offset=${offset}`
    ),
};

// Configs
export const configApi = {
  list: () => request<string[]>('/api/configs'),

  get: (name: string) => request<ConfigFile>(`/api/configs/${name}`),

  save: (name: string, content: string) =>
    request('/api/configs', {
      method: 'POST',
      body: JSON.stringify({ name, content }),
    }),

  delete: (name: string) =>
    request(`/api/configs/${name}`, { method: 'DELETE' }),
};

// Repos
export const repoApi = {
  list: () => request<string[]>('/api/repos'),
};

// WebSocket
export function createProgressWebSocket(
  workflowId: string,
  onProgress: (progress: PentestProgress) => void,
  onLogs?: (logs: TerminalLogEntry[]) => void
): WebSocket {
  const wsUrl =
    process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001/ws';
  const ws = new WebSocket(wsUrl);

  ws.onopen = () => {
    ws.send(JSON.stringify({ type: 'subscribe', workflowId }));
  };

  ws.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg.type === 'progress' && msg.workflowId === workflowId) {
        onProgress(msg.data);
      }
      if (msg.type === 'logs' && msg.workflowId === workflowId && onLogs) {
        onLogs(msg.data);
      }
    } catch {
      // ignore
    }
  };

  return ws;
}
