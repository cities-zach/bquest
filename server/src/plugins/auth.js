async function authPlugin(fastify, opts) {
  const { supabase } = opts

  fastify.decorate('authenticate', async function (request, reply) {
    const authHeader = request.headers.authorization
    if (!authHeader?.startsWith('Bearer ')) {
      return reply.code(401).send({ error: 'Missing or invalid Authorization header' })
    }
    const token = authHeader.slice(7)
    const { data: { user }, error } = await supabase.auth.getUser(token)
    if (error || !user) {
      return reply.code(401).send({ error: 'Invalid or expired token' })
    }
    request.user = user
  })
}

export default authPlugin
