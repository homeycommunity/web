"use client"

import { useSyncExternalStore } from "react"
import Link from "next/link"
import {
  Blocks,
  Bookmark,
  CloudSun,
  LayoutGrid,
  Lightbulb,
  Monitor,
  Music2,
  Radio,
  Shield,
  Thermometer,
  Wrench,
  Zap,
} from "lucide-react"
import { toast } from "sonner"
import { z } from "zod"

import type { StoreApp } from "@/lib/catalog"
import { cn } from "@/lib/utils"

const storageKey = "homey-community:saved-apps"
function subscribe(notify: () => void) {
  window.addEventListener("storage", notify)
  window.addEventListener("saved-apps", notify)
  return () => {
    window.removeEventListener("storage", notify)
    window.removeEventListener("saved-apps", notify)
  }
}
function snapshot() {
  try {
    return localStorage.getItem(storageKey)
  } catch {
    return null
  }
}
function parseSaved(value: string | null): string[] {
  try {
    return z.array(z.string()).parse(JSON.parse(value ?? "[]"))
  } catch {
    return []
  }
}
export function useSaved() {
  return parseSaved(useSyncExternalStore(subscribe, snapshot, () => null))
}
export function SaveApp({
  identifier,
  name,
}: {
  identifier: string
  name: string
}) {
  const saved = useSaved().includes(identifier)
  function toggle() {
    try {
      const next = new Set(parseSaved(snapshot()))
      if (next.has(identifier)) next.delete(identifier)
      else next.add(identifier)
      localStorage.setItem(storageKey, JSON.stringify([...next]))
      window.dispatchEvent(new Event("saved-apps"))
      toast.success(
        next.has(identifier)
          ? "Saved on this browser"
          : "Removed from saved apps"
      )
    } catch {
      toast.error("Allow browser storage to save apps.")
    }
  }
  return (
    <button
      type="button"
      className={cn(
        "relative grid size-10 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-primary",
        saved && "text-primary"
      )}
      onClick={toggle}
      aria-pressed={saved}
      aria-label={"Save " + name}
      title="Save on this browser"
    >
      <Bookmark className="size-5" fill={saved ? "currentColor" : "none"} />
    </button>
  )
}

const artwork = [
  {
    match: /energy|solar|power/,
    icon: Zap,
    color: "from-amber-400 to-orange-600",
  },
  {
    match: /music|audio|sound/,
    icon: Music2,
    color: "from-rose-400 to-fuchsia-600",
  },
  { match: /light/, icon: Lightbulb, color: "from-yellow-300 to-orange-500" },
  {
    match: /security|lock/,
    icon: Shield,
    color: "from-teal-400 to-emerald-700",
  },
  { match: /weather/, icon: CloudSun, color: "from-sky-300 to-blue-600" },
  {
    match: /climate|heat/,
    icon: Thermometer,
    color: "from-pink-400 to-rose-600",
  },
  { match: /video|tv/, icon: Monitor, color: "from-blue-400 to-indigo-600" },
  { match: /tool/, icon: Wrench, color: "from-slate-400 to-slate-700" },
  {
    match: /internet|network/,
    icon: Radio,
    color: "from-cyan-400 to-blue-600",
  },
  { match: /.*/, icon: Blocks, color: "from-violet-400 to-indigo-600" },
]
function categoryArt(category: string) {
  return artwork.find((a) => a.match.test(category))!
}
export function CategoryIcon({ category }: { category: string }) {
  const Icon = category ? categoryArt(category).icon : LayoutGrid
  return <Icon aria-hidden />
}
export function AppIcon({ category }: { category: string }) {
  const { icon: Icon, color } = categoryArt(category)
  return (
    <span
      className={cn(
        "grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-[inset_0_2px_3px_#fff6,inset_0_-3px_4px_#1113]",
        color
      )}
    >
      <Icon aria-hidden className="size-7" />
    </span>
  )
}
export function AppCard({
  app,
  compact = false,
}: {
  app: StoreApp
  compact?: boolean
}) {
  return (
    <article className="relative flex min-w-0 flex-col gap-4 rounded-2xl border bg-card p-5 transition-colors hover:border-primary/60">
      <div className="flex items-start gap-3">
        <AppIcon category={app.categories[0]} />
        <div className="min-w-0 flex-1 self-center">
          <h3 className="text-lg font-extrabold leading-tight">
            <Link
              href={"/store/" + encodeURIComponent(app.identifier)}
              className="after:absolute after:inset-0 after:rounded-2xl"
            >
              {app.name}
            </Link>
          </h3>
          <p className="mt-1 truncate text-sm text-muted-foreground">
            {app.author.name || "Community developer"}
          </p>
        </div>
        <SaveApp identifier={app.identifier} name={app.name} />
      </div>
      {!compact && (
        <p className="line-clamp-2 break-words text-sm leading-6 text-muted-foreground">
          {app.description}
        </p>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-2 text-xs font-semibold text-muted-foreground">
        <span className="max-w-full truncate rounded-lg bg-muted px-2 py-1 capitalize">
          {app.categories[0]}
        </span>
        {app.experimental && <span className="text-primary">Experimental</span>}
        <span className="ml-auto break-all">v{app.version}</span>
      </div>
      {!compact && (
        <dl className="grid grid-cols-2 gap-2 border-t pt-4 text-sm text-muted-foreground">
          {Object.entries({
            Devices: app.drivers,
            Triggers: app.triggers,
            Conditions: app.conditions,
            Actions: app.actions,
          }).map(([label, n]) => (
            <div key={label} className="flex gap-2">
              <dt>{n === 1 ? label.slice(0, -1) : label}</dt>
              <dd className="order-first font-bold text-foreground">{n}</dd>
            </div>
          ))}
        </dl>
      )}
    </article>
  )
}
