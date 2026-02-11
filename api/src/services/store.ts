import fs from 'fs/promises';
import path from 'path';
import type {
  PentestSummary,
  PentestStatus,
  DashboardStats,
  TerminalLogEntry,
} from '../types/index.js';

const SHANNON_CORE_PATH = process.env.SHANNON_CORE_PATH || '../shannon-core';

// In-memory store for pentest records (in production use a database)
const pentestStore = new Map<string, PentestSummary>();

export function savePentest(pentest: PentestSummary): void {
  pentestStore.set(pentest.id, pentest);
}

export function getPentest(id: string): PentestSummary | undefined {
  return pentestStore.get(id);
}

export function getPentestByWorkflowId(
  workflowId: string
): PentestSummary | undefined {
  for (const pentest of pentestStore.values()) {
    if (pentest.workflowId === workflowId) return pentest;
  }
  return undefined;
}

export function getAllPentests(): PentestSummary[] {
  return Array.from(pentestStore.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function updatePentestStatus(
  id: string,
  status: PentestStatus,
  extra?: Partial<PentestSummary>
): void {
  const pentest = pentestStore.get(id);
  if (pentest) {
    pentest.status = status;
    pentest.updatedAt = new Date().toISOString();
    if (extra) Object.assign(pentest, extra);
    pentestStore.set(id, pentest);
  }
}

export function deletePentest(id: string): boolean {
  return pentestStore.delete(id);
}

export function getDashboardStats(): DashboardStats {
  const pentests = getAllPentests();
  return {
    totalPentests: pentests.length,
    activePentests: pentests.filter((p) => p.status === 'running').length,
    completedPentests: pentests.filter((p) => p.status === 'completed').length,
    failedPentests: pentests.filter((p) => p.status === 'failed').length,
    totalVulnerabilities: 0, // TODO: parse from reports
  };
}

export async function getReport(
  workflowId: string
): Promise<string | null> {
  const auditLogsPath = path.resolve(SHANNON_CORE_PATH, 'audit-logs');

  try {
    const dirs = await fs.readdir(auditLogsPath);
    // Find directory matching the workflow
    const matchingDir = dirs.find((d) => d.includes(workflowId));
    if (!matchingDir) return null;

    const reportPath = path.join(
      auditLogsPath,
      matchingDir,
      'deliverables',
      'comprehensive_security_assessment_report.md'
    );

    const content = await fs.readFile(reportPath, 'utf-8');
    return content;
  } catch {
    return null;
  }
}

export async function getSessionData(
  workflowId: string
): Promise<Record<string, unknown> | null> {
  const auditLogsPath = path.resolve(SHANNON_CORE_PATH, 'audit-logs');

  try {
    const dirs = await fs.readdir(auditLogsPath);
    const matchingDir = dirs.find((d) => d.includes(workflowId));
    if (!matchingDir) return null;

    const sessionPath = path.join(auditLogsPath, matchingDir, 'session.json');
    const content = await fs.readFile(sessionPath, 'utf-8');
    return JSON.parse(content);
  } catch {
    return null;
  }
}

export async function listRepos(): Promise<string[]> {
  const reposPath = path.resolve(SHANNON_CORE_PATH, 'repos');
  try {
    const entries = await fs.readdir(reposPath, { withFileTypes: true });
    return entries.filter((e) => e.isDirectory()).map((e) => e.name);
  } catch {
    return [];
  }
}

export async function listConfigs(): Promise<string[]> {
  const configsPath = path.resolve(SHANNON_CORE_PATH, 'configs');
  try {
    const entries = await fs.readdir(configsPath);
    return entries.filter((e) => e.endsWith('.yaml') || e.endsWith('.yml'));
  } catch {
    return [];
  }
}

export async function getConfigContent(name: string): Promise<string | null> {
  const configPath = path.resolve(SHANNON_CORE_PATH, 'configs', name);
  try {
    return await fs.readFile(configPath, 'utf-8');
  } catch {
    return null;
  }
}

export async function saveConfig(
  name: string,
  content: string
): Promise<void> {
  const configPath = path.resolve(SHANNON_CORE_PATH, 'configs', name);
  await fs.writeFile(configPath, content, 'utf-8');
}

export async function deleteConfig(name: string): Promise<boolean> {
  const configPath = path.resolve(SHANNON_CORE_PATH, 'configs', name);
  try {
    await fs.unlink(configPath);
    return true;
  } catch {
    return false;
  }
}

// ── Terminal Logs ────────────────────────────────────────────────────────────

// Track how many lines we've already read per workflow so we only send new ones
const logCursors = new Map<string, number>();

export function resetLogCursor(workflowId: string): void {
  logCursors.delete(workflowId);
}

/**
 * Read new log entries from the agent execution logs for a given workflow.
 * Reads from audit-logs/{session}/agents/ directory.
 * Returns only lines added since the last call (streaming behavior).
 */
export async function getNewLogs(
  workflowId: string,
  sinceOffset?: number
): Promise<{ logs: TerminalLogEntry[]; offset: number }> {
  const auditLogsPath = path.resolve(SHANNON_CORE_PATH, 'audit-logs');
  const logs: TerminalLogEntry[] = [];

  try {
    const dirs = await fs.readdir(auditLogsPath);
    const matchingDir = dirs.find((d) => d.includes(workflowId));
    if (!matchingDir) return { logs: [], offset: sinceOffset ?? 0 };

    const sessionDir = path.join(auditLogsPath, matchingDir);

    // Read agent logs from the agents/ directory
    const agentsDir = path.join(sessionDir, 'agents');
    let allLines: string[] = [];

    try {
      const agentFiles = await fs.readdir(agentsDir);
      const logFiles = agentFiles
        .filter((f) => f.endsWith('.log') || f.endsWith('.jsonl') || f.endsWith('.txt'))
        .sort();

      for (const file of logFiles) {
        const filePath = path.join(agentsDir, file);
        const content = await fs.readFile(filePath, 'utf-8');
        const agentName = file.replace(/\.(log|jsonl|txt)$/, '');
        const lines = content.split('\n').filter(Boolean);
        allLines.push(
          ...lines.map((line) => `${agentName}|||${line}`)
        );
      }
    } catch {
      // agents/ dir may not exist yet
    }

    // Also read from session.json for structured events
    try {
      const sessionPath = path.join(sessionDir, 'session.json');
      const sessionContent = await fs.readFile(sessionPath, 'utf-8');
      const session = JSON.parse(sessionContent);

      if (session.events && Array.isArray(session.events)) {
        for (const event of session.events) {
          const line = formatSessionEvent(event);
          if (line) allLines.push(`_session|||${line}`);
        }
      }
    } catch {
      // session.json may not exist or be malformed
    }

    const cursor = sinceOffset ?? (logCursors.get(workflowId) || 0);
    const newLines = allLines.slice(cursor);
    const newOffset = allLines.length;
    logCursors.set(workflowId, newOffset);

    for (const raw of newLines) {
      const sepIdx = raw.indexOf('|||');
      const agent = sepIdx >= 0 ? raw.substring(0, sepIdx) : 'system';
      const content = sepIdx >= 0 ? raw.substring(sepIdx + 3) : raw;

      logs.push(parseLogLine(agent, content));
    }

    return { logs, offset: newOffset };
  } catch {
    return { logs: [], offset: sinceOffset ?? 0 };
  }
}

function formatSessionEvent(event: Record<string, unknown>): string | null {
  if (!event.type) return null;
  const ts = event.timestamp || new Date().toISOString();
  switch (event.type) {
    case 'agent_start':
      return `[${ts}] [PHASE] Starting agent: ${event.agent || 'unknown'}`;
    case 'agent_end':
      return `[${ts}] [RESULT] Agent ${event.agent || 'unknown'} finished (${event.status || 'unknown'})`;
    case 'tool_start':
      return `[${ts}] [TOOL] Running: ${event.tool || event.name || 'unknown'}`;
    case 'tool_end':
      return `[${ts}] [RESULT] Tool completed: ${event.tool || event.name || 'unknown'}`;
    case 'error':
      return `[${ts}] [ERROR] ${event.message || event.error || 'Unknown error'}`;
    default:
      return `[${ts}] [INFO] ${event.type}: ${event.message || JSON.stringify(event)}`;
  }
}

function parseLogLine(agent: string, line: string): TerminalLogEntry {
  const now = new Date().toISOString();

  // Try to extract timestamp from the line
  const tsMatch = line.match(/^\[(\d{4}-\d{2}-\d{2}T[\d:.]+Z?)\]\s*/);
  const timestamp = tsMatch ? tsMatch[1] : now;
  const content = tsMatch ? line.substring(tsMatch[0].length) : line;

  // Determine type from content markers
  let type: TerminalLogEntry['type'] = 'info';
  if (/\[TOOL\]|tool_use|executing|running:/i.test(content)) type = 'tool';
  else if (/\[RESULT\]|completed|finished|found|output:/i.test(content)) type = 'result';
  else if (/\[ERROR\]|error|failed|exception/i.test(content)) type = 'error';
  else if (/\[PHASE\]|starting agent|phase:/i.test(content)) type = 'phase';
  else if (agent === '_session' || agent === 'system') type = 'system';

  return {
    timestamp,
    agent: agent === '_session' ? 'system' : agent,
    type,
    content: content.replace(/\[(TOOL|RESULT|ERROR|PHASE|INFO)\]\s*/i, ''),
  };
}
