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

## Explore the site

- Open `/store` and search by developer, app name or identifier. Select a category or release type, then copy the URL to share the filters. Bookmarks stay in the current browser. A link with the Saved filter shows the recipient’s own bookmarks.
- Open `/dashboards` to try the editor with sample devices. **Save locally** stores a single example in this browser. **Reset** restores the starting layout in the editor. Save again to replace the stored example. The sample and homepage controls do not operate real devices.
- Open `/mcp` to create a Flow key and copy a Streamable HTTP or VS Code configuration. **Check tools** shows a command that lists available tools without running a Flow.
- Open `/roadmap` for community links, recent releases and app publishing.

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

## Flow Studio

Open **Flows** at `/flows`. Pick **Sample Homey** to try Welcome home, Warm mornings or Movie night. Preview shows the cards and their arguments. The sample never sends commands to Homey.

1. Select your connected Homey. Choose one trigger, up to 8 conditions and up to 12 actions. Search the available cards by source or title. Every condition must pass.
2. Use **Local drafts** to save and reopen a named draft on this browser. The studio separates drafts by Homey. Browser storage is visible to anyone using that browser profile, so leave private information out. Closing the page discards unsaved edits.
3. Choose **Review Flow** and confirm **Create disabled Flow**. The server checks the account, reloads the hub’s card definitions and validates the arguments. Creation needs Homey Flow write access. If the result is uncertain, check Homey before trying again.
4. Review the disabled Flow in Homey and enable it there. Enabled standard Flows with a manual trigger can be added to dashboard shortcuts or assigned to a Flow key. Creating a Flow grants no API or MCP access.

Flow Studio supports Homey v3 standard cards with no arguments or with numeric, range, text, time and dropdown fields. Use Homey to edit existing Flows and for Advanced Flows, tags and autocomplete fields.

## Dashboard and Flow connections

Apply the additive MySQL migration with `npm run migrate:deploy` before deploying the new server. Generate Prisma Client with `npm exec prisma generate`. Old keys have no Flow binding. Revoke new Flow keys before reverting to a version that does not enforce v1 scopes.

1. Open `/control`, connect a Homey, and open **Manage API keys**.
2. Select **Homey Flows**, one Homey and one enabled, manually triggerable standard Flow. Use a harmless test Flow. Name the key for the service and Flow. Save the key once in the service's secret store.
3. Set the HTTP header `Authorization: Bearer <key>` over HTTPS. Never send keys in a URL. An external service sends an empty POST to `/api/v1/flows/trigger`. A successful response is `{"triggered":true}`, not confirmation that all actions completed.
4. For MCP, use the same site's `/api/mcp` Streamable HTTP endpoint with a client that supports a custom bearer header. Require user approval for each `trigger_flow` call with `{"confirm":true}`. The flag is not proof of human approval. The server does not offer OAuth discovery.
5. Check the Flow in Homey. Revoke the key and verify the next call returns 401. Missing scope or binding returns 403. On a timeout or 502 check Homey before retrying: repeated calls can run the Flow twice.

Clients cannot choose a different target at invocation time. Changes to a Flow can change what its key runs. Revoke a key before changing the Flow's purpose. Existing v1 clients now need the advertised scopes: `homey:apps` for Homey apps and `read:apps` for version listing. When creating keys via `/api/apikeys`, send a future ISO timestamp or explicitly set `noExpiry: true`.

## Private device dashboards

Run `npm run migrate:deploy` and regenerate Prisma Client before starting the updated site. Open **Dashboards → New dashboard**, name the view, choose one connected Homey and select up to 64 devices. Arrange tiles with the arrow buttons, then save. Reload to check the saved order.

Choose automatic refresh every 30 seconds (default), 1 minute or 5 minutes in the foreground, or select manual refresh. Disconnecting a Homey keeps the layout. Missing devices stay in place until you remove them. Deleting a dashboard does not change devices or Flows.

- **Build from a room** fills a new draft with the zone name and up to 64 devices directly assigned to it. Review the selection before saving. Later zone changes do not change the saved dashboard.
- Use the star to mark favorites. Open a tile’s settings to assign a group. Filter by group or favorites in the saved dashboard and wall mode.
- **Pinned chart** shows 24 hours or 7 days of Homey Insights. Pin up to four tiles per dashboard. The chart uses the featured reading when a matching numeric log exists, otherwise the first numeric log. Pinned charts refresh every five minutes in the foreground. Use the pointer or arrow keys to inspect readings.
- **Flow shortcuts** lets you search, order and select up to 12 enabled, manually triggerable standard Flows from the same Homey. Save before running them. No external API key is needed.
- **Show history** loads numeric Homey Insights logs on demand. Choose a log and a 24-hour or 7-day window. Reload the chart separately from current readings. Devices without numeric logs have no chart.
- Saved dashboards, including wall mode, can switch devices, adjust brightness and set thermostat targets where Homey reports writable capabilities and supported limits. The editor does not send commands. Confirm each device change or Flow run. If a request times out, check Homey before repeating it. Anyone with access to the signed-in tablet can confirm actions.

Use **Duplicate** to try a different layout without changing the original. Drag tiles by their handles or use the arrow buttons. Choose a palette, background and maximum column count. **Compact** reduces the spacing and **Clock** shows the display device’s local time. Open the sliders on a tile to set a name, note, icon, accent and featured reading. Select **Wide tile** to span two columns where space permits. Choose **All readings** to restore the full list. **Hide device controls** only changes the display. Anyone with access to the signed-in account can enable them again. Save the layout and open **Wall mode** for a full-window view. Use Close or Escape to exit.
