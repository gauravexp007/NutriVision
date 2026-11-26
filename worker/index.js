export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const res = await env.ASSETS.fetch(request)
    if (res.status === 404 && request.method === 'GET' && !url.pathname.includes('.')) {
      const index = await env.ASSETS.fetch(new Request(new URL('/index.html', url), request))
      return new Response(index.body, { status: 200, headers: index.headers })
    }
    return res
  },
}
