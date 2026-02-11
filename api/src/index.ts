import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import dotenv from 'dotenv';
import pentestRoutes from './routes/pentests.js';
import configRoutes from './routes/configs.js';
import repoRoutes from './routes/repos.js';
import { setupWebSocket } from './services/websocket.js';

dotenv.config();

const app = express();
const server = createServer(app);
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'shannon-api',
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api/pentests', pentestRoutes);
app.use('/api/configs', configRoutes);
app.use('/api/repos', repoRoutes);

// WebSocket for real-time progress
setupWebSocket(server);

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[API Error]', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
  });
});

server.listen(PORT, () => {
  console.log(`
  ╔═══════════════════════════════════════════════╗
  ║       Shannon AI - API Server                 ║
  ║       Running on http://localhost:${PORT}        ║
  ║       WebSocket on ws://localhost:${PORT}/ws     ║
  ╚═══════════════════════════════════════════════╝
  `);
});

export default app;
