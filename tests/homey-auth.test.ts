import assert from "node:assert/strict"
import { randomBytes } from "node:crypto"
import { test } from "node:test"
import axios, { AxiosError, type AxiosAdapter } from "axios"

process.env.AUTH_URL = "https://site.example"
process.env.ATHOM_CLIENT_ID = "test-client"
process.env.ATHOM_CLIENT_SECRET = randomBytes(32).toString("hex")
process.env.ENCRYPTION_SECRET = randomBytes(16).toString("hex")
delete process.env.EMITTER_KEYGEN
delete process.env.ATHOM_REDIRECT_URI

let respond: AxiosAdapter = async () => {
  throw new Error("Unexpected request")
}
axios.defaults.adapter = (request) => respond(request)

test("hosted sign-in starts at the Athom CLI relay with manual return", async (t) => {
  const { startHomeyOAuth, homeySignInMode } =
    await import("../lib/homey-oauth")
  t.after(() => {
    delete process.env.ATHOM_REDIRECT_URI
  })
  assert.equal(homeySignInMode(), "cli")
  const { url } = startHomeyOAuth(
    "owner",
    "3e427d24-9f4b-4555-bd2c-937fa1863dfd"
  )
  assert.equal(url.origin, "https://cli.athom.com")
  assert.equal(url.pathname, "/")
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    port: "0",
    clientId: "test-client",
  })
  process.env.ATHOM_REDIRECT_URI = "https://other.example"
  assert.equal(homeySignInMode(), null)
})

test("web sign-in is bound to the browser and the signed-in user", async (t) => {
  t.after(() => {
    delete process.env.ATHOM_REDIRECT_URI
  })
  process.env.ATHOM_REDIRECT_URI =
    "https://site.example/api/homey/auth/callback"
  const { startHomeyOAuth, validHomeyState } =
    await import("../lib/homey-oauth")
  const { url, nonce } = startHomeyOAuth("owner")
  const state = url.searchParams.get("state")
  assert.equal(
    url.origin + url.pathname,
    "https://api.athom.com/oauth2/authorise"
  )
  assert.equal(url.searchParams.get("response_type"), "code")
  assert.equal(
    url.searchParams.get("redirect_uri"),
    "https://site.example/api/homey/auth/callback"
  )
  assert(!url.searchParams.has("client_secret"))
  assert(validHomeyState("owner", nonce, state))
  assert(!validHomeyState("other", nonce, state))
  assert(!validHomeyState("owner", undefined, state))
  assert(!validHomeyState("owner", nonce, "invalid"))
  const tab = startHomeyOAuth("owner", "3e427d24-9f4b-4555-bd2c-937fa1863dfd")
  const tabState = tab.url.searchParams.get("state")
  assert(validHomeyState("owner", tab.nonce, tabState))
  assert(!validHomeyState("owner", tab.nonce.split(".")[1], tabState))
})

test("local Homey authorization returns to /auth on the configured loopback port", async (t) => {
  const { startHomeyOAuth } = await import("../lib/homey-oauth")
  const { GET } = await import("../app/auth/route")
  const original = process.env.AUTH_URL
  t.after(() => {
    process.env.AUTH_URL = original
  })
  assert.equal(GET(new Request("https://site.example/auth")).status, 404)
  for (const host of ["127.0.0.1", "localhost", "[::1]"]) {
    const origin = `http://${host}:31234`
    process.env.AUTH_URL = origin
    const { url } = startHomeyOAuth("owner")
    assert.equal(url.searchParams.get("redirect_uri"), origin + "/auth")
    const state = url.searchParams.get("state")!
    const response = GET(
      new Request(
        origin +
          "/auth?code=one%2Btwo&state=" +
          state +
          "&next=https://other.example"
      )
    )
    assert.equal(response.status, 303)
    assert.equal(
      response.headers.get("location"),
      origin + "/api/homey/auth/callback?state=" + state + "&code=one%2Btwo"
    )
    assert.equal(response.headers.get("cache-control"), "no-store")
    assert.equal(response.headers.get("referrer-policy"), "no-referrer")
  }
  process.env.AUTH_URL = "http://localhost.example"
  assert.throws(() => startHomeyOAuth("owner"), /HTTPS/)
})

