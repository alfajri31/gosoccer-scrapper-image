import 'dotenv/config';

import app from './app';
import { connectDatabase } from './db/db';

const port = Number(process.env.PORT) || 3000;

async function startServer(): Promise<void> {
  await connectDatabase();

  app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
  });
}

startServer().catch((error: unknown) => {
  console.error('Failed to start application:', error);
  process.exit(1);
});
