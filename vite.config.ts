import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** In `npm run dev`, serve api/llm.ts the way Vercel does in production. */
function devApi(): Plugin {
  return {
    name: 'papairo-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/llm', async (req, res) => {
        const mod = await server.ssrLoadModule('/api/llm.ts')
        const chunks: Buffer[] = []
        for await (const c of req) chunks.push(c as Buffer)
        const request = new Request(`http://localhost${req.url ?? ''}`, {
          method: req.method,
          headers: req.headers as Record<string, string>,
          body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
        })
        const handler = req.method === 'POST' ? mod.POST : mod.GET
        const out: Response = await handler(request)
        res.statusCode = out.status
        out.headers.forEach((v, k) => res.setHeader(k, v))
        res.end(Buffer.from(await out.arrayBuffer()))
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), devApi()],
  base: './',
})
