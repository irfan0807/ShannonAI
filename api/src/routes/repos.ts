import { Router, Request, Response } from 'express';
import type { ApiResponse } from '../types/index.js';
import { listRepos } from '../services/store.js';

const router = Router();

// GET /api/repos - List available repositories
router.get('/', async (_req: Request, res: Response) => {
  try {
    const repos = await listRepos();
    const response: ApiResponse<string[]> = {
      success: true,
      data: repos,
    };
    res.json(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to list repos',
    };
    res.status(500).json(response);
  }
});

export default router;
