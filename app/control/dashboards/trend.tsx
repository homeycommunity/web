import { useId, useState } from "react"

export type Point = { time: number; value: number }

export function Trend({
  points,
  title,
  units,
}: {
  points: Point[]
  title: string
  units: string
}) {
  const gradient = useId()
  const [index, inspect] = useState<number>()
  if (points.length < 2)
    return <p className="text-sm">Not enough readings for this period.</p>
  const min = points.reduce((a, p) => Math.min(a, p.value), Infinity)
  const max = points.reduce((a, p) => Math.max(a, p.value), -Infinity)
  const first = points[0].time
  const last = points[points.length - 1].time
  const x = (p: Point) => (100 * (p.time - first)) / (last - first || 1)
  const y = (p: Point) =>
    max === min ? 25 : 46 - (42 * (p.value - min)) / (max - min)
  const coordinates = points.map((p) => x(p) + "," + y(p)).join(" ")
  const selected = index === undefined ? undefined : points[index]
  const format = (time: number) =>
    new Date(time).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  const value = (n: number) =>
    n.toLocaleString(undefined, { maximumFractionDigits: 3 }) + " " + units
  return (
    <figure className="space-y-2 text-xs">
      <div
        className="relative rounded-md focus-within:ring-2 focus-within:ring-ring"
        onPointerLeave={() => inspect(undefined)}
      >
        <svg
          viewBox="0 0 100 50"
          preserveAspectRatio="none"
          aria-hidden
          className="tile-ink h-20 w-full overflow-visible"
        >
          <defs>
            <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".4" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".02" />
            </linearGradient>
          </defs>
          <path
            d="M0 12H100 M0 25H100 M0 38H100"
            stroke="currentColor"
            strokeDasharray="1 2"
            opacity=".16"
            strokeWidth=".5"
          />
          <polygon
            points={"0,50 " + coordinates + " 100,50"}
            fill={"url(#" + gradient + ")"}
          />
          <polyline
            fill="none"
            stroke="currentColor"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            strokeWidth="2.5"
            points={coordinates}
          />
          {selected && (
            <line
              x1={x(selected)}
              x2={x(selected)}
              y1={0}
              y2={50}
              stroke="currentColor"
              strokeWidth=".7"
            />
          )}
        </svg>
        <input
          className="absolute inset-0 size-full cursor-crosshair opacity-0"
          type="range"
          min={0}
          max={points.length - 1}
          aria-label={"Inspect " + title}
          value={selected ? index : points.length - 1}
          aria-valuetext={
            format((selected ?? points[points.length - 1]).time) +
            " " +
            value((selected ?? points[points.length - 1]).value)
          }
          onChange={(event) => inspect(event.target.valueAsNumber)}
          onPointerMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect()
            const time =
              first +
              ((last - first) * (event.clientX - rect.left)) / rect.width
            const next = points.findIndex((p) => p.time >= time)
            inspect(
              next < 0
                ? points.length - 1
                : next > 0 &&
                    time - points[next - 1].time < points[next].time - time
                  ? next - 1
                  : next
            )
          }}
          onBlur={() => inspect(undefined)}
        />
      </div>
      <figcaption className="flex flex-wrap justify-between gap-1 text-muted-foreground">
        {selected ? (
          <>
            <span>{format(selected.time)}</span>
            <strong className="tile-ink">{value(selected.value)}</strong>
          </>
        ) : (
          <>
            <span>Min {value(min)}</span>
            <span>Max {value(max)}</span>
          </>
        )}
      </figcaption>
    </figure>
  )
}
