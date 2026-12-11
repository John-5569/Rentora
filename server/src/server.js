import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';

const start = async () => {
  await connectDatabase();
  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`Rentora API listening on port ${env.PORT}`);
  });
};

start().catch((error) => {
  console.error('Failed to start server', error);
  process.exit(1);
});
