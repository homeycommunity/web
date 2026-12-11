# next-template

A Next.js 13 template for building apps with Radix UI and Tailwind CSS.

## Usage

```bash
npx create-next-app -e https://github.com/shadcn/next-template
```

## Features

- Next.js 13 App Directory
- Radix UI Primitives
- Tailwind CSS
- Icons from [Lucide](https://lucide.dev)
- Dark mode with `next-themes`
- Tailwind CSS class sorting, merging and linting.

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
