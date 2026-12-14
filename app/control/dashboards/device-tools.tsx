import { useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { Button } from "@/components/ui/button"

import { getHistory, setDevice } from "./homey-actions"
import type { ChartRange, Control, DeviceTile } from "./schema"
import { Trend } from "./trend"

function History({
  boardId,
  deviceId,
  pinned,
  highlight,
}: {
  boardId: string
  deviceId: string
  pinned?: ChartRange
  highlight?: string
}) {
  const [log, setLog] = useState(
    pinned && highlight ? "homey:device:" + deviceId + ":" + highlight : ""
  )
  const [range, setRange] = useState<ChartRange>(pinned ?? "last24Hours")
  const { data, isPending, refetch, isFetching } = useQuery({
    queryKey: ["history", boardId, deviceId, log, range],
    queryFn: () => getHistory(boardId, deviceId, log, range),
    retry: false,
    refetchInterval: pinned ? 300000 : false,
    staleTime: 60000,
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
  const chart = (
    <Trend points={points} title={active.title} units={active.units} />
  )
  if (pinned)
    return (
      <div className="space-y-2 text-sm">
        <div className="flex flex-wrap justify-between gap-1 text-xs text-muted-foreground">
          <span className="break-all">{active.title}</span>
          <span>{range === "last24Hours" ? "24h" : "7 days"}</span>
        </div>
        {chart}
      </div>
    )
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
      {chart}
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
  chart,
  highlight,
  homeyId,
  tile,
  canWrite,
}: {
  boardId: string
  chart?: ChartRange
  highlight: string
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
      {chart && !history && (
        <History
          boardId={boardId}
          deviceId={tile.id}
          pinned={chart}
          highlight={highlight}
        />
      )}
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
        {history
          ? chart
            ? "Back to pinned chart"
            : "Hide history"
          : chart
            ? "Explore chart"
            : "Show history"}
      </Button>
      {history && <History boardId={boardId} deviceId={tile.id} />}
    </div>
  )
}
