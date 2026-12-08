import type { Request, Response } from 'express';
import { createConfiguredApp } from '../src/app.factory';

type ExpressRequestHandler = (req: Request, res: Response) => void;

let cachedHandler: ExpressRequestHandler | null = null;

async function getHandler(): Promise<ExpressRequestHandler> {
  if (!cachedHandler) {
    const app = await createConfiguredApp();
    await app.init();
    cachedHandler = app.getHttpAdapter().getInstance() as ExpressRequestHandler;
  }
  return cachedHandler;
}

export default async function handler(req: Request, res: Response): Promise<void> {
  const expressHandler = await getHandler();
  expressHandler(req, res);
}
