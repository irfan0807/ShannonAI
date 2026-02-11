import { Router, Request, Response } from 'express';
import type { ApiResponse, ConfigFile } from '../types/index.js';
import {
  listConfigs,
  getConfigContent,
  saveConfig,
  deleteConfig,
} from '../services/store.js';

const router = Router();

// GET /api/configs - List all config files
router.get('/', async (_req: Request, res: Response) => {
  try {
    const configs = await listConfigs();
    const response: ApiResponse<string[]> = {
      success: true,
      data: configs,
    };
    res.json(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to list configs',
    };
    res.status(500).json(response);
  }
});

// GET /api/configs/:name - Get config file content
router.get('/:name', async (req: Request, res: Response) => {
  try {
    const name = req.params.name as string;
    const content = await getConfigContent(name);
    if (!content) {
      const response: ApiResponse = { success: false, error: 'Config not found' };
      res.status(404).json(response);
      return;
    }

    const response: ApiResponse<ConfigFile> = {
      success: true,
      data: {
        name,
        content,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    };
    res.json(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get config',
    };
    res.status(500).json(response);
  }
});

// POST /api/configs - Create/update config
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, content } = req.body as { name: string; content: string };

    if (!name || !content) {
      const response: ApiResponse = {
        success: false,
        error: 'Name and content are required',
      };
      res.status(400).json(response);
      return;
    }

    // Ensure filename has .yaml extension
    const fileName = name.endsWith('.yaml') || name.endsWith('.yml')
      ? name
      : `${name}.yaml`;

    await saveConfig(fileName, content);

    const response: ApiResponse = {
      success: true,
      message: `Config ${fileName} saved successfully`,
    };
    res.status(201).json(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to save config',
    };
    res.status(500).json(response);
  }
});

// DELETE /api/configs/:name - Delete config
router.delete('/:name', async (req: Request, res: Response) => {
  try {
    const deleted = await deleteConfig(req.params.name as string);
    if (!deleted) {
      const response: ApiResponse = { success: false, error: 'Config not found' };
      res.status(404).json(response);
      return;
    }

    const response: ApiResponse = {
      success: true,
      message: 'Config deleted successfully',
    };
    res.json(response);
  } catch (error) {
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete config',
    };
    res.status(500).json(response);
  }
});

export default router;
