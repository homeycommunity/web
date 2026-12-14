"use client"

import { useEffect, useState } from "react"
import { Copy, Terminal } from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

const formats = ["HTTP", "VS Code", "Check tools"] as const
function CopyButton({ value, label }: { value: string; label: string }) {
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={!value}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          toast.success("Copied to clipboard")
        } catch {
          toast.error("Select and copy the text manually.")
        }
      }}
    >
      <Copy />
      {label}
    </Button>
  )
}
export function Setup() {
  const [origin, setOrigin] = useState("")
  const [format, setFormat] = useState<(typeof formats)[number]>("HTTP")
  useEffect(() => setOrigin(window.location.origin), [])
  const url = origin + "/api/mcp"
  const snippets = {
    HTTP: {
      help: "Use a client that supports Streamable HTTP and bearer authentication. Replace the placeholder privately in your client.",
      code: [
        "Transport   Streamable HTTP",
        "Server      " + url,
        "Header      Authorization",
        "Value       Bearer <your-flow-key>",
      ].join("\n"),
    },
    "VS Code": {
      help: "Add this server to your MCP configuration. VS Code prompts for the Flow key when it connects.",
      code: JSON.stringify(
        {
          inputs: [
            {
              type: "promptString",
              id: "homeyKey",
              description: "Homey Flow key",
              password: true,
            },
          ],
          servers: {
            homey: {
              type: "http",
              url,
              headers: { Authorization: "Bearer ${input:homeyKey}" },
            },
          },
        },
        null,
        2
      ),
    },
    "Check tools": {
      help: "Set HOMEY_FLOW_KEY in your local shell. This request lists available tools without running a Flow. Look for trigger_flow in the response.",
      code: [
        'curl --fail-with-body "' + url + '"',
        '  -H "Authorization: Bearer $HOMEY_FLOW_KEY"',
        '  -H "Content-Type: application/json"',
        '  -H "Accept: application/json, text/event-stream"',
        "  -d '" +
          JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "tools/list",
            params: {},
          }) +
          "'",
      ].join(" \\\n"),
    },
  }
  const snippet = snippets[format]
  return (
    <section className="sheet space-y-5 lg:mt-4">
      <h2 className="flex items-center gap-3 text-2xl font-extrabold">
        <Terminal className="text-primary" />
        Client setup
      </h2>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <code className="break-all text-sm font-bold text-primary">
          {origin && url}
        </code>
        <CopyButton label="Copy URL" value={origin && url} />
      </div>
      <div className="flex flex-wrap gap-1 rounded-xl bg-muted p-1">
        {formats.map((item) => (
          <button
            key={item}
            type="button"
            className={cn(
              "flex-1 whitespace-nowrap rounded-lg p-2 text-sm font-semibold",
              format === item
                ? "bg-card shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
            aria-pressed={format === item}
            onClick={() => setFormat(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <p className="text-sm leading-6 text-muted-foreground">{snippet.help}</p>
      <pre className="overflow-auto whitespace-pre-wrap break-words rounded-xl border bg-background p-4 text-[13px] leading-6 [overflow-wrap:anywhere]">
        {origin && snippet.code}
      </pre>
      <CopyButton label="Copy example" value={origin && snippet.code} />
      <div className="space-y-2 border-t pt-5 text-sm leading-relaxed">
        <h3 className="font-bold">Tool permission</h3>
        <code className="block break-all text-primary">
          {'trigger_flow({ "confirm": true })'}
        </code>
        <p className="text-muted-foreground">
          The key can run every action in the assigned Flow, including actions
          added later. Revoke the key in API keys to stop access.
        </p>
      </div>
    </section>
  )
}
