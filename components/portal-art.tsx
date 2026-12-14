import {
  Blocks,
  CloudSun,
  Lightbulb,
  Music2,
  Sparkle,
  Thermometer,
  Zap,
} from "lucide-react"

export function McpMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 16 15 5a5 5 0 0 1 7 7L11 23M8 20 18 10M13 21l10-10a5 5 0 0 1 7 7L19 29l2 2M4 22l10-10" />
    </svg>
  )
}

export function PortalArt({ type }: { type: "store" | "dashboard" | "mcp" }) {
  return (
    <div aria-hidden className={"portal-art art-" + type}>
      {type === "store" ? (
        <>
          <span className="app-block left-4 top-[66px] rotate-[-13deg] bg-gradient-to-br from-green-300 to-emerald-600">
            <Music2 />
          </span>
          <span className="app-block left-[77px] top-12 rotate-12 bg-gradient-to-br from-sky-300 to-blue-600">
            <CloudSun />
          </span>
          <span className="app-block left-24 top-[128px] rotate-[13deg] bg-gradient-to-br from-pink-400 to-violet-600">
            <Blocks />
          </span>
          <span className="app-block left-6 top-[143px] -rotate-12 bg-gradient-to-br from-amber-200 to-orange-500">
            <Lightbulb />
          </span>
        </>
      ) : type === "dashboard" ? (
        <div className="absolute left-3 top-14 grid w-40 -rotate-12 grid-cols-2 gap-1.5 rounded-xl border border-white/20 bg-[#252641] p-2 text-white shadow-xl">
          <div className="col-span-2 flex items-center gap-1 p-1">
            {[1, 2, 3].map((i) => (
              <i key={i} className="size-1 rounded-full bg-white/50" />
            ))}
          </div>
          <div className="rounded-lg bg-[#474a73] p-2 text-xs">
            <Thermometer className="mb-2 size-4 text-sky-300" />
            21.5°
          </div>
          <div className="rounded-lg bg-gradient-to-br from-violet-400 to-indigo-600 p-2">
            <Lightbulb className="size-5" />
            <span className="mt-2 block h-3 w-6 rounded-full bg-white p-0.5">
              <i className="ml-auto block size-2 rounded-full bg-indigo-600" />
            </span>
          </div>
          <div className="col-span-2 rounded-lg bg-[#373957] p-2">
            <svg viewBox="0 0 100 30" className="w-full">
              <path
                d="M0 25L10 19 18 22 24 11 34 15 46 7 56 13 68 3 80 9 96 4"
                stroke="#958cff"
                strokeWidth="2"
                fill="none"
              />
            </svg>
          </div>
        </div>
      ) : (
        <>
          <div className="absolute left-[-10px] top-[30px] grid size-48 place-items-center rounded-full border border-teal-300/15">
            <div className="grid size-36 place-items-center rounded-full border border-teal-300/25">
              <div className="grid size-20 place-items-center rounded-3xl border border-teal-100/30 bg-gradient-to-br from-[#4fe6cb] to-[#158b92] shadow-[0_0_38px_#2dd4bf66]">
                <McpMark className="size-12 text-white" />
              </div>
            </div>
          </div>
          <Sparkle className="absolute left-6 top-14 size-5 fill-current text-emerald-200" />
          <Zap className="absolute left-7 top-[170px] size-7 rounded-lg border border-white/10 bg-teal-800 p-1 text-teal-200" />
        </>
      )}
    </div>
  )
}
