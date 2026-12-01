import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import type { IncomingMessage, ServerResponse } from 'node:http';

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 64 * 1024) {
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function createVercelAdapter(
  server: { ssrLoadModule: (url: string) => Promise<Record<string, unknown>> },
  handlerModulePath: string
): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  return async (req, res) => {
    try {
      const mod = (await server.ssrLoadModule(handlerModulePath)) as {
        default: (vReq: unknown, vRes: unknown) => Promise<void>;
      };
      const urlObj = new URL(req.url || '/', 'http://localhost');
      const query: Record<string, string> = {};
      urlObj.searchParams.forEach((v, k) => {
        query[k] = v;
      });
      const body = req.method === 'POST' ? await readJsonBody(req) : undefined;

      const vReq = {
        method: req.method || 'GET',
        query,
        body,
        headers: req.headers,
      };

      const vRes = {
        statusCode: 200,
        setHeader(name: string, value: string) {
          res.setHeader(name, value);
          return this;
        },
        status(code: number) {
          this.statusCode = code;
          return this;
        },
        json(payload: unknown) {
          if (!res.headersSent) {
            res.statusCode = this.statusCode;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
          }
          res.end(JSON.stringify(payload));
          return this;
        },
      };

      await mod.default(vReq, vRes);
    } catch {
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      res.end(JSON.stringify({ error: 'Local API handler error', code: 'INTERNAL_ERROR' }));
    }
  };
}

function localApiMiddlewarePlugin(): Plugin {
  return {
    name: 'cybershield-local-api',
    configureServer(server) {
      server.middlewares.use('/api/security-headers', (req, res) => {
        void createVercelAdapter(server, '/api/security-headers.ts')(req, res);
      });
      server.middlewares.use('/api/ip-lookup', (req, res) => {
        void createVercelAdapter(server, '/api/ip-lookup.ts')(req, res);
      });
      server.middlewares.use('/api/threat-feeds', (req, res) => {
        void createVercelAdapter(server, '/api/threat-feeds.ts')(req, res);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localApiMiddlewarePlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
          pdf: ['jspdf'],
          imaging: ['exifr', 'jsqr'],
        },
      },
    },
  },
});
