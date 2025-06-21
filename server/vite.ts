import type { Express } from "express";
import { createServer } from "vite";
import { join } from "path";

export async function setupVite(app: Express) {
  const vite = await createServer({
    server: { middlewareMode: true },
    root: join(process.cwd(), "client"),
    appType: "spa",
  });

  app.use(vite.ssrFixStacktrace);
  app.use(vite.middlewares);

  return vite;
}

export function serveStatic(app: Express) {
  // Handled by Vite in development
}

export function log(source: string, message: string) {
  const timestamp = new Date().toLocaleTimeString();
  const formattedTime = `${timestamp}`;
  console.log(`${formattedTime} [${source}] ${message}`);
}
