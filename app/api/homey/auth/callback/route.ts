import { NextResponse, type NextRequest } from "next/server"
import { auth } from "@/auth"

import { exchangeGrant } from "@/lib/homey-cloud"
import {
  clearAuthorization,
  confirmationLifetime,
  saveAuthorization,
  takeAuthorization,
} from "@/lib/homey-confirmation"
import {
  cookieOptions,
  homeySignInMode,
  oauthCookie,
  validHomeyState,
} from "@/lib/homey-oauth"
import { connectHomeys } from "@/lib/homey-sync"

function redirect(path: string, value?: string, maxAge = 0) {
  const response = NextResponse.redirect(
    new URL(path, process.env.AUTH_URL),
    303
  )
  response.headers.set("Cache-Control", "no-store")
  response.headers.set("Referrer-Policy", "no-referrer")
  if (value !== undefined)
    response.cookies.set(oauthCookie, value, { ...cookieOptions, maxAge })
  return response
}

function finish(
  status: "connected" | "partial" | "denied" | "invalid" | "failed"
) {
  // An old callback must not clear the cookie for a newer attempt.
  return redirect(
    "/control/settings/profile?homey=" + status,
    status === "invalid" ? undefined : ""
  )
}

async function connect(userId: string, code: string) {
  try {
    const grant = await exchangeGrant({
      grant_type: "authorization_code",
      code,
    })
    const result = await connectHomeys(userId, grant)
    return finish(result.failed ? "partial" : "connected")
  } catch {
    return finish("failed")
  }
}

export async function GET(request: NextRequest) {
  if (!process.env.AUTH_URL) return new Response(null, { status: 503 })
  if (homeySignInMode() !== "web") return finish("invalid")
  const userId = (await auth())?.user?.id
  const nonce = request.cookies.get(oauthCookie)?.value
  const params = request.nextUrl.searchParams
  if (!userId || !nonce || !validHomeyState(userId, nonce, params.get("state")))
    return finish("invalid")
  if (params.has("error")) return finish("denied")
  const code = params.get("code")
  if (!code) return finish("invalid")
  if (!nonce.includes(".")) return connect(userId, code)
  const [tab] = nonce.split(".")
  try {
    const key = await saveAuthorization(userId, { providerCode: code })
    return redirect(
      "/api/homey/auth/callback/confirm",
      tab + "." + key,
      confirmationLifetime
    )
  } catch {
    return finish("failed")
  }
}

export async function POST(request: NextRequest) {
  if (!process.env.AUTH_URL) return new Response(null, { status: 503 })
  if (request.headers.get("origin") !== new URL(process.env.AUTH_URL).origin)
    return new Response(null, { status: 403 })
  const userId = (await auth())?.user?.id
  const [tab, key] = request.cookies.get(oauthCookie)?.value.split(".") ?? []
  if (!userId || !tab || !key) return finish("invalid")
  const form = await request.formData().catch(() => null)
  if (!form || form.get("tab") !== tab) return finish("invalid")
  const mode = homeySignInMode()
  if (!mode) return finish("invalid")
  const cli = mode === "cli"
  if (request.nextUrl.searchParams.has("cancel")) {
    await clearAuthorization(userId, key, cli ? tab : undefined)
    return redirect("/control/settings/profile", "")
  }
  if (cli) {
    const code = form.get("code")
    if (typeof code !== "string" || !/^[\x21-\x7e]{1,2048}$/.test(code.trim()))
      return finish("invalid")
    if (!(await clearAuthorization(userId, key, tab))) return finish("invalid")
    return connect(userId, code.trim())
  }
  const confirmation = form.get("confirmation")
  if (typeof confirmation !== "string") return finish("invalid")
  const code = await takeAuthorization(userId, key, confirmation)
  return code ? connect(userId, code) : finish("invalid")
}
