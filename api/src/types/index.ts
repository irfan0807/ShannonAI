// Shannon AI types shared between API and frontend

export type PentestStatus =
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type Phase =
  | 'pre-recon'
  | 'recon'
  | 'vulnerability-analysis'
  | 'exploitation'
  | 'reporting';

export type AgentStatus = 'pending' | 'in_progress' | 'completed' | 'failed' | 'rolled-back';

export interface AgentMetrics {
  name: string;
  displayName: string;
  status: AgentStatus;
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

export interface PentestProgress {
  workflowId: string;
  status: PentestStatus;
  currentPhase: Phase | null;
  currentAgent: string | null;
  completedAgents: string[];
  totalAgents: number;
  elapsedTime: number;
  metrics: AgentMetrics[];
  logs?: TerminalLogEntry[];
  error?: string;
}

export interface PentestConfig {
  authentication?: {
    login_type: 'form' | 'sso' | 'api' | 'basic';
    login_url: string;
    credentials: {
      username: string;
      password: string;
      totp_secret?: string;
    };
    login_flow: string[];
    success_condition: {
      type: 'url' | 'cookie' | 'element' | 'redirect';
      value: string;
    };
  };
  rules?: {
    avoid?: RuleItem[];
    focus?: RuleItem[];
  };
}

export interface RuleItem {
  description: string;
  type: 'path' | 'subdomain' | 'domain' | 'method' | 'header' | 'parameter';
  url_path: string;
}

export interface StartPentestRequest {
  url: string;
  repo: string;
  config?: string; // config file name
  outputDir?: string;
  pipelineTesting?: boolean;
  router?: boolean;
}

export interface PentestSummary {
  id: string;
  workflowId: string;
  url: string;
  repo: string;
  status: PentestStatus;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  progress?: PentestProgress;
}

export interface ReportData {
  workflowId: string;
  content: string;
  generatedAt: string;
  url: string;
  repo: string;
}

export interface ConfigFile {
  name: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface DashboardStats {
  totalPentests: number;
  activePentests: number;
  completedPentests: number;
  failedPentests: number;
  totalVulnerabilities: number;
}
