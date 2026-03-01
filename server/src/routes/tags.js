export default async function tagsRoutes(fastify) {
  const { createClient } = await import('@supabase/supabase-js')
  const supabaseUrl = process.env.SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const getSupabase = () =>
    createClient(supabaseUrl, supabaseServiceKey, { auth: { persistSession: false } })

  // List tags (optionally by type)
  fastify.get('/', {
    preHandler: [fastify.authenticate]
  }, async (request, reply) => {
    const userId = request.user.id
    const { type } = request.query
    const supabase = getSupabase()

    let query = supabase.from('tags').select('*').eq('user_id', userId).order('name')
    if (type === 'category' || type === 'family_member') {
      query = query.eq('type', type)
    }
    const { data, error } = await query
    if (error) {
      fastify.log.error(error)
      return reply.code(500).send({ error: error.message })
    }
    return reply.send(data || [])
  })

  // Create tag
  fastify.post('/', {
    preHandler: [fastify.authenticate]
  }, async (request, reply) => {
    const userId = request.user.id
    const body = request.body || {}
    const supabase = getSupabase()

    const { data, error } = await supabase
      .from('tags')
      .insert({
        user_id: userId,
        name: body.name?.trim() || 'Unnamed',
        type: body.type === 'family_member' ? 'family_member' : 'category'
      })
      .select()
      .single()

    if (error) {
      if (error.code === '23505') return reply.code(409).send({ error: 'Tag with this name and type already exists' })
      return reply.code(500).send({ error: error.message })
    }
    return reply.code(201).send(data)
  })

  // Update tag
  fastify.put('/:id', {
    preHandler: [fastify.authenticate]
  }, async (request, reply) => {
    const userId = request.user.id
    const { id } = request.params
    const body = request.body || {}
    const supabase = getSupabase()

    const update = {}
    if (body.name !== undefined) update.name = body.name.trim() || 'Unnamed'
    if (body.type !== undefined) update.type = body.type === 'family_member' ? 'family_member' : 'category'

    const { data, error } = await supabase
      .from('tags')
      .update(update)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single()

    if (error || !data) return reply.code(404).send({ error: 'Tag not found' })
    return reply.send(data)
  })

  // Delete tag
  fastify.delete('/:id', {
    preHandler: [fastify.authenticate]
  }, async (request, reply) => {
    const userId = request.user.id
    const { id } = request.params
    const supabase = getSupabase()

    const { error } = await supabase.from('tags').delete().eq('id', id).eq('user_id', userId)
    if (error) return reply.code(500).send({ error: error.message })
    return reply.code(204).send()
  })
}
