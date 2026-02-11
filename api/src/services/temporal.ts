import { Connection, Client, WorkflowExecutionInfo } from '@temporalio/client';
import type {
  PentestProgress,
  PentestStatus,
  Phase,
  AgentMetrics,
} from '../types/index.js';

let client: Client | null = null;
let connectionFailed = false;

const TEMPORAL_ADDRESS = process.env.TEMPORAL_ADDRESS || 'localhost:7233';
const TASK_QUEUE = 'shannon-pipeline';
const WORKFLOW_TYPE = 'pentestPipelineWorkflow';

export function isTemporalConnected(): boolean {
  return client !== null && !connectionFailed;
}

export async function getTemporalClient(): Promise<Client> {
  if (!client) {
    try {
      const connection = await Connection.connect({
        address: TEMPORAL_ADDRESS,
        connectTimeout: 5000,
      });
      client = new Client({ connection });
      connectionFailed = false;
      console.log(`[Temporal] Connected to ${TEMPORAL_ADDRESS}`);
    } catch (error) {
      connectionFailed = true;
      throw new Error(
        `Cannot connect to Temporal at ${TEMPORAL_ADDRESS}. ` +
        `Make sure Docker is running and Temporal is started (./start.sh --with-shannon). ` +
        `Original error: ${error instanceof Error ? error.message : error}`
      );
    }
  }
  return client;
}

export interface StartWorkflowOptions {
  webUrl: string;
  repoPath: string;
  configPath?: string;
  outputDir?: string;
  pipelineTesting?: boolean;
  workflowId?: string;
}

export async function startPentestWorkflow(
  options: StartWorkflowOptions
): Promise<string> {
  const temporalClient = await getTemporalClient();
  const workflowId =
    options.workflowId ||
    `shannon-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

  await temporalClient.workflow.start(WORKFLOW_TYPE, {
    taskQueue: TASK_QUEUE,
    workflowId,
    args: [
      {
        webUrl: options.webUrl,
        repoPath: options.repoPath,
        configPath: options.configPath || '',
        outputDir: options.outputDir || './audit-logs',
        pipelineTesting: options.pipelineTesting || false,
      },
    ],
    workflowRunTimeout: '4 hours',
  });

  return workflowId;
}

export async function queryWorkflowProgress(
  workflowId: string
): Promise<PentestProgress> {
  const temporalClient = await getTemporalClient();

  try {
    const handle = temporalClient.workflow.getHandle(workflowId);
    const description = await handle.describe();

    // Try to query the workflow for detailed progress
    try {
      const progress = await handle.query<PentestProgress>('getProgress');
      return {
        ...progress,
        workflowId,
        status: mapTemporalStatus(description.status.name),
      };
    } catch {
      // Workflow may not support query yet, return basic info
      return {
        workflowId,
        status: mapTemporalStatus(description.status.name),
        currentPhase: null,
        currentAgent: null,
        completedAgents: [],
        totalAgents: 13,
        elapsedTime: 0,
        metrics: [],
      };
    }
  } catch (error) {
    throw new Error(`Workflow ${workflowId} not found: ${error}`);
  }
}

export async function cancelWorkflow(workflowId: string): Promise<void> {
  const temporalClient = await getTemporalClient();
  const handle = temporalClient.workflow.getHandle(workflowId);
  await handle.cancel();
}

export async function listWorkflows(): Promise<WorkflowExecutionInfo[]> {
  const temporalClient = await getTemporalClient();
  const workflows: WorkflowExecutionInfo[] = [];

  const iterator = temporalClient.workflow.list({
    query: `WorkflowType = '${WORKFLOW_TYPE}'`,
  });

  for await (const workflow of iterator) {
    workflows.push(workflow);
  }

  return workflows;
}

function mapTemporalStatus(
  status: string
): PentestStatus {
  switch (status) {
    case 'RUNNING':
      return 'running';
    case 'COMPLETED':
      return 'completed';
    case 'FAILED':
    case 'TIMED_OUT':
      return 'failed';
    case 'CANCELLED':
    case 'TERMINATED':
      return 'cancelled';
    default:
      return 'queued';
  }
}