test("authorization and refresh use client authentication and respect rotation", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2026, 0, 1) })
  const { exchangeGrant, installerGrant, ReconnectHomey } =
    await import("../lib/homey-cloud")
  let calls = 0
  respond = async (config) => {
    assert.equal(config.url, "/oauth2/token")
    assert.equal(config.auth?.username, process.env.ATHOM_CLIENT_ID)
    assert(config.auth?.password === process.env.ATHOM_CLIENT_SECRET)
    const form = new URLSearchParams(config.data)
    assert(!form.has("redirect_uri"))
    calls++
    const first = calls === 1
    assert.equal(
      form.get("grant_type"),
      first ? "authorization_code" : "refresh_token"
    )
    assert.equal(
      form.get(first ? "code" : "refresh_token"),
      first ? "code+1" : "original"
    )
    const data =
      calls === 4
        ? { error: "invalid_grant" }
        : {
            access_token: "access",
            expires_in: 3600,
            refresh_token: first
              ? "original"
              : calls === 2
                ? undefined
                : "rotated",
          }
    return {
      config,
      data,
      status: calls === 4 ? 400 : 200,
      statusText: "",
      headers: {},
    }
  }
  const grant = await exchangeGrant({
    grant_type: "authorization_code",
    code: "code+1",
  })
  assert.equal(grant.expires.getTime(), Date.UTC(2026, 0, 1, 1))
  assert.equal(grant.refreshToken, "original")
  const refresh = () =>
    exchangeGrant({ grant_type: "refresh_token", refresh_token: "original" })
  assert.equal((await refresh()).refreshToken, "original")
  assert.equal((await refresh()).refreshToken, "rotated")
  await assert.rejects(refresh, ReconnectHomey)
  for (const expires_at of [
    grant.expires.toISOString(),
    grant.expires.getTime(),
    grant.expires.getTime() / 1000,
  ]) {
    const imported = installerGrant.parse({
      access_token: "access",
      expires_at,
    })
    assert.equal(imported.expires.getTime(), grant.expires.getTime())
  }
  assert(
    !installerGrant.safeParse({ access_token: "access", expires_at: 0 }).success
  )
})

