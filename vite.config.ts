import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

type RawNodeHandler = (req: IncomingMessage, res: ServerResponse) => unknown | Promise<unknown>

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const setEnvIfMissing = (key: string, fallback?: string) => {
    const existing = process.env[key]
    if (existing && existing !== 'undefined' && existing !== 'null') return
    const val = env[key] || fallback
    if (val && val !== 'undefined' && val !== 'null') {
      process.env[key] = val
    } else {
      delete process.env[key]
    }
  }
  setEnvIfMissing('GROQ_API_KEY')
  setEnvIfMissing('QWEN_API_KEY')
  setEnvIfMissing('DASHSCOPE_API_KEY')
  setEnvIfMissing('OPENROUTER_API_KEY')
  setEnvIfMissing('AI_API_KEY')
  setEnvIfMissing('AI_API_BASE_URL')
  setEnvIfMissing('AI_MODEL')
  if (mode === 'development') {
    setEnvIfMissing('OLLAMA_BASE_URL', 'http://127.0.0.1:11434')
    setEnvIfMissing('OLLAMA_CHAT_MODEL', 'qwen3:8b')
    setEnvIfMissing('OLLAMA_EMBED_MODEL', 'qwen3-embedding:0.6b')
    setEnvIfMissing('OLLAMA_NUM_CTX', '8192')
    setEnvIfMissing('OLLAMA_KEEP_ALIVE', '15m')
  }
  setEnvIfMissing('FEATURE_TAROT_ENABLED', 'false')
  // Vercel Global Config & Hidden Admin Storage env variables
  setEnvIfMissing('GLOBAL_CONFIG')
  setEnvIfMissing('EDGE_CONFIG')
  setEnvIfMissing('VERCEL_EDGE_CONFIG_ID')
  setEnvIfMissing('VERCEL_API_TOKEN')
  setEnvIfMissing('VERCEL_TEAM_ID')
  setEnvIfMissing('ADMIN_USERNAME')
  setEnvIfMissing('ADMIN_PASSWORD')
  setEnvIfMissing('ADMIN_SESSION_SECRET')
  setEnvIfMissing('ADMIN_SECRET')
  setEnvIfMissing('TURNSTILE_SECRET_KEY')
  setEnvIfMissing('CLOUDFLARE_PROXY_SECRET')
  setEnvIfMissing('ALLOWED_ORIGINS')
  setEnvIfMissing('UPSTASH_REDIS_REST_URL')
  setEnvIfMissing('UPSTASH_REDIS_REST_TOKEN')
  setEnvIfMissing('KV_REST_API_URL')
  setEnvIfMissing('KV_REST_API_TOKEN')
  setEnvIfMissing('SUPABASE_URL')
  setEnvIfMissing('SUPABASE_SERVICE_ROLE_KEY')
  setEnvIfMissing('SUPABASE_ANON_KEY')
  setEnvIfMissing('SUPABASE_ADMIN_TABLE')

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

          // Route all /api/* requests through the exact same single entrypoint router used on Vercel
          server.middlewares.use('/api', async (req: IncomingMessage, res: ServerResponse) => {
            try {
              const mod = await server.ssrLoadModule('/api/index.ts')
              const router = mod.default as RawNodeHandler
              const rawUrl = req.url || '/'
              req.url = rawUrl.startsWith('/api')
                ? rawUrl
                : `/api${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`
              await router(req, res)
            } catch (error) {
              console.error('API router middleware error:', error)
              if (!res.headersSent) {
                res.statusCode = 500
                res.setHeader('Content-Type', 'application/json; charset=utf-8')
                res.end(JSON.stringify({ error: 'Lỗi xử lý API nội bộ.' }))
              } else if (!res.writableEnded) {
                res.end()
              }
            }
          })
        },
      },
    ],
    server: {
      headers: {
        'X-Frame-Options': 'DENY',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
      },
      watch: {
        // Prevent chokidar EBUSY errors & unintended browser reloads when datasets/references change
        ignored: [
          '**/artifacts/**',
          '**/data/**',
          '**/data_sources/**',
          '**/_ui_references/**',
          '**/.agents/**',
          '**/graphify-out/**',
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
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'react-vendor',
                test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 40,
              },
              {
                name: 'ui-vendor',
                test: /[\\/]node_modules[\\/](@base-ui|lucide-react|class-variance-authority|clsx|tailwind-merge)[\\/]/,
                priority: 35,
              },
              {
                name: 'schema-vendor',
                test: /[\\/]node_modules[\\/]zod[\\/]/,
                priority: 30,
              },
              {
                name: 'ziwei-kb',
                test: /[\\/]src[\\/]lib[\\/]ziwei[\\/](kb[\\/]|deepKnowledgeRag\.)/,
                priority: 28,
              },
              {
                name: 'ziwei-engine',
                test: /[\\/]src[\\/]lib[\\/](ziwei|bazi|synastry)[\\/]/,
                priority: 25,
              },
              {
                name: 'calendar-electional',
                test: /[\\/]src[\\/]lib[\\/](calendar|electional)[\\/]/,
                priority: 22,
              },
              {
                name: 'iching-corpus',
                test: /[\\/]src[\\/]data[\\/](iching64|hexagramsFull)\./,
                priority: 20,
              },
              {
                name: 'daily-corpus',
                test: /[\\/]src[\\/]data[\\/]dailyQuotes\./,
                priority: 18,
              },
              {
                name: 'tarot-corpus',
                test: /[\\/]src[\\/](data[\\/]tarot|lib[\\/]astrology)/,
                priority: 16,
              },
            ],
          },
        },
      },
    },
    test: {
      include: ['src/**/*.test.{ts,tsx}'],
      exclude: ['node_modules/**', 'dist/**', '_ui_references/**', 'data_sources/**'],
    },
  }
})
