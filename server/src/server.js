import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { startGitHubSyncJob } from './jobs/githubSyncJob.js';
import { runSeed } from './seed/seed.js';
import { seedExpandedApplications } from './seed/seedApplications.js';

async function bootstrap() {
  const { isMemoryDb } = await connectDB();

  if (isMemoryDb) {
    await runSeed({ closeConnection: false });
    const summary = await seedExpandedApplications({ closeConnection: false });
    console.info('In-memory MongoDB seeded for development:', summary);
  }

  const app = createApp();
  app.listen(env.port, () => {
    console.info(`OpenShelf API listening on http://localhost:${env.port}`);
  });

  if (env.nodeEnv !== 'test') {
    startGitHubSyncJob();
  }
}

bootstrap().catch((err) => {
  console.error('Failed to start OpenShelf server:', err);
  process.exit(1);
});