test(
  "MySQL keeps one rotated grant across concurrent readers, offline hubs and session replacement",
  {
    skip:
      !process.env.HOMEY_TEST_DATABASE_URL &&
      "Set HOMEY_TEST_DATABASE_URL to a migrated test database",
  },
  async (t) => {
    process.env.DATABASE_URL = process.env.HOMEY_TEST_DATABASE_URL
    const { prisma } = await import("../lib/prisma")
    const { connectHomeys, disconnectHomeys, refreshHomeys } =
      await import("../lib/homey-sync")
    const { cloudToken } = await import("../lib/homey-tokens")
    const { getHomeySession, homeyClient, installSession } =
      await import("../lib/session-token")
    const { decryptToken } = await import("../lib/token-encryption")
    const { id: userId } = await prisma.user.create({
      data: { name: "Test owner" },
    })
    t.after(async () => {
      await disconnectHomeys(userId)
      await prisma.user.delete({ where: { id: userId } })
      await prisma.$disconnect()
    })
    const access = "a".repeat(220)
    let rejectCloud = false
    let offline = false,
      rotations = 0,
      sessions = 0,
      reads = 0,
      writes = 0
    const started = Promise.withResolvers<void>()
    const resume = Promise.withResolvers<void>()
    const homeys = [
      { _id: "a", name: "Kitchen", remoteUrl: "https://a.example" },
      { _id: "b", name: "Office", remoteUrl: "https://b.example" },
    ]
    respond = async (config) => {
      const url = new URL(axios.getUri(config))
      function reply(data: unknown, status = 200) {
        const response = { data, config, status, headers: {}, statusText: "" }
        if (status >= 400)
          throw new AxiosError(
            "Rejected",
            "ERR_BAD_REQUEST",
            config,
            undefined,
            response
          )
        return response
      }
      if (url.pathname === "/oauth2/token") {
        rotations++
        started.resolve()
        await resume.promise
        return reply({
          access_token: "new-access",
          refresh_token: "rotated",
          expires_in: 3600,
        })
      }
      if (url.hostname === "api.athom.com") {
        assert.equal(
          config.headers.Authorization,
          "Bearer " + (rotations ? "new-access" : access)
        )
        if (url.pathname === "/user/me") {
          if (rejectCloud) {
            rejectCloud = false
            return reply({ error: "invalid_token" }, 401)
          }
          return reply({ homeys })
        }
        assert.equal(url.pathname, "/delegation/token")
        assert.equal(url.searchParams.get("audience"), "homey")
        return reply("delegate-" + url.searchParams.get("homeyId"))
      }
      const hub = url.hostname.split(".")[0]
      assert.equal(config.headers["X-Homey-ID"], hub)
      if (offline && hub === "b") throw new Error("offline")
      if (url.pathname.endsWith("/users/login")) {
        assert.deepEqual(JSON.parse(config.data), { token: "delegate-" + hub })
        return reply("session-" + hub + "-" + ++sessions)
      }
      if (url.pathname.endsWith("/apps/app"))
        return reply({ demo: { name: "Demo", version: "1", origin: "store" } })
      if (url.pathname.endsWith("/sessions/session/me")) return reply({}, 401)
      if (config.method === "post") {
        writes++
        return reply({}, 401)
      }
      if (++reads === 1) return reply({}, 401)
      return reply(config.headers.Authorization)
    }
    const readRow = () =>
      prisma.homeyToken.findUniqueOrThrow({ where: { userId } })
    const hub = (homeyId: string) =>
      prisma.homey.findUniqueOrThrow({
        where: { homeyId_userId: { userId, homeyId } },
      })
    const result = await connectHomeys(userId, {
      accessToken: access,
      refreshToken: "original",
      expires: new Date(Date.now() + 3600000),
    })
    assert.deepEqual(result, { total: 2, failed: 0 })
    const before = await readRow()
    assert.equal(
      decryptToken(before.accessToken, before.encryptionKey!),
      access
    )
    assert.equal(await getHomeySession("someone-else", { homeyId: "a" }), null)
    const office = await hub("b")
    assert.match(
      decryptToken(office.sessionToken!, before.encryptionKey!),
      /^session-b-/
    )
    await prisma.homeyToken.update({
      where: { userId },
      data: { expires: new Date(0) },
    })
    const first = cloudToken(userId)
    await started.promise
    const second = cloudToken(userId)
    resume.resolve()
    const responses = await Promise.all([first, second])
    assert.equal(rotations, 1)
    assert.deepEqual(
      responses.map((r) => r.accessToken),
      ["new-access", "new-access"]
    )
    offline = true
    assert.deepEqual(await refreshHomeys(userId), { total: 2, failed: 1 })
    const after = await readRow()
    assert.equal(
      decryptToken(after.refreshToken!, after.encryptionKey!),
      "rotated"
    )
    assert.equal(after.encryptionKey, before.encryptionKey)
    assert.equal((await hub("b")).sessionToken, office.sessionToken)
    await prisma.homey.update({
      where: { id: (await hub("a")).id },
      data: { sessionToken: "old-plaintext" },
    })
    const client = await homeyClient(userId, { homeyId: "a" })
    assert(client)
    const read = await client.get("/devices/device")
    assert.equal(read.data, "Bearer session-a-" + sessions)
    assert.equal((await client.get("/devices/device")).data, read.data)
    assert.equal(reads, 3)
    await assert.rejects(client.post("/flow/flow/demo/trigger", {}))
    assert.equal(writes, 1)
    const previous = sessions
    const install = await installSession(userId, { homeyId: "a" })
    assert.equal(install?.sessionToken, "session-a-" + (previous + 1))
    assert.equal(rotations, 1)
    // An overlapping scheduled job saw the original grant before the first rotation.
    await refreshHomeys(userId, before.accessToken)
    assert.equal(rotations, 1)
    rejectCloud = true
    const recovered = await refreshHomeys(userId)
    assert.equal(rotations, 2)
    assert.deepEqual(recovered, { total: 2, failed: 1 })
    homeys.pop()
    await refreshHomeys(userId)
    assert.equal(await prisma.homey.count({ where: { userId } }), 1)
    const current = await readRow()
    respond = async (config) => ({
      config,
      status: 400,
      statusText: "",
      headers: {},
      data: { error: "invalid_grant" },
    })
    const { ReconnectHomey } = await import("../lib/homey-cloud")
    await assert.rejects(
      refreshHomeys(userId, current.accessToken),
      ReconnectHomey
    )
    assert.equal((await readRow()).accessToken, current.accessToken)
    await disconnectHomeys(userId)
    assert.equal(await getHomeySession(userId, { homeyId: "a" }), null)
    assert.equal(await prisma.homeyToken.count({ where: { userId } }), 0)
  }
)

