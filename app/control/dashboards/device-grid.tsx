import { useState } from "react"
import { ArrowDown, ArrowUp, GripVertical, Star, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

import { BoardClock } from "./appearance"
import { DeviceTools } from "./device-tools"
import {
  chartLimit,
  defaultLayout,
  type DeviceTile,
  type Draft,
  type TileSettings,
} from "./schema"
import { tileIcon, TileStyle } from "./tile-style"

function Readings({
  tile,
  highlight,
  loading,
}: {
  tile?: DeviceTile
  highlight: string
  loading: boolean
}) {
  if (!tile) return <p>{loading ? "Loading…" : "Device unavailable"}</p>
  if (tile.available === false)
    return <p className="font-medium text-destructive">Offline</p>
  const featured =
    tile.readings.find((reading) => reading.key === highlight) ??
    (!highlight && tile.readings.length === 1 ? tile.readings[0] : undefined)
  if (highlight && !featured) return <p>Featured reading unavailable</p>
  if (!tile.readings.length)
    return <p>{tile.available ? "Available" : "No readings"}</p>
  return (
    <dl className="space-y-2">
      {(featured ? [featured] : tile.readings).map((reading) => (
        <div
          key={reading.key ?? reading.label}
          className={cn(
            "pt-1",
            !featured && "flex flex-wrap justify-between gap-2"
          )}
        >
          <dt className="break-words text-sm text-muted-foreground">
            {reading.label}
          </dt>
          <dd
            className={cn(
              "break-words font-medium tabular-nums",
              featured && "mt-1 text-3xl font-extrabold tracking-tighter"
            )}
          >
            {reading.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
type Props = {
  board: Draft
  tiles: Map<string, DeviceTile>
  loading: boolean
  sampleChart?: (
    id: string,
    range: NonNullable<TileSettings["chart"]>
  ) => React.ReactNode
  canWrite: boolean
  onChange?: (board: Draft) => void
}
export function DeviceGrid({
  board,
  tiles,
  loading,
  canWrite,
  sampleChart,
  onChange,
}: Props) {
  const [dragged, setDragged] = useState<string | null>(null)
  const layout = board.layout ?? defaultLayout
  const [filter, setFilter] = useState("all")
  const configured = layout.tiles.filter((tile) =>
    board.deviceIds.includes(tile.deviceId)
  )
  const groups = Array.from(
    new Set(configured.map((tile) => tile.group?.trim() ?? "").filter(Boolean))
  )
  const favorites = configured.filter((tile) => tile.favorite)
  const canPin = configured.filter((tile) => tile.chart).length < chartLimit
  const filters = [
    { key: "all", label: "All devices", count: board.deviceIds.length },
    ...(favorites.length
      ? [{ key: "favorites", label: "Favorites", count: favorites.length }]
      : []),
    ...groups.map((group) => ({
      key: "group:" + group,
      label: group,
      count: configured.filter((t) => t.group?.trim() === group).length,
    })),
  ]
  const active =
    !onChange && filters.some((f) => f.key === filter) ? filter : "all"
  function customize(value: TileSettings) {
    onChange?.({
      ...board,
      layout: {
        ...layout,
        tiles: [
          ...layout.tiles.filter(
            (item) =>
              item.deviceId !== value.deviceId &&
              board.deviceIds.includes(item.deviceId)
          ),
          value,
        ],
      },
    })
  }
  function move(from: number, to: number) {
    if (from < 0 || from === to) return
    const deviceIds = [...board.deviceIds]
    deviceIds.splice(to, 0, ...deviceIds.splice(from, 1))
    onChange?.({ ...board, deviceIds })
  }
  return (
    <div
      className="board-canvas"
      data-palette={layout.palette ?? "Aurora"}
      data-compact={!!layout.compact}
      data-scene={layout.scene}
    >
      <div className="board-title mb-5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-extrabold">
          {board.name || "Dashboard preview"}
        </h2>
        {layout.clock && <BoardClock />}
      </div>
      {!onChange && filters.length > 1 && (
        <div
          role="group"
          aria-label="Filter tiles"
          className="mb-5 flex flex-wrap gap-2"
        >
          {filters.map((f) => (
            <Button
              key={f.key}
              variant={active === f.key ? "default" : "outline"}
              size="sm"
              className="max-w-full"
              aria-pressed={active === f.key}
              onClick={() => setFilter(f.key)}
            >
              {f.key === "favorites" && <Star />}
              <span className="truncate">{f.label}</span>
              <span className="opacity-80">{f.count}</span>
            </Button>
          ))}
        </div>
      )}
      <div className="board-grid" data-columns={layout.columns ?? 3}>
        {board.deviceIds.map((id, index) => {
          const tile = tiles.get(id)
          const settings: TileSettings = layout.tiles.find(
            (item) => item.deviceId === id
          ) ?? {
            deviceId: id,
            title: "",
            wide: false,
            highlight: "",
          }
          if (
            active !== "all" &&
            !(active === "favorites"
              ? settings.favorite
              : active === "group:" + settings.group?.trim())
          )
            return null
          const original = tile?.name ?? id
          const name = settings.title.trim() || original
          const Icon = tileIcon(tile, settings.icon)
          return (
            <article
              data-accent={settings.color ?? "Auto"}
              key={id}
              onDragOver={(event) => {
                if (dragged) event.preventDefault()
              }}
              onDrop={(event) => {
                if (!dragged) return
                event.preventDefault()
                move(board.deviceIds.indexOf(dragged), index)
                setDragged(null)
              }}
              className={cn(
                "device-tile",
                settings.wide && "wide-tile",
                dragged === id && "opacity-50"
              )}
            >
              <div className="flex items-center gap-3">
                <span className="tile-symbol">
                  <Icon aria-hidden className="size-5" />
                </span>
                <h3 className="min-w-0 flex-1 text-base font-extrabold">
                  {settings.group?.trim() && (
                    <span className="mb-0.5 block text-xs font-medium tracking-normal text-muted-foreground">
                      {settings.group}
                    </span>
                  )}
                  {name}
                </h3>
                {settings.favorite && !onChange && (
                  <Star
                    aria-label="Favorite"
                    className="size-4 shrink-0 fill-current text-amber-500"
                  />
                )}
                {onChange && (
                  <TileStyle
                    groups={groups}
                    canPin={canPin}
                    settings={settings}
                    tile={tile}
                    change={customize}
                  />
                )}
              </div>
              {settings.note && (
                <p className="break-words text-sm text-muted-foreground">
                  {settings.note}
                </p>
              )}
              <Readings
                tile={tile}
                highlight={settings.highlight}
                loading={loading}
              />
              {settings.chart && sampleChart?.(id, settings.chart)}
              {onChange && settings.chart && !sampleChart && (
                <p className="tile-ink text-xs">
                  Pinned Insights ·{" "}
                  {settings.chart === "last24Hours" ? "24h" : "7 days"}
                </p>
              )}
              {!onChange && board.id && tile && (
                <DeviceTools
                  chart={settings.chart}
                  highlight={settings.highlight}
                  boardId={board.id}
                  homeyId={board.homeyId}
                  tile={tile}
                  canWrite={canWrite && !settings.hideControls}
                />
              )}
              {onChange && (
                <div className="mt-auto flex flex-wrap items-center gap-1 border-t pt-2 [&_button]:size-8">
                  <span
                    draggable
                    title="Drag to reorder"
                    className="cursor-grab p-1"
                    onDragStart={(event) => {
                      event.dataTransfer.setData("text/plain", id)
                      setDragged(id)
                    }}
                    onDragEnd={() => setDragged(null)}
                  >
                    <GripVertical />
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={"Move " + name + " up"}
                    disabled={!index}
                    onClick={() => move(index, index - 1)}
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={"Move " + name + " down"}
                    disabled={index === board.deviceIds.length - 1}
                    onClick={() => move(index, index + 1)}
                  >
                    <ArrowDown />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={"Favorite " + name}
                    aria-pressed={!!settings.favorite}
                    onClick={() =>
                      customize({ ...settings, favorite: !settings.favorite })
                    }
                  >
                    <Star
                      className={
                        settings.favorite ? "fill-current text-amber-500" : ""
                      }
                    />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={"Remove " + name}
                    onClick={() =>
                      onChange({
                        ...board,
                        deviceIds: board.deviceIds.filter(
                          (deviceId) => deviceId !== id
                        ),
                      })
                    }
                  >
                    <X />
                  </Button>
                </div>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}
