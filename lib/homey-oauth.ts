import { createHash, randomBytes } from "node:crypto"

import {
  homeyAuthorizationUrl,
  homeyCallbackPath,
  homeyOAuth,
} from "./homey-cloud"
import { getEnvironmentKey } from "./token-encryption"

export const oauthCookie = "homey-link"
export const cookieOptions = {
  path: homeyCallbackPath,
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
} as const

function stateFor(userId: string, nonce: string) {
  return createHash("sha256")
    .update(userId)
    .update(":")
    .update(nonce)
    .digest("base64url")
}

export function startHomeyOAuth(userId: string, tab?: string) {
  const random = randomBytes(32).toString("base64url")
  const nonce = tab ? tab + "." + random : random
  return { nonce, url: homeyAuthorizationUrl(stateFor(userId, nonce)) }
}

export function validHomeyState(
  userId: string,
  nonce: string | undefined,
  state: string | null
) {
  return !!nonce && stateFor(userId, nonce) === state
}

export function homeySignInMode(): "cli" | "web" | null {
  try {
    getEnvironmentKey()
    return homeyOAuth().cli ? "cli" : "web"
  } catch {
    return null
  }
}
