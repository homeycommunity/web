import { useEffect, useState } from "react"
import { FolderOpen, Save, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { z } from "zod"

import { Button } from "@/components/ui/button"

import { draftSchema, type FlowDraft } from "./model"

function read(key: string) {
  return z
    .array(draftSchema)
    .parse(JSON.parse(localStorage.getItem(key) ?? "[]"))
}

export function DraftLibrary({
  target,
  draft,
  load,
}: {
  target: string
  draft: FlowDraft
  load: (draft: FlowDraft) => void
}) {
  const key = "homey-community:flows:" + (target || "sample")
  const [saved, setSaved] = useState<FlowDraft[]>([])
  useEffect(() => {
    function sync() {
      try {
        setSaved(read(key))
      } catch {
        toast.error("Cannot read saved drafts in this browser.")
      }
    }
    sync()
    window.addEventListener("storage", sync)
    return () => window.removeEventListener("storage", sync)
  }, [key])
  function write(name: string, action: "save" | "remove") {
    try {
      const current = read(key)
      const exists = current.some((item) => item.name === name)
      if (
        action === "remove" &&
        !window.confirm("Remove “" + name + "” from this browser?")
      )
        return
      if (
        action === "save" &&
        exists &&
        !window.confirm(
          "Replace the saved draft “" + name + "” in this browser?"
        )
      )
        return
      const other = current.filter((item) => item.name !== name)
      const next = action === "save" ? [{ ...draft, name }, ...other] : other
      localStorage.setItem(key, JSON.stringify(next))
      setSaved(next)
      toast.success(
        action === "save"
          ? "Draft saved in this browser"
          : "Local draft removed"
      )
    } catch {
      toast.error("Cannot update local drafts. Check browser storage.")
    }
  }
  return (
    <details className="sheet">
      <summary className="cursor-pointer font-bold">
        Local drafts · {saved.length}
      </summary>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-xl text-sm text-muted-foreground">
          Save a named draft on this browser for the selected Homey. Anyone
          using this browser profile can read saved fields. Leave out private
          information.
        </p>
        <Button
          variant="outline"
          disabled={!draft.name.trim()}
          onClick={() => write(draft.name.trim(), "save")}
        >
          <Save />
          Save draft
        </Button>
      </div>
      {saved.map((item) => (
        <div
          className="mt-4 flex items-center justify-between gap-3 border-t pt-4"
          key={item.name}
        >
          <button
            type="button"
            className="flex min-w-0 items-center gap-3 text-left font-semibold hover:text-primary"
            onClick={() => load(item)}
          >
            <FolderOpen className="size-4 shrink-0" />
            <span className="break-all">{item.name}</span>
          </button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={"Remove draft " + item.name}
            onClick={() => write(item.name, "remove")}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
    </details>
  )
}
