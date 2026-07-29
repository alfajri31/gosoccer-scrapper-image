import cors from 'cors';
import express, { type Request, type Response } from 'express';

import { errorHandler } from './middlewares/error-handler';

const app = express();

app.use(cors());
app.use(express.json());
app.use('/assets', express.static('public'));

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

app.use(errorHandler);

export default app;
