"use client"

import { useEffect, useState } from "react"
import { Eye, Pencil, RotateCcw, Save } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import { Appearance } from "../control/dashboards/appearance"
import { DeviceGrid } from "../control/dashboards/device-grid"
import {
  dashboardSchema,
  type ChartRange,
  type DeviceTile,
  type Draft,
  type TileSettings,
} from "../control/dashboards/schema"
import { Trend } from "../control/dashboards/trend"

const samples: [string, string, string, string, TileSettings["color"]][] = [
  ["climate", "Thermostat", "Temperature", "21.5 °C", "Lilac"],
  ["lights", "Floor lamp", "Brightness", "75%", "Gold"],
  ["audio", "Speaker", "Playing", "Chill mix", "Mint"],
  ["energy", "Solar panels", "Production", "462 W", "Blue"],
  ["door", "Front door", "Status", "Locked", "Rose"],
  ["water", "Water meter", "Today", "84 L", "Blue"],
  ["plug", "Smart plug", "Power", "18 W", "Mint"],
  ["motion", "Motion sensor", "Last activity", "8 min ago", "Gold"],
]
const devices = new Map<string, DeviceTile>(
  samples.map(([id, name, label, value]) => [
    id,
    {
      id,
      name,
      available: true,
      controls: [],
      readings: [{ key: id, label, value }],
    },
  ])
)
const series: Record<string, { units: string; values: number[] }> = {
  climate: {
    units: "°C",
    values: [
      19.8, 19.5, 19.2, 19.2, 19.4, 20.2, 20.4, 20.3, 20, 20.2, 20.5, 20.7,
      21.1, 21.6, 21.9, 22.2, 22, 22.1, 21.9, 21.7, 21.4, 21.3, 21.5, 21.5,
    ],
  },
  lights: {
    units: "%",
    values: [
      0, 0, 0, 20, 35, 50, 45, 20, 0, 0, 0, 0, 0, 0, 0, 15, 20, 60, 75, 60, 70,
      90, 80, 75,
    ],
  },
  energy: {
    units: "W",
    values: [
      0, 0, 0, 0, 0, 0, 0, 0, 20, 60, 117, 185, 305, 272, 210, 316, 348, 490,
      453, 520, 720, 855, 691, 462,
    ],
  },
  water: {
    units: "L",
    values: [
      0, 0, 0, 0, 0, 2, 2, 8, 25, 31, 34, 35, 40, 44, 47, 50, 65, 66, 68, 72,
      78, 79, 80, 84,
    ],
  },
  plug: { units: "W", values: [2, 2, 12, 10, 7, 8, 13, 16, 24, 16, 18] },
}
function sampleChart(id: string, range: ChartRange) {
  const seriesData = series[id]
  if (!seriesData) return <p className="text-sm">No numeric sample data</p>
  const { values, units } = seriesData
  const days = range === "last7Days" ? 7 : 1
  const points = values.map((value, i) => ({
    time:
      Date.UTC(2026, 0, 8) - (1 - i / (values.length - 1)) * days * 86400000,
    value,
  }))
  return (
    <div className="mt-auto space-y-2">
      <p className="text-xs text-muted-foreground">
        Sample · {days === 1 ? "24h" : "7 days"}
      </p>
      <Trend
        points={points}
        title={devices.get(id)?.name ?? id}
        units={units}
      />
    </div>
  )
}
const start: Draft = {
  name: "Living room",
  homeyId: "preview",
  deviceIds: ["climate", "energy", "lights", "door", "audio", "water"],
  layout: {
    refresh: "manual",
    clock: true,
    scene: "Sunset",
    tiles: samples.map(([deviceId, , , , color]) => ({
      deviceId,
      title: "",
      wide: false,
      highlight: "",
      color,
      group: ["energy", "water", "plug"].includes(deviceId)
        ? "Utilities"
        : ["door", "motion"].includes(deviceId)
          ? "Entrance"
          : "Living room",
      favorite: ["climate", "lights", "energy"].includes(deviceId),
      chart: ["climate", "lights", "energy"].includes(deviceId)
        ? "last24Hours"
        : undefined,
    })),
  },
}
const key = "homey-community:preview"
export function Playground() {
  const [board, change] = useState(start)
  const [editing, setEditing] = useState(false)
  useEffect(() => {
    try {
      const saved = dashboardSchema.safeParse(
        JSON.parse(localStorage.getItem(key) ?? "null")
      )
      if (saved.success && saved.data.deviceIds.every((id) => devices.has(id)))
        change({ ...saved.data, id: undefined, homeyId: "preview" })
    } catch {
      toast.error("Could not load your sample layout.")
    }
  }, [])
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(board))
      toast.success("Sample layout saved in this browser")
    } catch {
      toast.error("Allow browser storage to save this layout.")
    }
  }
  return (
    <>
      <div className="sheet space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            className="min-w-0 max-w-xs sm:mr-auto"
            aria-label="Dashboard name"
            maxLength={80}
            value={board.name}
            onChange={(e) => change({ ...board, name: e.target.value })}
          />
          <Button size="sm" variant="ghost" onClick={() => change(start)}>
            <RotateCcw />
            Reset
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setEditing(!editing)}
          >
            {editing ? (
              <>
                <Eye />
                Preview
              </>
            ) : (
              <>
                <Pencil />
                Edit tiles
              </>
            )}
          </Button>
          <Button
            size="sm"
            disabled={!board.name.trim() || !board.deviceIds.length}
            onClick={save}
          >
            <Save />
            Save locally
          </Button>
        </div>
        {editing && <Appearance board={board} change={change} />}
        {editing && (
          <div className="flex flex-wrap items-center gap-3 border-t pt-4 text-sm">
            <label>
              Add a sample device{" "}
              <select
                aria-label="Add a sample device"
                className="ml-1 rounded-lg border bg-background p-2"
                value=""
                onChange={(e) =>
                  change({
                    ...board,
                    deviceIds: [...board.deviceIds, e.target.value],
                  })
                }
              >
                <option disabled value="">
                  Choose device
                </option>
                {samples
                  .filter(([id]) => !board.deviceIds.includes(id))
                  .map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
              </select>
            </label>
            <span className="text-muted-foreground">
              Drag the handles to reorder. Open a tile’s sliders to customize
              it.
            </span>
          </div>
        )}
      </div>
      <DeviceGrid
        board={board}
        tiles={devices}
        sampleChart={sampleChart}
        loading={false}
        canWrite={false}
        onChange={editing ? change : undefined}
      />
    </>
  )
}
