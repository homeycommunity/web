import { useEffect, useState } from "react"
import { Check, Clock3, Columns3, LayoutGrid } from "lucide-react"

import { cn } from "@/lib/utils"

import { defaultLayout, palettes, scenes, type Draft } from "./schema"

export function BoardClock() {
  const [now, setNow] = useState<Date>()
  useEffect(() => {
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), 10000)
    return () => clearInterval(id)
  }, [])
  return now ? (
    <time
      dateTime={now.toISOString()}
      className="text-xl font-bold tabular-nums"
    >
      {now.toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
      })}
    </time>
  ) : null
}

export function Appearance({
  board,
  change,
}: {
  board: Draft
  change: (draft: Draft) => void
}) {
  const layout = board.layout ?? defaultLayout
  function update(settings: Partial<typeof layout>) {
    change({ ...board, layout: { ...layout, ...settings } })
  }
  return (
    <div className="flex flex-wrap items-center gap-x-7 gap-y-4 text-sm font-semibold">
      <div
        role="group"
        aria-label="Dashboard palette"
        className="flex flex-wrap items-center gap-2"
      >
        <span className="mr-1">{layout.palette ?? "Aurora"}</span>
        {palettes.options.map((palette) => (
          <button
            type="button"
            className="palette-sample"
            key={palette}
            data-palette={palette}
            aria-label={palette + " palette"}
            title={palette}
            aria-pressed={(layout.palette ?? "Aurora") === palette}
            onClick={() => update({ palette })}
          >
            {(layout.palette ?? "Aurora") === palette && (
              <Check className="size-4" />
            )}
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2">
        Background
        <select
          className="rounded-lg border bg-background px-2 py-1.5"
          value={layout.scene ?? "Gradient"}
          onChange={(event) =>
            update({ scene: scenes.parse(event.target.value) })
          }
        >
          {scenes.options.map((scene) => (
            <option key={scene}>{scene}</option>
          ))}
        </select>
      </label>
      <div
        role="group"
        aria-label="Maximum columns"
        className="flex items-center gap-1"
      >
        <Columns3 className="mr-1 size-4" aria-hidden />
        {([2, 3, 4] as const).map((columns) => (
          <button
            type="button"
            key={columns}
            aria-pressed={columns === (layout.columns ?? 3)}
            aria-label={columns + " columns"}
            className={cn(
              "size-8 rounded-lg border",
              columns === (layout.columns ?? 3)
                ? "border-primary bg-secondary text-secondary-foreground"
                : "hover:bg-muted"
            )}
            onClick={() => update({ columns })}
          >
            {columns}
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={!!layout.compact}
          onChange={(e) => update({ compact: e.target.checked })}
        />
        <LayoutGrid aria-hidden className="size-4" /> Compact
      </label>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={!!layout.clock}
          onChange={(e) => update({ clock: e.target.checked })}
        />
        <Clock3 aria-hidden className="size-4" /> Clock
      </label>
    </div>
  )
}
