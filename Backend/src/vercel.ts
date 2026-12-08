import 'reflect-metadata';
import type { Request, Response } from 'express';
import { createConfiguredApp } from './app.factory';

type ExpressRequestHandler = (req: Request, res: Response) => void;

let cachedHandlerPromise: Promise<ExpressRequestHandler> | null = null;

async function getHandler(): Promise<ExpressRequestHandler> {
  if (!cachedHandlerPromise) {
    cachedHandlerPromise = (async () => {
      const app = await createConfiguredApp();
      await app.init();
      return app.getHttpAdapter().getInstance() as ExpressRequestHandler;
    })().catch((error: unknown) => {
      cachedHandlerPromise = null;
      throw error;
    });
  }
  return cachedHandlerPromise;
}

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const expressHandler = await getHandler();
    await new Promise<void>((resolve, reject) => {
      res.once('finish', resolve);
      res.once('close', resolve);
      res.once('error', reject);
      expressHandler(req, res);
    });
  } catch (error) {
    const message = error instanceof Error ? `${error.name}: ${error.message}` : 'Server initialization failed';
    console.error('[LifeTracker Serverless] Bootstrap failed:', message);
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: 'Service temporarily unavailable',
        errors: [],
      });
    }
  }
}
