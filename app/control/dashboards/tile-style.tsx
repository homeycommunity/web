import { useId } from "react"
import {
  Blinds,
  Camera,
  DoorOpen,
  Droplets,
  House,
  Lightbulb,
  Music2,
  PersonStanding,
  Plug,
  SlidersHorizontal,
  Thermometer,
  Zap,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

import {
  accents,
  chartLimit,
  chartRanges,
  icons,
  type DeviceTile,
  type TileSettings,
} from "./schema"

const symbols = {
  Light: Lightbulb,
  Climate: Thermometer,
  Power: Zap,
  Door: DoorOpen,
  Music: Music2,
  Water: Droplets,
  Camera,
  Blinds,
  Motion: PersonStanding,
  Plug,
  Home: House,
}
export function tileIcon(tile?: DeviceTile, icon?: TileSettings["icon"]) {
  if (icon && icon !== "Auto") return symbols[icon]
  const info = [tile?.name, ...(tile?.readings.map((item) => item.key) ?? [])]
    .join(" ")
    .toLowerCase()
  if (/lamp|light|dim/.test(info)) return Lightbulb
  if (/temperature|climate/.test(info)) return Thermometer
  if (/door|contact|lock/.test(info)) return DoorOpen
  if (/power|energy/.test(info)) return Zap
  if (/speaker|music|volume/.test(info)) return Music2
  if (/humid|water/.test(info)) return Droplets
  if (/motion/.test(info)) return PersonStanding
  return Plug
}

export function TileStyle({
  groups,
  canPin,
  tile,
  settings,
  change,
}: {
  groups: string[]
  canPin: boolean
  tile?: DeviceTile
  settings: TileSettings
  change: (settings: TileSettings) => void
}) {
  const list = useId()
  const original = tile?.name ?? settings.deviceId
  const name = settings.title.trim() || original
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={"Customize " + name}
          title="Customize tile"
        >
          <SlidersHorizontal />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[94vw] max-w-sm overflow-y-auto rounded-2xl p-5 text-sm">
        <DialogTitle className="pr-6 [overflow-wrap:anywhere]">
          Customize {name}
        </DialogTitle>
        <DialogDescription>
          Changes appear in your preview. Save the dashboard to keep them.
        </DialogDescription>
        <label className="block">
          Tile name
          <Input
            className="mt-1"
            value={settings.title}
            placeholder={original}
            maxLength={60}
            onChange={(e) => change({ ...settings, title: e.target.value })}
          />
        </label>
        <label className="block">
          Group
          <Input
            className="mt-1"
            list={list}
            placeholder="Kitchen, Energy, Upstairs…"
            value={settings.group ?? ""}
            maxLength={32}
            onChange={(e) => change({ ...settings, group: e.target.value })}
          />
          <datalist id={list}>
            {groups.map((group) => (
              <option key={group} value={group} />
            ))}
          </datalist>
        </label>
        <label className="block">
          Note
          <Input
            className="mt-1"
            value={settings.note ?? ""}
            maxLength={90}
            placeholder="Optional reminder"
            onChange={(e) => change({ ...settings, note: e.target.value })}
          />
        </label>
        <label className="block">
          Featured reading
          <select
            className="mt-1 w-full rounded-lg border bg-background p-2"
            value={settings.highlight}
            onChange={(e) => change({ ...settings, highlight: e.target.value })}
          >
            <option value="">All readings</option>
            {settings.highlight &&
              !tile?.readings.some(
                (item) => item.key === settings.highlight
              ) && (
                <option value={settings.highlight}>
                  Unavailable · {settings.highlight}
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
        <label className="block">
          Pinned chart
          <select
            className="mt-1 w-full rounded-lg border bg-background p-2"
            disabled={!canPin && !settings.chart}
            value={settings.chart ?? ""}
            onChange={(e) =>
              change({
                ...settings,
                chart: e.target.value
                  ? chartRanges.parse(e.target.value)
                  : undefined,
              })
            }
          >
            <option value="">Off</option>
            <option value="last24Hours">Last 24 hours</option>
            <option value="last7Days">Last 7 days</option>
          </select>
          <span className="text-xs text-muted-foreground">
            {!canPin && !settings.chart
              ? "Unpin a chart first. Limit of " + chartLimit + " per board."
              : "Uses the featured reading or first numeric Insights log."}
          </span>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label>
            Icon
            <select
              className="mt-1 w-full rounded-lg border bg-background p-2"
              value={settings.icon ?? "Auto"}
              onChange={(e) =>
                change({ ...settings, icon: icons.parse(e.target.value) })
              }
            >
              {icons.options.map((icon) => (
                <option key={icon}>{icon}</option>
              ))}
            </select>
          </label>
          <label>
            Accent
            <select
              className="mt-1 w-full rounded-lg border bg-background p-2"
              value={settings.color ?? "Auto"}
              onChange={(e) =>
                change({ ...settings, color: accents.parse(e.target.value) })
              }
            >
              {accents.options.map((color) => (
                <option key={color}>{color}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={!!settings.favorite}
            onChange={(e) =>
              change({ ...settings, favorite: e.target.checked })
            }
          />
          Favorite
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.wide}
            onChange={(e) => change({ ...settings, wide: e.target.checked })}
          />
          Wide tile
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={!!settings.hideControls}
            onChange={(e) =>
              change({ ...settings, hideControls: e.target.checked })
            }
          />
          Hide device controls
        </label>
        <DialogClose asChild>
          <Button type="button">Done</Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
}
