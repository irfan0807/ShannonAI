import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';
import { queryWorkflowProgress } from '../services/temporal.js';
import { getNewLogs, getPentestByWorkflowId } from '../services/store.js';

interface WsClient {
  ws: WebSocket;
  workflowIds: Set<string>;
}

const clients: WsClient[] = [];

export function setupWebSocket(server: Server): void {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws: WebSocket) => {
    const client: WsClient = { ws, workflowIds: new Set() };
    clients.push(client);

    console.log('[WS] Client connected');

    ws.on('message', (data: Buffer) => {
      try {
        const msg = JSON.parse(data.toString());

        if (msg.type === 'subscribe' && msg.workflowId) {
          client.workflowIds.add(msg.workflowId);
          console.log(`[WS] Subscribed to workflow: ${msg.workflowId}`);
        }

        if (msg.type === 'unsubscribe' && msg.workflowId) {
          client.workflowIds.delete(msg.workflowId);
        }
      } catch {
        // Invalid message
      }
    });

    ws.on('close', () => {
      const idx = clients.indexOf(client);
      if (idx !== -1) clients.splice(idx, 1);
      console.log('[WS] Client disconnected');
    });
  });

  // Poll and broadcast progress + logs every 3 seconds
  setInterval(async () => {
    const activeWorkflowIds = new Set<string>();
    for (const c of clients) {
      for (const id of c.workflowIds) {
        activeWorkflowIds.add(id);
      }
    }

    for (const workflowId of activeWorkflowIds) {
      try {
        const progress = await queryWorkflowProgress(workflowId);

        const progressMsg = JSON.stringify({
          type: 'progress',
          workflowId,
          data: progress,
        });

        for (const c of clients) {
          if (
            c.workflowIds.has(workflowId) &&
            c.ws.readyState === WebSocket.OPEN
          ) {
            c.ws.send(progressMsg);
          }
        }

        // Also stream new logs
        try {
          const { logs } = await getNewLogs(workflowId);
          if (logs.length > 0) {
            const logsMsg = JSON.stringify({
              type: 'logs',
              workflowId,
              data: logs,
            });

            for (const c of clients) {
              if (
                c.workflowIds.has(workflowId) &&
                c.ws.readyState === WebSocket.OPEN
              ) {
                c.ws.send(logsMsg);
              }
            }
          }
        } catch {
          // Log reading may fail
        }

        // Auto-unsubscribe completed workflows
        if (
          progress.status === 'completed' ||
          progress.status === 'failed' ||
          progress.status === 'cancelled'
        ) {
          for (const c of clients) {
            c.workflowIds.delete(workflowId);
          }
        }
      } catch {
        // Workflow may be gone
      }
    }
  }, 3000);
}
