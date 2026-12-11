import { useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { z } from "zod"

import { Button } from "@/components/ui/button"

import { getZones, runShortcut } from "./homey-actions"
import { defaultLayout, type DeviceTile, type Draft } from "./schema"

export function RoomPicker({
  draft,
  devices,
  change,
}: {
  draft: Draft
  devices: DeviceTile[]
  change: (draft: Draft) => void
}) {
  const { data, isPending, refetch } = useQuery({
    queryKey: ["zones", draft.homeyId],
    queryFn: () => getZones(draft.homeyId),
    retry: false,
    gcTime: 0,
  })
  if (isPending) return <p>Loading rooms…</p>
  if (!data)
    return (
      <Button variant="outline" onClick={() => refetch()}>
        Retry loading rooms
      </Button>
    )
  const rooms = data
    .map((zone) => ({
      ...zone,
      ids: devices
        .filter((device) => device.zone === zone.id)
        .map((device) => device.id),
    }))
    .filter((room) => room.ids.length)
  if (!rooms.length) return null
  return (
    <section className="space-y-2">
      <h3 className="font-medium">Build from a room</h3>
      <p className="text-sm text-muted-foreground">
        Start with the devices in a Homey zone, then adjust the selection before
        saving.
      </p>
      <div className="flex flex-wrap gap-2">
        {rooms.map((room) => (
          <Button
            variant="outline"
            key={room.id}
            onClick={() => {
              if (
                draft.deviceIds.length &&
                !window.confirm(
                  "Replace your current device selection with " +
                    room.name +
                    "?"
                )
              )
                return
              change({
                ...draft,
                name: room.name.slice(0, 80),
                deviceIds: room.ids.slice(0, 64),
                layout: { ...(draft.layout ?? defaultLayout), tiles: [] },
              })
            }}
          >
            {room.name} ({room.ids.length > 64 ? "first 64 of " : ""}
            {room.ids.length})
          </Button>
        ))}
      </div>
    </section>
  )
}
const choices = z.array(z.object({ id: z.string(), name: z.string() }))
export function Shortcuts({
  board,
  homey,
  change,
}: {
  board: Draft
  homey?: string
  change?: (draft: Draft) => void
}) {
  const layout = board.layout ?? defaultLayout
  const ids = layout.flowIds ?? []
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)
  const client = useQueryClient()
  const flows = useQuery({
    queryKey: ["flows", homey],
    enabled: !!homey && (!!change || !!ids.length),
    retry: false,
    gcTime: 0,
    queryFn: async ({ signal }) => {
      const response = await fetch(
        "/api/flows?homey=" + encodeURIComponent(homey ?? ""),
        { signal, cache: "no-store" }
      )
      if (!response.ok) throw new Error("Cannot load Flows")
      return choices.parse(await response.json())
    },
  })
  if (!change && !ids.length) return null
  async function run(id: string, name: string) {
    if (busy || !board.id || !window.confirm("Run " + name + " on your Homey?"))
      return
    setBusy(true)
    setMessage("")
    try {
      const error = await runShortcut(board.id, id)
      setMessage(error ?? "Homey accepted the Flow.")
      await client.invalidateQueries({
        queryKey: ["dashboard-devices", board.homeyId],
      })
    } catch {
      setMessage("Run not confirmed. Check Homey before retrying.")
    } finally {
      setBusy(false)
    }
  }
  const options = change
    ? [...new Set([...ids, ...(flows.data ?? []).map((flow) => flow.id)])]
    : ids
  return (
    <section className="mb-4 space-y-2 rounded-xl border bg-muted/30 p-4">
      <h3 className="font-medium">Flow shortcuts</h3>
      {homey && flows.isPending && <p>Loading Flows…</p>}
      {flows.isError && (
        <Button variant="outline" onClick={() => flows.refetch()}>
          Retry loading Flows
        </Button>
      )}
      {!options.length && flows.data && (
        <p className="text-sm">No manually triggerable Flows.</p>
      )}
      <div className="flex max-h-52 flex-wrap gap-3 overflow-auto">
        {options.map((id) => {
          const flow = flows.data?.find((item) => item.id === id)
          const selected = ids.includes(id)
          return change ? (
            <label
              key={id}
              className="flex items-center gap-2 break-all text-sm"
            >
              <input
                type="checkbox"
                checked={selected}
                disabled={!selected && ids.length >= 12}
                onChange={() =>
                  change({
                    ...board,
                    layout: {
                      ...layout,
                      flowIds: selected
                        ? ids.filter((item) => item !== id)
                        : [...ids, id],
                    },
                  })
                }
              />
              {flow?.name ?? "Unavailable: " + id}
            </label>
          ) : (
            <Button
              key={id}
              disabled={busy || !flow || flows.isError}
              onClick={() => flow && run(id, flow.name)}
            >
              {flow ? "Run " + flow.name : "Unavailable"}
            </Button>
          )
        })}
      </div>
      {message && <p role="status">{message}</p>}
    </section>
  )
}
