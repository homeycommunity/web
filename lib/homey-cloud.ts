import axios from "axios"
import { z } from "zod"

const cloud = axios.create({
  baseURL: "https://api.athom.com",
  maxRedirects: 0,
  timeout: 8000,
})

export class ReconnectHomey extends Error {}

export const homeyCallbackPath = "/api/homey/auth/callback"
const cliRedirect = "https://cli.athom.com"

export function isLoopbackSite(site: URL) {
  return ["localhost", "127.0.0.1", "[::1]"].includes(site.hostname)
}

export function homeyOAuth() {
  const { AUTH_URL, ATHOM_CLIENT_ID, ATHOM_CLIENT_SECRET } = process.env
  if (!AUTH_URL || !ATHOM_CLIENT_ID || !ATHOM_CLIENT_SECRET) {
    throw new Error("Missing Homey OAuth settings")
  }
  const site = new URL(AUTH_URL)
  const local = isLoopbackSite(site)
  if (site.protocol !== "https:" && !(local && site.protocol === "http:")) {
    throw new Error("Homey requires HTTPS")
  }
  const webCallback = new URL(homeyCallbackPath, site.origin).href
  const localCallback = new URL("/auth", site.origin).href
  const callback =
    process.env.ATHOM_REDIRECT_URI || (local ? localCallback : cliRedirect)
  if (
    callback !== cliRedirect &&
    callback !== webCallback &&
    !(local && callback === localCallback)
  ) {
    throw new Error("Unrecognized Homey redirect URI")
  }
  return {
    callback,
    cli: callback === cliRedirect,
    clientId: ATHOM_CLIENT_ID,
    clientSecret: ATHOM_CLIENT_SECRET,
  }
}

export function homeyAuthorizationUrl(state: string) {
  const { clientId, callback, cli } = homeyOAuth()
  if (cli) {
    // Athom stores the port before redirecting. Port zero selects manual return
    // without sending a code to a previous CLI listener on this computer.
    const url = new URL(cliRedirect)
    url.search = new URLSearchParams({ port: "0", clientId }).toString()
    return url
  }
  const url = new URL("https://api.athom.com/oauth2/authorise")
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callback,
    response_type: "code",
    state,
  }).toString()
  return url
}

const tokenValue = z.string().min(1).max(16000)
const credentials = z.object({
  access_token: tokenValue,
  refresh_token: tokenValue.nullish(),
})
const lifetime = z.number().int().positive().max(2147483647)
const grantResponse = credentials.extend({ expires_in: lifetime })

export const installerGrant = credentials
  .extend({
    expires_in: lifetime.optional(),
    expires_at: z
      .union([z.iso.datetime({ offset: true }), z.number().positive()])
      .optional(),
  })
  .transform((input, ctx) => {
    const raw = input.expires_at
    const expires =
      raw === undefined
        ? new Date(Date.now() + (input.expires_in ?? 0) * 1000)
        : new Date(typeof raw === "number" && raw < 1e12 ? raw * 1000 : raw)
    if (
      !Number.isFinite(expires.getTime()) ||
      expires.getTime() <= Date.now()
    ) {
      ctx.addIssue({ code: "custom", message: "A future expiry is required" })
      return z.NEVER
    }
    return {
      accessToken: input.access_token,
      refreshToken: input.refresh_token ?? null,
      expires,
    }
  })
export type HomeyGrant = z.output<typeof installerGrant>

type Grant =
  | { grant_type: "authorization_code"; code: string }
  | { grant_type: "refresh_token"; refresh_token: string }

export async function exchangeGrant(grant: Grant): Promise<HomeyGrant> {
  const { clientId, clientSecret } = homeyOAuth()
  const response = await cloud.post<unknown>(
    "/oauth2/token",
    new URLSearchParams(grant),
    {
      auth: { username: clientId, password: clientSecret },
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      validateStatus: () => true,
    }
  )
  if (response.status !== 200) {
    if (
      z
        .object({ error: z.enum(["invalid_grant", "Invalid refresh token"]) })
        .safeParse(response.data).success
    )
      throw new ReconnectHomey()
    throw new Error("Athom token exchange failed")
  }
  const token = grantResponse.parse(response.data)
  const refreshToken =
    token.refresh_token ??
    (grant.grant_type === "refresh_token" ? grant.refresh_token : null)
  if (!refreshToken) throw new ReconnectHomey()
  return {
    accessToken: token.access_token,
    refreshToken,
    expires: new Date(Date.now() + token.expires_in * 1000),
  }
}

const homeyId = z.string().min(1).max(191)
const endpoint = z
  .url({ protocol: /^https$/ })
  .transform((value) => value.replace(/\/+$/, ""))
  .nullish()
const homey = z
  .object({
    _id: homeyId.optional(),
    id: homeyId.optional(),
    name: z.string().max(191).nullish(),
    remoteUrl: endpoint.catch(null),
    localUrlSecure: endpoint.catch(null),
    remoteUrlForwarded: endpoint.catch(null),
  })
  .transform((item) => ({
    homeyId: homeyId.parse(item._id ?? item.id),
    name: item.name ?? null,
    remoteUrl: item.remoteUrl ?? null,
    localUrl: item.localUrlSecure ?? null,
    remoteForwardedUrl: item.remoteUrlForwarded ?? null,
  }))
const profile = z.object({ homeys: z.array(homey) })

export async function fetchHomeys(accessToken: string) {
  const response = await cloud.get<unknown>("/user/me", {
    headers: { Authorization: "Bearer " + accessToken },
  })
  return profile.parse(response.data).homeys
}

export async function delegate(accessToken: string, homeyId: string) {
  const delegation = await cloud.post<unknown>(
    "/delegation/token",
    {},
    {
      params: { audience: "homey", homeyId },
      headers: { Authorization: "Bearer " + accessToken },
    }
  )
  return tokenValue.parse(delegation.data)
}

export async function loginToHomey(
  token: string,
  homeyId: string,
  remoteUrl: string
) {
  const login = await axios.post<unknown>(
    remoteUrl + "/api/manager/users/login",
    { token },
    { headers: { "X-Homey-ID": homeyId }, maxRedirects: 0, timeout: 8000 }
  )
  return tokenValue.parse(login.data)
}
