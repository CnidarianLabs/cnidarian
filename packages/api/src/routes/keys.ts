import { Router, Request, Response } from 'express';
import { z } from 'zod';
import type { KeyStore, ApiKeyResponse, CreateKeySchema } from '../types.js';
import { CreateKeySchema as KeySchema } from '../types.js';

/**
 * Converts internal ApiKey to API response (without encrypted key)
 */
function toResponse(key: {
  id: string;
  provider: string;
  hint: string;
  name: string | null;
  createdAt: Date;
}): ApiKeyResponse {
  return {
    id: key.id,
    provider: key.provider as ApiKeyResponse['provider'],
    hint: key.hint,
    name: key.name,
    createdAt: key.createdAt.toISOString(),
  };
}

/**
 * Creates router for key management endpoints
 */
export function createKeyRoutes(keyStore: KeyStore): Router {
  const router = Router();

  // POST /api/keys - Create a new API key
  router.post('/', async (req: Request, res: Response) => {
    try {
      const data = KeySchema.parse(req.body);
      const key = await keyStore.create(data);
      res.status(201).json(toResponse(key));
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({
          error: 'Validation Error',
          message: error.errors[0].message,
          statusCode: 400,
          details: error.errors,
        });
        return;
      }
      throw error;
    }
  });

  // GET /api/keys - List all API keys
  router.get('/', async (_req: Request, res: Response) => {
    const keys = await keyStore.findAll();
    res.json(keys.map(toResponse));
  });

  // GET /api/keys/:id - Get a single API key
  router.get('/:id', async (req: Request, res: Response) => {
    const key = await keyStore.findById(req.params.id);
    if (!key) {
      res.status(404).json({
        error: 'Not Found',
        message: 'API key not found',
        statusCode: 404,
      });
      return;
    }
    res.json(toResponse(key));
  });

  // DELETE /api/keys/:id - Delete an API key
  router.delete('/:id', async (req: Request, res: Response) => {
    const deleted = await keyStore.delete(req.params.id);
    if (!deleted) {
      res.status(404).json({
        error: 'Not Found',
        message: 'API key not found',
        statusCode: 404,
      });
      return;
    }
    res.status(204).send();
  });

  // POST /api/keys/:id/test - Test an API key
  router.post('/:id/test', async (req: Request, res: Response) => {
    const key = await keyStore.findById(req.params.id);
    if (!key) {
      res.status(404).json({
        error: 'Not Found',
        message: 'API key not found',
        statusCode: 404,
      });
      return;
    }

    // Get decrypted key for testing
    const decryptedKey = await keyStore.getDecryptedKey(req.params.id);
    if (!decryptedKey) {
      res.status(500).json({
        error: 'Internal Error',
        message: 'Failed to decrypt key',
        statusCode: 500,
      });
      return;
    }

    // For now, just check if key has minimum length
    // In production, this would make actual API calls
    const isValid = decryptedKey.length >= 8;

    res.json({
      valid: isValid,
      provider: key.provider,
      ...(isValid ? {} : { error: 'Key appears to be invalid format' }),
    });
  });

  return router;
}