test(
  "Homey confirmation requires the same browser and owner and can be claimed only once",
  {
    skip:
      !process.env.HOMEY_TEST_DATABASE_URL &&
      "Set HOMEY_TEST_DATABASE_URL to a migrated test database",
  },
  async (t) => {
    process.env.DATABASE_URL = process.env.HOMEY_TEST_DATABASE_URL
    const { prisma } = await import("../lib/prisma")
    const {
      saveAuthorization,
      pendingConfirmation,
      takeAuthorization,
      clearAuthorization,
    } = await import("../lib/homey-confirmation")
    const { id } = await prisma.user.create({ data: { name: "Tab owner" } })
    t.after(async () => {
      await prisma.user.delete({ where: { id } })
      await prisma.$disconnect()
    })
    t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2026, 0, 1) })
    const cli = await saveAuthorization(id, { tab: "first" })
    assert.equal(await pendingConfirmation(id, cli), null)
    assert.equal(await clearAuthorization(id, cli, "second"), false)
    assert.equal(await clearAuthorization("other", cli, "first"), false)
    assert.equal(await clearAuthorization(id, cli, "first"), true)
    assert.equal(await clearAuthorization(id, cli, "first"), false)
    const key = await saveAuthorization(id, { providerCode: "provider-code" })
    const code = await pendingConfirmation(id, key)
    assert(code)
    assert.notEqual(code, "provider-code")
    const row = await prisma.homeyAuthorization.findUniqueOrThrow({
      where: { userId: id },
    })
    assert(!JSON.stringify(row).includes("provider-code"))
    assert.equal(await pendingConfirmation("other", key), null)
    assert.equal(
      await pendingConfirmation(id, randomBytes(16).toString("hex")),
      null
    )
    assert.equal(await takeAuthorization(id, key, "wrong-code"), null)
    assert.equal(await takeAuthorization("other", key, code), null)
    const claims = await Promise.all([
      takeAuthorization(id, key, code),
      takeAuthorization(id, key, code),
    ])
    assert.deepEqual(claims.sort(), [null, "provider-code"])
    assert.equal(await takeAuthorization(id, key, code), null)
    const cancelled = await saveAuthorization(id, {
      providerCode: "cancelled-code",
    })
    const cancelledCode = await pendingConfirmation(id, cancelled)
    assert(cancelledCode)
    assert.equal(await clearAuthorization(id, cancelled), true)
    assert.equal(await takeAuthorization(id, cancelled, cancelledCode), null)
    const next = await saveAuthorization(id, { providerCode: "second-code" })
    const second = await pendingConfirmation(id, next)
    assert(second)
    t.mock.timers.tick(300_000)
    assert.equal(await pendingConfirmation(id, next), null)
    assert.equal(await takeAuthorization(id, next, second), null)
  }
)
