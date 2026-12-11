import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

type DevApiRequest = {
  method?: string
  body?: unknown
}

type DevApiResponse = {
  status(code: number): {
    json(payload: unknown): void
  }
}

type DevApiHandler = (req: DevApiRequest, res: DevApiResponse) => unknown | Promise<unknown>
type RawNodeHandler = (req: IncomingMessage, res: ServerResponse) => unknown | Promise<unknown>

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim()
  if (!raw) return undefined
  return JSON.parse(raw)
}

function createDevApiMiddleware(loadHandler: () => Promise<DevApiHandler>) {
  return async (req: IncomingMessage, res: ServerResponse) => {
    try {
      const handler = await loadHandler()
      const body = await readJsonBody(req)
      let statusCode = 200
      let sent = false

      const apiRes: DevApiResponse = {
        status(code: number) {
          statusCode = code
          return {
            json(payload: unknown) {
              if (sent) return
              sent = true
              res.statusCode = statusCode
              res.setHeader('Content-Type', 'application/json; charset=utf-8')
              res.end(JSON.stringify(payload))
            },
          }
        },
      }

      await handler({ method: req.method, body }, apiRes)

      if (!sent) {
        res.statusCode = 204
        res.end()
      }
    } catch (error) {
      console.error('Dev API middleware error:', error)
      if (!res.writableEnded) {
        res.statusCode = 500
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.end(JSON.stringify({ error: 'Dev API failed' }))
      }
    }
  }
}

function createSafeRawMiddleware(loadHandler: () => Promise<RawNodeHandler>) {
  return async (req: IncomingMessage, res: ServerResponse) => {
    try {
      const handler = await loadHandler()
      await handler(req, res)
    } catch (error) {
      console.error('Raw API middleware error:', error)
      if (!res.headersSent) {
        res.statusCode = 500
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.end(JSON.stringify({ error: 'Lỗi xử lý API nội bộ.' }))
      } else if (!res.writableEnded) {
        res.end()
      }
    }
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  process.env.GROQ_API_KEY ||= env.GROQ_API_KEY
  process.env.QWEN_API_KEY ||= env.QWEN_API_KEY
  process.env.DASHSCOPE_API_KEY ||= env.DASHSCOPE_API_KEY
  process.env.OPENROUTER_API_KEY ||= env.OPENROUTER_API_KEY
  process.env.AI_API_KEY ||= env.AI_API_KEY
  process.env.AI_API_BASE_URL ||= env.AI_API_BASE_URL
  process.env.AI_MODEL ||= env.AI_MODEL
  process.env.OLLAMA_BASE_URL ||= env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434'
  process.env.OLLAMA_CHAT_MODEL ||= env.OLLAMA_CHAT_MODEL || 'qwen3:8b'
  process.env.OLLAMA_EMBED_MODEL ||= env.OLLAMA_EMBED_MODEL || 'qwen3-embedding:0.6b'
  process.env.OLLAMA_NUM_CTX ||= env.OLLAMA_NUM_CTX || '8192'
  process.env.OLLAMA_KEEP_ALIVE ||= env.OLLAMA_KEEP_ALIVE || '15m'
  process.env.FEATURE_TAROT_ENABLED ||= env.FEATURE_TAROT_ENABLED || 'false'

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'local-api-middleware',
        configureServer(server) {
          // Disable aggressive Node HTTP request/header timeouts for long Qwen SSE streams
          if (server.httpServer && 'requestTimeout' in server.httpServer) {
            server.httpServer.requestTimeout = 0
            server.httpServer.headersTimeout = 0
            server.httpServer.keepAliveTimeout = 120_000
          }

          // Pre-warm RAG corpus & vector index once asynchronously on server startup
          void server
            .ssrLoadModule('/src/lib/rag/retriever.ts')
            .then((mod) => (mod.prewarmRagStore as () => Promise<void>)())
            .catch(() => {})

          server.middlewares.use(
            '/api/ai/health',
            createSafeRawMiddleware(async () => {
              const mod = await server.ssrLoadModule('/api/ai/health.ts')
              return mod.default as RawNodeHandler
            }),
          )
          server.middlewares.use(
            '/api/ai/interpret',
            createSafeRawMiddleware(async () => {
              const mod = await server.ssrLoadModule('/api/ai/interpret.ts')
              return mod.default as RawNodeHandler
            }),
          )
          server.middlewares.use(
            '/api/ai/ziwei',
            createSafeRawMiddleware(async () => {
              const mod = await server.ssrLoadModule('/api/ai/ziwei.ts')
              return mod.default as RawNodeHandler
            }),
          )
          server.middlewares.use(
            '/api/rag/stats',
            createSafeRawMiddleware(async () => {
              const mod = await server.ssrLoadModule('/api/rag/stats.ts')
              return mod.default as RawNodeHandler
            }),
          )
          server.middlewares.use(
            '/api/rag/search',
            createSafeRawMiddleware(async () => {
              const mod = await server.ssrLoadModule('/api/rag/search.ts')
              return mod.default as RawNodeHandler
            }),
          )
          server.middlewares.use(
            '/api/rag/explain',
            createSafeRawMiddleware(async () => {
              const mod = await server.ssrLoadModule('/api/rag/explain.ts')
              return mod.default as RawNodeHandler
            }),
          )
          server.middlewares.use(
            '/api/read-tarot',
            createDevApiMiddleware(async () => {
              const mod = await server.ssrLoadModule('/api/read-tarot.ts')
              return mod.default as DevApiHandler
            }),
          )
          server.middlewares.use(
            '/api/read-hexagram',
            createDevApiMiddleware(async () => {
              const mod = await server.ssrLoadModule('/api/read-hexagram.ts')
              return mod.default as DevApiHandler
            }),
          )
        },
      },
    ],
    server: {
      watch: {
        // Prevent chokidar EBUSY errors & unintended browser reloads when datasets/references change
        ignored: [
          '**/artifacts/**',
          '**/data/**',
          '**/data_sources/**',
          '**/_ui_references/**',
          '**/*.log',
          '**/coverage/**',
          '**/dist/**',
        ],
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    test: {
      include: ['src/**/*.test.{ts,tsx}'],
      exclude: ['node_modules/**', 'dist/**', '_ui_references/**', 'data_sources/**'],
    },
  }
})
