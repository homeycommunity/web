import { homeyCallbackPath, isLoopbackSite } from "@/lib/homey-cloud"

// Keep the nonce cookie scoped to the normal callback, even on loopback.
export function GET(request: Request) {
  const site = process.env.AUTH_URL && new URL(process.env.AUTH_URL)
  if (!site || !isLoopbackSite(site)) return new Response(null, { status: 404 })

  const params = new URL(request.url).searchParams
  const callback = new URL(homeyCallbackPath, site.origin)
  for (const name of ["state", "code", "error"]) {
    const value = params.get(name)
    if (value !== null) callback.searchParams.set(name, value)
  }
  return new Response(null, {
    status: 303,
    headers: {
      Location: callback.href,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  })
}
