# Homey Community Space

The website uses Next.js 16 and Node.js 26. Railpack reads `engines.node` from `package.json` unless a higher-priority setting such as `RAILPACK_NODE_VERSION` overrides it.

## Build and verify

Install development dependencies in the build stage for Prisma, TypeScript and Tailwind CSS. All npm dependencies are public.

```bash
npm ci --include=dev
npm run build
npm run lint
npm start
```

The build generates Prisma Client and runs Next.js with Turbopack. Page generation uses two workers to limit peak memory. Next.js 16 runs TypeScript checks during the build. Run ESLint separately with `npm run lint`.

## Connect a Homey account

1. Use your own Athom OAuth client with the redirect URI `https://cli.athom.com` (no trailing slash). Confirm that Athom allows this exact URI for your client. Set `AUTH_URL` to the website origin and set `ATHOM_CLIENT_ID` and `ATHOM_CLIENT_SECRET` on the server. Keep these separate from the site's Logto credentials.
2. Set a stable server-only `ENCRYPTION_SECRET` with at least 32 hexadecimal characters. Existing installations must keep their original value. The legacy AES-GCM format uses the first 32 hex characters together with a per-user key. Accounts that relied on the former built-in fallback, changed OAuth clients or lost their encryption key need to reconnect.
3. Apply `npm run migrate:deploy` before starting the new server. The migrations widen the encrypted access and refresh columns to `TEXT` and add `homey_authorizations` for pending sign-ins. Keep the widened columns if rolling back the application.
4. Open **Profile → Connect Homey**. Approve access in the new tab. Athom's CLI page reports that automatic login failed and displays a code. Copy only the code from this sign-in, return to Profile and choose **Confirm code** within five minutes. **Cancel** clears the pending sign-in.
5. Check **My Homeys → Refresh** and open a dashboard. **Reconnect Homey** replaces the authorization. **Disconnect** deletes local grants, sessions and synced Homeys, and keeps dashboard layouts.

Hosted sign-in starts at the same relay as `homey@4.6.4`. The site supplies port zero because it has no local CLI listener. The relay builds the authorization URL and displays the code for manual entry. This relies on the relay's current fallback behavior. The site checks the signed-in user, browser and initiating tab before exchanging the code once. As in `homey-api@3.21.3`, code exchange and refresh omit `redirect_uri`.

For local development, set `AUTH_URL` to the exact origin you open in the browser, for example `http://127.0.0.1:3000`. Register `http://127.0.0.1:3000/auth` with your development OAuth client. The site preserves the configured loopback host and port. Keep the same host throughout sign-in so the browser sends the session cookie.

For an existing web client registered with the website callback, set `ATHOM_REDIRECT_URI=https://<site-host>/api/homey/auth/callback` on the server to retain automatic return. The origin must match `AUTH_URL`. To test the CLI flow locally, set `ATHOM_REDIRECT_URI=https://cli.athom.com`. This is also the default on hosted sites.

For scheduled sync, send `GET /api/roller` with the server's `ROLLER_KEY` in the `x-roller-key` header every 10 minutes. It refreshes grants due within 15 minutes. Check the returned `failed` and `offline` counts. Manual refresh and Homey requests also renew expiring grants on demand. A rejected session can trigger one retry of a read. Device writes and Flow triggers are never replayed automatically.

The installer can still POST a `token` object to `/api/hcs/authorize` with `access_token`, optional `refresh_token`, and `expires_in` in seconds or `expires_at` as an ISO timestamp or Unix time. Refresh requires a grant issued for the configured OAuth client. The server discovers the authorized Homeys from Athom. Direct installers use `sessionToken` from `GET /api/hcs/homey-token/<homeyId>`. The response no longer includes the account-wide `token` field.

Run `npm test` for OAuth checks. To include the concurrency and session tests, set `HOMEY_TEST_DATABASE_URL` to a separate migrated MySQL database. The tests use simulated Homey responses.

## License

Licensed under the [MIT license](https://github.com/shadcn/ui/blob/main/LICENSE.md).

## Dashboard and Flow connections

Apply the additive MySQL migration with `npm run migrate:deploy` before deploying the new server. Generate Prisma Client with `npm exec prisma generate`. Old keys have no Flow binding. Revoke new Flow keys before reverting to a version that does not enforce v1 scopes.

1. Open `/control`, connect a Homey, and open **Manage API keys**.
2. Select **Homey Flows**, one Homey and one enabled, manually triggerable standard Flow. Use a harmless test Flow. Name the key for the service and Flow. Save the key once in the service's secret store.
3. Set the HTTP header `Authorization: Bearer <key>` over HTTPS. Never send keys in a URL. An external service sends an empty POST to `/api/v1/flows/trigger`. A successful response is `{"triggered":true}`, not confirmation that all actions completed.
4. For MCP, use the same site's `/api/mcp` Streamable HTTP endpoint with a client that supports a custom bearer header. Require user approval for each `trigger_flow` call with `{"confirm":true}`. The flag is not proof of human approval. The server does not offer OAuth discovery.
5. Check the Flow in Homey. Revoke the key and verify the next call returns 401. Missing scope or binding returns 403. On a timeout or 502 check Homey before retrying: repeated calls can run the Flow twice.

Clients cannot choose a different target at invocation time. Changes to a Flow can change what its key runs. Revoke a key before changing the Flow's purpose. Existing v1 clients now need the advertised scopes: `homey:apps` for Homey apps and `read:apps` for version listing. When creating keys via `/api/apikeys`, send a future ISO timestamp or explicitly set `noExpiry: true`.

## Private device dashboards

Run `npm run migrate:deploy` and regenerate Prisma Client before starting the updated site. Open **Dashboard → Device dashboards → New dashboard**, name the view, choose one connected Homey and select up to 64 devices. Arrange tiles with the arrow buttons, then save. Reload to check the saved order.

Choose automatic refresh every 30 seconds (default), 1 minute or 5 minutes in the foreground, or select manual refresh. Disconnecting a Homey keeps the layout. Missing devices stay in place until you remove them. Deleting a dashboard does not change devices or Flows.

- **Build from a room** fills a new draft with the zone name and up to 64 devices directly assigned to it. Review the selection before saving. Later zone changes do not change the saved dashboard.
- **Flow shortcuts** lets you select up to 12 enabled, manually triggerable standard Flows from the same Homey. Save before running them. No external API key is needed.
- **Show history** loads numeric Homey Insights logs on demand. Choose a log and a 24-hour or 7-day window. Reload the chart separately from current readings. Devices without numeric logs have no chart.
- Saved dashboards, including wall mode, can switch devices, adjust brightness and set thermostat targets where Homey reports writable capabilities and supported limits. The editor does not send commands. Confirm each device change or Flow run. If a request times out, check Homey before repeating it. Anyone with access to the signed-in tablet can confirm actions.

Use **Duplicate** to try a different layout without changing the original. Drag tiles by their handles or use the arrow buttons. Set a tile name, feature a single reading or select **Wide tile** to span two columns where space permits. Choose **Show all readings** to restore the full list. Save the layout and open **Wall mode** for a full-window view. Use Close or Escape to exit.
