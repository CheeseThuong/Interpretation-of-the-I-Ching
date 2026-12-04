import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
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
      res.statusCode = 500
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify({ error: 'Dev API failed' }))
    }
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  process.env.GROQ_API_KEY ||= env.GROQ_API_KEY
  process.env.OLLAMA_BASE_URL ||= env.OLLAMA_BASE_URL || 'http://localhost:11434'
  process.env.OLLAMA_CHAT_MODEL ||= env.OLLAMA_CHAT_MODEL || 'qwen3:8b'
  process.env.OLLAMA_EMBED_MODEL ||= env.OLLAMA_EMBED_MODEL || 'qwen3-embedding:0.6b'
  process.env.OLLAMA_NUM_CTX ||= env.OLLAMA_NUM_CTX || '8192'

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'local-api-middleware',
        configureServer(server) {
          // Load API handlers via ssrLoadModule so editing src/ or api/ files
          // hot-reloads handlers on the next request WITHOUT restarting the HTTP server
          // or dropping long-lived Ollama SSE streams.
          server.middlewares.use('/api/ai/health', async (req, res) => {
            const mod = await server.ssrLoadModule('/api/ai/health.ts')
            await (mod.default as RawNodeHandler)(req, res)
          })
          server.middlewares.use('/api/ai/interpret', async (req, res) => {
            const mod = await server.ssrLoadModule('/api/ai/interpret.ts')
            await (mod.default as RawNodeHandler)(req, res)
          })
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
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
  }
})
