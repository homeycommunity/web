"use client"

import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"

export function ConfirmationCode({ tab, code }: { tab: string; code: string }) {
  const [message, setMessage] = useState("Copy code")
  useEffect(() => {
    if (!window.BroadcastChannel) return
    const channel = new BroadcastChannel("homey-" + tab)
    channel.postMessage(code)
    channel.close()
  }, [tab, code])

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setMessage("Copied")
    } catch {
      setMessage("Select the code to copy it")
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <code className="select-all rounded-lg bg-muted p-3 text-lg tracking-wide">
        {code}
      </code>
      <Button variant="outline" onClick={copy} aria-live="polite">
        {message}
      </Button>
    </div>
  )
}
