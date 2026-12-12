"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

function HomeyTabSignIn({
  disabled,
  cli,
  connected,
}: {
  disabled: boolean
  cli: boolean
  connected: boolean
}) {
  const [tab, setTab] = useState<string>()
  const [submitting, setSubmitting] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (cli || !tab || !window.BroadcastChannel) return
    const channel = new BroadcastChannel("homey-" + tab)
    channel.onmessage = ({ data }) => {
      if (
        !input.current ||
        typeof data !== "string" ||
        !/^[A-F0-9]{12}$/.test(data)
      )
        return
      input.current.value = data
      input.current.form?.requestSubmit()
    }
    return () => channel.close()
  }, [tab, cli])

  return (
    <>
      <form
        hidden={!!tab}
        method="post"
        action="/api/homey/auth"
        target="_blank"
        rel="noopener"
        onSubmit={(event) => {
          const id = crypto.randomUUID()
          event.currentTarget.action = "/api/homey/auth?tab=" + id
          setTab(id)
        }}
      >
        <Button
          type="submit"
          variant={cli && !connected ? "default" : "outline"}
          disabled={disabled}
        >
          {cli
            ? connected
              ? "Reconnect Homey"
              : "Connect Homey"
            : "Open Homey in a new tab"}
        </Button>
      </form>
      {tab && (
        <form
          className="basis-full space-y-3 rounded-xl bg-muted p-4"
          method="post"
          action="/api/homey/auth/callback"
          onSubmit={(event) => {
            if (submitting) event.preventDefault()
            setSubmitting(true)
          }}
        >
          <input type="hidden" name="tab" value={tab} />
          <p role="status" className="text-sm">
            {submitting
              ? "Connecting to Homey…"
              : cli
                ? "Approve access in the new tab. When cli.athom.com says automatic login failed, paste the code from this sign-in here within five minutes."
                : "Approve access in the new tab. If this page doesn’t update automatically, paste the code shown there."}
          </p>
          <Label htmlFor="homey-confirmation">
            {cli ? "Homey authorization code" : "Homey confirmation code"}
          </Label>
          <Input
            ref={input}
            id="homey-confirmation"
            name={cli ? "code" : "confirmation"}
            type={cli ? "password" : "text"}
            autoComplete={cli ? "off" : "one-time-code"}
            required
            pattern={cli ? undefined : "[a-fA-F0-9]{12}"}
            maxLength={cli ? 2048 : 12}
            readOnly={submitting}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={disabled || submitting}>
              Confirm code
            </Button>
            <Button
              type="submit"
              variant="outline"
              disabled={submitting}
              formNoValidate
              formAction="/api/homey/auth/callback?cancel=1"
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
    </>
  )
}

export default function HomeyConnectionForm({
  isConnected,
  mode,
}: {
  isConnected: boolean
  mode: "web" | "cli" | null
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)

  async function disconnect() {
    setBusy(true)
    try {
      const response = await fetch("/api/homey/disconnect", { method: "POST" })
      if (!response.ok) throw new Error()
      setOpen(false)
      router.replace("/control/settings/profile")
      router.refresh()
      toast.success("Homey account disconnected")
    } catch {
      toast.error("Could not disconnect your Homey account. Try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Sign in on Homey to approve access to your devices, apps and Flows. We
        store encrypted tokens to keep your connection active.
      </p>
      {mode === "cli" && (
        <p className="text-sm text-muted-foreground">
          Homey opens in a new tab. Return here with the code shown on
          cli.athom.com.
        </p>
      )}
      {!mode && (
        <p role="status">
          Homey sign-in is unavailable. The site administrator needs to
          configure Homey OAuth and token encryption.
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        {isConnected && (
          <Button asChild>
            <Link href="/control/homeys">My Homeys</Link>
          </Button>
        )}
        {mode !== "cli" && (
          <form method="post" action="/api/homey/auth">
            <Button
              type="submit"
              disabled={!mode || busy}
              variant={isConnected ? "outline" : "default"}
            >
              {isConnected ? "Reconnect Homey" : "Connect Homey"}
            </Button>
          </form>
        )}
        {mode && (
          <HomeyTabSignIn
            disabled={busy}
            cli={mode === "cli"}
            connected={isConnected}
          />
        )}
        {isConnected && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="destructive">Disconnect</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Disconnect Homey?</DialogTitle>
                <DialogDescription>
                  Remove the saved tokens and connected Homeys. Your dashboard
                  layouts will be kept.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  disabled={busy}
                  onClick={disconnect}
                >
                  {busy ? "Disconnecting…" : "Disconnect"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  )
}
