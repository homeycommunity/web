"use client"

import { useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import {
  Copy,
  LayoutDashboard,
  Monitor,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react"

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
import { Appearance } from "./appearance"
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
  const params = useSearchParams()
  const [selected, setSelected] = useState<string | undefined>(
    initial.find((b) => b.id === params.get("board"))?.id ?? initial[0]?.id
  )
  function choose(id: string | undefined) {
    setSelected(id)
    const url = new URL(location.href)
    if (id) url.searchParams.set("board", id)
    else url.searchParams.delete("board")
    window.history.replaceState(null, "", url)
  }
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
      choose(result.board.id)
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
      choose(remaining[0]?.id)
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
        key={draft ? "editor" : board.id}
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
          <RefreshCw />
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
        <div className="mb-6 flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-3 [&_button]:px-3">
          {boards.length > 0 && (
            <select
              aria-label="Dashboard"
              className="mr-auto max-w-full rounded-lg border bg-background p-2 font-bold"
              value={selected}
              disabled={busy}
              onChange={(event) => {
                choose(event.target.value)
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
              <Plus />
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
                <Pencil />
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
                <Copy />
                Duplicate
              </Button>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" disabled={busy}>
                    <Monitor />
                    Wall mode
                  </Button>
                </DialogTrigger>
                <DialogContent className="block h-dvh max-w-none overflow-y-auto p-5 sm:rounded-none md:p-10">
                  <DialogTitle className="sr-only">{board.name}</DialogTitle>
                  <DialogDescription className="my-2">
                    {homey?.name || homeyId} · {board.deviceIds.length} devices
                  </DialogDescription>
                  <div className="mb-6">{status}</div>
                  {grid}
                </DialogContent>
              </Dialog>
              <Button variant="ghost" disabled={busy} onClick={remove}>
                <Trash2 />
                Delete
              </Button>
            </>
          )}
        </div>
      )}
      {!board && (
        <div className="sheet space-y-4 text-center">
          <LayoutDashboard className="mx-auto size-12 rounded-2xl bg-secondary p-3 text-primary" />
          <h2 className="text-xl font-bold">Your first dashboard</h2>
          <p className="text-muted-foreground">
            {homeys.length
              ? "Create a dashboard from a room or pick individual devices."
              : "Connect your Homey to build a live dashboard."}
          </p>
          <Button variant="outline" asChild>
            <Link href="/dashboards">Try sample devices</Link>
          </Button>
        </div>
      )}
      <fieldset disabled={busy} className="min-w-0 space-y-5">
        {draft && (
          <div className="space-y-4 rounded-2xl border bg-card p-5">
            <div className="grid gap-3 sm:grid-cols-2">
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
            </div>
            <Appearance board={draft} change={setDraft} />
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
            <details open={!draft.id} className="rounded-xl border p-4">
              <summary className="cursor-pointer font-bold">
                Devices and Flow shortcuts · {draft.deviceIds.length} selected
              </summary>
              <div className="mt-4 space-y-4">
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
                            className="flex items-center gap-3 rounded-lg border bg-muted/50 p-3 has-[:checked]:border-primary has-[:checked]:bg-secondary"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={
                                !checked && draft.deviceIds.length >= 64
                              }
                              onChange={() =>
                                setDraft({
                                  ...draft,
                                  deviceIds: checked
                                    ? draft.deviceIds.filter(
                                        (id) => id !== item.id
                                      )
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
              </div>
            </details>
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
                Drag a handle or use the arrows to reorder. Open a tile’s
                sliders to customize its size, icon and readings.
              </p>
            )}
            {grid}
          </>
        )}
      </fieldset>
    </>
  )
}
