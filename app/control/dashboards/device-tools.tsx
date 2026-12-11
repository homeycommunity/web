import { useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { Button } from "@/components/ui/button"

import { getHistory, setDevice } from "./homey-actions"
import type { Control, DeviceTile } from "./schema"

function History({ boardId, deviceId }: { boardId: string; deviceId: string }) {
  const [log, setLog] = useState("")
  const [range, setRange] = useState<"last24Hours" | "last7Days">("last24Hours")
  const { data, isPending, refetch, isFetching } = useQuery({
    queryKey: ["history", boardId, deviceId, log, range],
    queryFn: () => getHistory(boardId, deviceId, log, range),
    retry: false,
    gcTime: 0,
  })
  if (isPending) return <p role="status">Loading Homey Insights…</p>
  if (!data)
    return (
      <Button variant="outline" onClick={() => refetch()}>
        Retry loading history
      </Button>
    )
  if (!data.active) return <p>No numeric Insights logs for this device.</p>
  const { active, points } = data
  const low = points.reduce(
    (min, point) => Math.min(min, point.value),
    Infinity
  )
  const high = points.reduce(
    (max, point) => Math.max(max, point.value),
    -Infinity
  )
  const start = points[0]?.time
  const end = points.at(-1)?.time ?? start
  const coordinates = points
    .map(({ time, value }) =>
      [
        (100 * (time - start)) / (end - start || 1),
        high === low ? 25 : 48 - (46 * (value - low)) / (high - low),
      ].join(",")
    )
    .join(" ")
  const format = (time: number) =>
    new Date(time).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  return (
    <div className="space-y-3 text-sm">
      <select
        aria-label="Insights log"
        className="w-full rounded-md border bg-background p-2"
        value={active.id}
        onChange={(event) => setLog(event.target.value)}
      >
        {data.options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.title}
          </option>
        ))}
      </select>
      <div className="flex flex-wrap gap-2">
        <select
          className="rounded-md border bg-background p-2"
          aria-label="History range"
          value={range}
          onChange={(event) =>
            setRange(
              event.target.value === "last7Days" ? "last7Days" : "last24Hours"
            )
          }
        >
          <option value="last24Hours">24 hours</option>
          <option value="last7Days">7 days</option>
        </select>
        <Button
          variant="outline"
          size="sm"
          disabled={isFetching}
          onClick={() => refetch()}
        >
          Reload
        </Button>
      </div>
      {points.length < 2 ? (
        <p>Not enough readings for this period.</p>
      ) : (
        <figure>
          <svg
            viewBox="0 0 100 50"
            preserveAspectRatio="none"
            role="img"
            aria-label={
              active.title + " from " + format(start) + " to " + format(end)
            }
            className="h-28 w-full rounded-lg bg-muted/50 text-primary"
          >
            <polyline
              fill="none"
              stroke="currentColor"
              vectorEffect="non-scaling-stroke"
              strokeWidth="2"
              points={coordinates}
            />
          </svg>
          <figcaption className="mt-2 space-y-1">
            <div className="flex justify-between gap-2 text-xs text-muted-foreground">
              <span>{format(start)}</span>
              <span>{format(end)}</span>
            </div>
            <p>
              Min {low} {active.units} · Max {high} {active.units}
            </p>
          </figcaption>
        </figure>
      )}
    </div>
  )
}

function Adjust({
  control,
  submit,
}: {
  control: Control
  submit: (value: number | boolean) => void
}) {
  const [next, setNext] = useState(control.value)
  if (control.key === "onoff")
    return (
      <Button
        className="w-full"
        variant="outline"
        onClick={() => submit(!control.value)}
      >
        Turn {control.value ? "off" : "on"}
      </Button>
    )
  if (typeof next !== "number") return null
  const label = control.key === "dim" ? "Brightness" : "Target temperature"
  const display =
    control.key === "dim"
      ? Math.round(next * 100) + "%"
      : next + " " + (control.units ?? "")
  return (
    <div className="space-y-2">
      <label className="block text-sm">
        {label}: <strong>{display}</strong>
        <input
          className="mt-2 w-full"
          type="range"
          min={control.min}
          max={control.max}
          step={control.step}
          value={next}
          onChange={(event) => setNext(event.target.valueAsNumber)}
        />
      </label>
      <Button
        size="sm"
        variant="outline"
        disabled={next === control.value}
        onClick={() => submit(next)}
      >
        Apply {display}
      </Button>
    </div>
  )
}

export function DeviceTools({
  boardId,
  homeyId,
  tile,
  canWrite,
}: {
  boardId: string
  homeyId: string
  tile: DeviceTile
  canWrite: boolean
}) {
  const [history, setHistory] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const client = useQueryClient()
  async function submit(control: Control, value: number | boolean) {
    const target =
      control.key === "onoff"
        ? value
          ? "on"
          : "off"
        : control.key === "dim"
          ? Math.round(Number(value) * 100) + "%"
          : value + " " + (control.units ?? "")
    if (busy || !window.confirm("Set " + tile.name + " to " + target + "?"))
      return
    setBusy(true)
    setMessage("")
    try {
      const error = await setDevice(boardId, tile.id, control.key, value)
      setMessage(error ?? "Homey accepted the change.")
      await client.invalidateQueries({
        queryKey: ["dashboard-devices", homeyId],
      })
    } catch {
      setMessage("Change not confirmed. Refresh before retrying.")
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="space-y-3">
      {canWrite && tile.controls.length > 0 && (
        <fieldset disabled={busy} className="min-w-0 space-y-3">
          {tile.controls.map((control) => (
            <Adjust
              key={control.key + ":" + control.value}
              control={control}
              submit={(value) => submit(control, value)}
            />
          ))}
        </fieldset>
      )}
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
      <Button
        variant="ghost"
        size="sm"
        aria-expanded={history}
        onClick={() => setHistory(!history)}
      >
        {history ? "Hide history" : "Show history"}
      </Button>
      {history && <History boardId={boardId} deviceId={tile.id} />}
    </div>
  )
}
