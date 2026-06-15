import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import apiApp from './api/index';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Use the API router of Vercel
  app.use(apiApp);

  // Serve with Vite middleware in development, or static in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Development Server running on http://localhost:${PORT}`);
  });
}

startServer();
