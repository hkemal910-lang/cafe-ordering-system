import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT) || 3000;

const { app } = createApp({
  dataDir: process.env.DATA_DIR || path.resolve(__dirname, '..', 'data'),
  distDir: path.resolve(__dirname, '..', 'dist'),
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Sheger Café server listening on http://0.0.0.0:${port}`);
});
