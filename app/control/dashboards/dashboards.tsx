"use client"

import { useState } from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

import { deleteDashboard, saveDashboard } from "./actions"
import { DeviceGrid } from "./device-grid"
import {
  defaultLayout,
  layoutSchema,
  tilesSchema,
  type Board,
  type Draft,
} from "./schema"
import { RoomPicker, Shortcuts } from "./shortcuts"

type Props = {
  initial: Board[]
  homeys: { id: string; homeyId: string; name: string | null }[]
}
export function Dashboards({ initial, homeys }: Props) {
  const [boards, setBoards] = useState(initial)
  const [selected, setSelected] = useState(initial[0]?.id)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [search, setSearch] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const board = draft ?? boards.find((item) => item.id === selected)
  const homeyId = board?.homeyId
  const homey = homeys.find((item) => item.homeyId === homeyId)
  const layout = board?.layout ?? defaultLayout
  const devices = useQuery({
    queryKey: ["dashboard-devices", homeyId],
    enabled: !!homey,
    gcTime: 0,
    retry: false,
    refetchInterval:
      layout.refresh === "manual" ? false : Number(layout.refresh) * 1000,
    refetchOnWindowFocus: layout.refresh !== "manual",
    refetchOnReconnect: layout.refresh !== "manual",
    queryFn: async ({ signal }) => {
      const response = await fetch(
        "/api/homey/" +
          encodeURIComponent(homeyId ?? "") +
          "/devices?view=dashboard",
        { signal, cache: "no-store" }
      )
      if (!response.ok) throw new Error("Devices unavailable")
      return tilesSchema.parse(await response.json())
    },
  })
  const matches = devices.data?.filter((item) =>
    item.name.toLowerCase().includes(search.trim().toLowerCase())
  )
  const tiles = new Map(devices.data?.map((item) => [item.id, item]))
  function edit(value: Draft | null) {
    setDraft(value)
    setSearch("")
    setError("")
  }
  async function save() {
    if (!draft || busy) return
    setBusy(true)
    try {
      const result = await saveDashboard(draft)
      if ("error" in result) {
        setError(result.error)
        return
      }
      setBoards((current) => [
        result.board,
        ...current.filter((item) => item.id !== result.board.id),
      ])
      setSelected(result.board.id)
      edit(null)
    } catch {
      setError("Save not confirmed. Check your connection before retrying.")
    } finally {
      setBusy(false)
    }
  }
  async function remove() {
    if (
      !board?.id ||
      busy ||
      !window.confirm(
        "Delete " + board.name + "? Your devices will not change."
      )
    )
      return
    setBusy(true)
    try {
      if (!(await deleteDashboard(board.id))) {
        setError("Could not delete the dashboard.")
        return
      }
      const remaining = boards.filter((item) => item.id !== board.id)
      setBoards(remaining)
      setSelected(remaining[0]?.id)
      edit(null)
    } catch {
      setError("Delete not confirmed. Reload to check.")
    } finally {
      setBusy(false)
    }
  }
  const loading = !!homey && devices.isPending
  const grid = board && (
    <>
      {!draft && <Shortcuts key={board.id} board={board} homey={homey?.id} />}
      <DeviceGrid
        canWrite={!!homey && !devices.isError}
        key={board.id ?? "new"}
        board={board}
        tiles={tiles}
        loading={loading}
        onChange={draft ? setDraft : undefined}
      />
    </>
  )
  const status = (
    <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
      {devices.dataUpdatedAt > 0 && (
        <span>
          Updated {new Date(devices.dataUpdatedAt).toLocaleTimeString()}
        </span>
      )}
      {homey && (
        <span>
          {layout.refresh === "manual"
            ? "Manual refresh"
            : "Refresh every " + layout.refresh + "s"}
        </span>
      )}
      {devices.isError && (
        <span role="alert" className="text-destructive">
          Refresh failed. Readings may be outdated.
        </span>
      )}
      {homey ? (
        <Button
          variant="outline"
          disabled={devices.isFetching}
          onClick={() => devices.refetch()}
        >
          {devices.isFetching ? "Refreshing…" : "Refresh"}
        </Button>
      ) : (
        <Link className="underline" href="/control/homeys">
          Reconnect this Homey
        </Link>
      )}
    </div>
  )
  return (
    <>
      {!draft && (
        <div className="mb-6 flex flex-wrap items-center gap-3">
          {boards.length > 0 && (
            <select
              aria-label="Dashboard"
              className="max-w-full rounded-lg border bg-background p-2"
              value={selected}
              disabled={busy}
              onChange={(event) => {
                setSelected(event.target.value)
                setError("")
              }}
            >
              {boards.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          )}
          {homeys.length > 0 ? (
            <Button
              disabled={busy}
              onClick={() =>
                edit({ name: "", homeyId: homeys[0].homeyId, deviceIds: [] })
              }
            >
              New dashboard
            </Button>
          ) : (
            <Link className="underline" href="/control/homeys">
              Connect a Homey
            </Link>
          )}
          {board && (
            <>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => edit(board)}
              >
                Edit dashboard
              </Button>
              <Button
                variant="outline"
                disabled={busy || !homey}
                onClick={() =>
                  edit({
                    ...board,
                    id: undefined,
                    name: ("Copy of " + board.name).slice(0, 80),
                  })
                }
              >
                Duplicate
              </Button>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" disabled={busy}>
                    Wall mode
                  </Button>
                </DialogTrigger>
                <DialogContent className="block h-dvh max-w-none overflow-y-auto p-5 sm:rounded-none md:p-10">
                  <DialogTitle className="break-words pr-8 text-3xl">
                    {board.name}
                  </DialogTitle>
                  <DialogDescription className="my-2">
                    {homey?.name || homeyId} · {board.deviceIds.length} devices
                  </DialogDescription>
                  <div className="mb-6">{status}</div>
                  {grid}
                </DialogContent>
              </Dialog>
              <Button variant="ghost" disabled={busy} onClick={remove}>
                Delete
              </Button>
            </>
          )}
        </div>
      )}
      {!board && (
        <p className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">
          No dashboards yet. Start with a room or a group of favorite devices.
        </p>
      )}
      <fieldset disabled={busy} className="min-w-0 space-y-5">
        {draft && (
          <div className="space-y-4 rounded-2xl border bg-card p-5">
            <label className="block font-medium">
              Dashboard name
              <Input
                className="mt-2"
                maxLength={80}
                placeholder="Living room"
                value={draft.name}
                onChange={(event) =>
                  setDraft({ ...draft, name: event.target.value })
                }
              />
            </label>
            <label className="block font-medium">
              Refresh interval
              <select
                value={layout.refresh}
                className="mt-2 block w-full rounded-md border bg-background p-2"
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    layout: {
                      ...layout,
                      refresh: layoutSchema.shape.refresh.parse(
                        event.target.value
                      ),
                    },
                  })
                }
              >
                <option value="30">30 seconds</option>
                <option value="60">1 minute</option>
                <option value="300">5 minutes</option>
                <option value="manual">Manual only</option>
              </select>
            </label>
            {!draft.id && (
              <label className="block font-medium">
                Homey
                <select
                  className="mt-2 block w-full rounded-md border bg-background p-2"
                  value={draft.homeyId}
                  onChange={(event) => {
                    if (
                      !draft.deviceIds.length ||
                      window.confirm("Switch Homey and clear your selection?")
                    )
                      edit({
                        ...draft,
                        homeyId: event.target.value,
                        layout: { ...layout, tiles: [], flowIds: [] },
                        deviceIds: [],
                      })
                  }}
                >
                  {homeys.map((item) => (
                    <option key={item.homeyId} value={item.homeyId}>
                      {item.name || item.homeyId}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <Shortcuts board={draft} homey={homey?.id} change={setDraft} />
            {homey && (
              <>
                {!draft.id && devices.data && (
                  <RoomPicker
                    draft={draft}
                    devices={devices.data}
                    change={(value) => edit(value)}
                  />
                )}
                <Input
                  type="search"
                  aria-label="Search devices"
                  placeholder="Search devices"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <div className="grid max-h-60 gap-2 overflow-auto sm:grid-cols-2">
                  {matches?.map((item) => {
                    const checked = draft.deviceIds.includes(item.id)
                    return (
                      <label
                        key={item.id}
                        className="flex items-center gap-3 rounded-lg bg-muted/50 p-3"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={!checked && draft.deviceIds.length >= 64}
                          onChange={() =>
                            setDraft({
                              ...draft,
                              deviceIds: checked
                                ? draft.deviceIds.filter((id) => id !== item.id)
                                : [...draft.deviceIds, item.id],
                            })
                          }
                        />
                        <span className="break-all">{item.name}</span>
                      </label>
                    )
                  })}
                </div>
                {matches?.length === 0 && <p>No matching devices.</p>}
              </>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                disabled={!draft.name.trim() || !draft.deviceIds.length}
                onClick={save}
              >
                {busy ? "Saving…" : "Save dashboard"}
              </Button>
              <Button variant="outline" onClick={() => edit(null)}>
                Cancel
              </Button>
              <span className="text-sm">
                {draft.deviceIds.length} / 64 selected
              </span>
            </div>
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        {board && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="break-all text-xl font-bold">
                {homey?.name || homeyId}
              </h2>
              {status}
            </div>
            {draft && draft.deviceIds.length > 0 && (
              <p className="text-sm text-muted-foreground">
                Drag a tile by its handle or use the arrows. A featured reading
                replaces the full list.
              </p>
            )}
            {grid}
          </>
        )}
      </fieldset>
    </>
  )
}
