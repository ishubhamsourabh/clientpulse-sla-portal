import app from './app';
import { env } from './config/env';
import { prisma } from './lib/prisma';

async function startServer() {
  const server = app.listen(env.PORT, () => {
    console.log(`ClientPulse API running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('Failed to start ClientPulse API:', err);
  process.exit(1);
});
