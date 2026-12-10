import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import process from 'node:process'

function readPort(env, name, fallback) {
  const raw = env[name];
  if (!raw) return fallback;

  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${name} must be a port between 1 and 65535.`);
  }
  return port;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const host = env.DEV_HOST || "localhost";

  return {
    plugins: [react()],
    server: {
      host,
      port: readPort(env, "DEV_PORT", 5173),
      strictPort: true,
    },
    preview: {
      host,
      port: readPort(env, "PREVIEW_PORT", 4173),
      strictPort: true,
    },
  };
})
