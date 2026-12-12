import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { z } from "zod"

import {
  confirmationLifetime,
  saveAuthorization,
} from "@/lib/homey-confirmation"
import {
  cookieOptions,
  homeySignInMode,
  oauthCookie,
  startHomeyOAuth,
} from "@/lib/homey-oauth"

export async function POST(request: Request) {
  const userId = (await auth())?.user?.id
  if (!userId) return new Response(null, { status: 401 })
  const mode = homeySignInMode()
  if (!mode)
    return Response.json(
      { error: "Homey connection is not configured." },
      { status: 503 }
    )
  if (request.headers.get("origin") !== new URL(process.env.AUTH_URL!).origin)
    return new Response(null, { status: 403 })
  const tab = new URL(request.url).searchParams.get("tab")
  if (tab !== null && !z.uuid().safeParse(tab).success)
    return new Response(null, { status: 400 })
  if (mode === "cli" && !tab)
    return Response.json(
      { error: "Start sign-in in a new tab from Profile." },
      { status: 400 }
    )
  const { url, nonce } = startHomeyOAuth(userId, tab ?? undefined)
  const response = NextResponse.redirect(url, 303)
  response.headers.set("Cache-Control", "no-store")
  if (mode === "cli" && tab) {
    const key = await saveAuthorization(userId, { tab })
    response.cookies.set(oauthCookie, tab + "." + key, {
      ...cookieOptions,
      maxAge: confirmationLifetime,
    })
  } else {
    response.cookies.set(oauthCookie, nonce, { ...cookieOptions, maxAge: 600 })
  }
  return response
}
