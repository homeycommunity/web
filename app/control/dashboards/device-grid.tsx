import { useState } from "react"
import { ArrowDown, ArrowUp, GripVertical, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import { DeviceTools } from "./device-tools"
import {
  defaultLayout,
  type DeviceTile,
  type Draft,
  type TileSettings,
} from "./schema"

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
  const featured = tile.readings.find((reading) => reading.key === highlight)
  if (highlight && !featured) return <p>Featured reading unavailable</p>
  if (!tile.readings.length)
    return <p>{tile.available ? "Available" : "No readings"}</p>
  return (
    <dl className="space-y-2">
      {(featured ? [featured] : tile.readings).map((reading) => (
        <div
          key={reading.key ?? reading.label}
          className={cn(
            "border-t pt-2",
            !featured && "flex flex-wrap justify-between gap-2"
          )}
        >
          <dt className="break-words text-sm text-muted-foreground">
            {reading.label}
          </dt>
          <dd
            className={cn(
              "break-words font-medium tabular-nums",
              featured && "mt-2 text-4xl font-bold tracking-tight text-primary"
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
  canWrite: boolean
  onChange?: (board: Draft) => void
}
export function DeviceGrid({
  board,
  tiles,
  loading,
  canWrite,
  onChange,
}: Props) {
  const [dragged, setDragged] = useState<string | null>(null)
  const layout = board.layout ?? defaultLayout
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
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {board.deviceIds.map((id, index) => {
        const tile = tiles.get(id)
        const settings = layout.tiles.find((item) => item.deviceId === id) ?? {
          deviceId: id,
          title: "",
          wide: false,
          highlight: "",
        }
        const original = tile?.name ?? id
        const name = settings.title.trim() || original
        return (
          <article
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
              "min-w-0 space-y-4 rounded-2xl border bg-card p-5 shadow-sm",
              settings.wide && "sm:col-span-2",
              settings.highlight && "border-primary/30",
              dragged === id && "opacity-50"
            )}
          >
            <h3 className="break-words text-lg font-bold">{name}</h3>
            <Readings
              tile={tile}
              highlight={settings.highlight}
              loading={loading}
            />
            {!onChange && board.id && tile && (
              <DeviceTools
                boardId={board.id}
                homeyId={board.homeyId}
                tile={tile}
                canWrite={canWrite}
              />
            )}
            {onChange && (
              <div className="space-y-3 border-t pt-4 text-sm">
                <label className="block">
                  Tile name
                  <Input
                    className="mt-1"
                    value={settings.title}
                    placeholder={original}
                    maxLength={60}
                    onChange={(event) =>
                      customize({ ...settings, title: event.target.value })
                    }
                  />
                </label>
                <label className="block">
                  Featured reading
                  <select
                    className="mt-1 w-full rounded-md border bg-background p-2"
                    value={settings.highlight}
                    onChange={(event) =>
                      customize({ ...settings, highlight: event.target.value })
                    }
                  >
                    <option value="">Show all readings</option>
                    {settings.highlight &&
                      !tile?.readings.some(
                        (item) => item.key === settings.highlight
                      ) && (
                        <option value={settings.highlight}>
                          Unavailable: {settings.highlight}
                        </option>
                      )}
                    {tile?.readings.map(
                      (item) =>
                        item.key && (
                          <option key={item.key} value={item.key}>
                            {item.label}
                          </option>
                        )
                    )}
                  </select>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={settings.wide}
                    onChange={(event) =>
                      customize({ ...settings, wide: event.target.checked })
                    }
                  />
                  Wide tile
                </label>
                <div className="flex items-center gap-2">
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
              </div>
            )}
          </article>
        )
      })}
    </div>
  )
}
