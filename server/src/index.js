import Fastify from 'fastify'
import cors from '@fastify/cors'
import { createClient } from '@supabase/supabase-js'
import QRCode from 'qrcode'
import itemsRoutes from './routes/items.js'
import tagsRoutes from './routes/tags.js'
import authPlugin from './plugins/auth.js'

const supabaseUrl = process.env.SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173'

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false }
})

const fastify = Fastify({ logger: true })

await fastify.register(cors, { origin: clientOrigin, credentials: true })
await fastify.register(authPlugin, { supabase })
await fastify.register(itemsRoutes, { prefix: '/api/items' })
await fastify.register(tagsRoutes, { prefix: '/api/tags' })

// QR code endpoint: GET /api/items/:id/qr returns PNG
fastify.get('/api/items/:id/qr', { preHandler: [fastify.authenticate] }, async (request, reply) => {
  const userId = request.user?.id
  if (!userId) {
    return reply.code(401).send({ error: 'Unauthorized' })
  }
  const { id } = request.params
  const { data: item } = await supabase
    .from('items')
    .select('id, item_id')
    .eq('id', id)
    .eq('user_id', userId)
    .single()
  if (!item) {
    return reply.code(404).send({ error: 'Item not found' })
  }
  const itemUrl = `${clientOrigin}/items/${item.id}`
  const png = await QRCode.toBuffer(itemUrl, { type: 'png', width: 256, margin: 2 })
  reply.header('Content-Type', 'image/png')
  reply.header('Content-Disposition', `attachment; filename="bquest-${item.item_id}.png"`)
  return reply.send(png)
})

fastify.get('/api/health', async () => ({ ok: true }))
fastify.get('/', async () => ({ ok: true }))

const port = Number(process.env.PORT) || 3000
try {
  await fastify.listen({ port, host: '0.0.0.0' })
} catch (err) {
  fastify.log.error(err)
  process.exit(1)
}

export { fastify, supabase }
