import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { handleChatRequest, type ChatHistoryItem } from './api/_chatCore';

function localApiChatPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'local-api-chat',
    configureServer(server) {
      server.middlewares.use('/api/chat', (req, res, next) => {
        if (req.method !== 'POST') {
          if (req.method === 'GET') {
            res.statusCode = 405;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Method not allowed. Use POST.' }));
            return;
          }
          next();
          return;
        }

        const chunks: Buffer[] = [];
        req.on('data', (chunk: Buffer) => chunks.push(chunk));
        req.on('end', async () => {
          let parsedBody: { message?: string; history?: ChatHistoryItem[] } =
            {};
          try {
            const raw = Buffer.concat(chunks).toString('utf8');
            if (raw) parsedBody = JSON.parse(raw);
          } catch {
            parsedBody = {};
          }

          const result = await handleChatRequest({
            authHeader: req.headers.authorization,
            body: parsedBody,
            env: {
              GEMINI_API_KEY: env.GEMINI_API_KEY || process.env.GEMINI_API_KEY,
              GEMINI_MODEL: env.GEMINI_MODEL || process.env.GEMINI_MODEL,
              VITE_FIREBASE_API_KEY:
                env.VITE_FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY,
              VITE_FIREBASE_PROJECT_ID:
                env.VITE_FIREBASE_PROJECT_ID ||
                process.env.VITE_FIREBASE_PROJECT_ID,
              FIREBASE_API_KEY:
                env.FIREBASE_API_KEY || process.env.FIREBASE_API_KEY,
              FIREBASE_PROJECT_ID:
                env.FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID,
            },
          });

          res.statusCode = result.status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(result.body));
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react(), localApiChatPlugin(env)],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
  };
});
