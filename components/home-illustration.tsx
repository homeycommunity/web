"use client"

import { useState } from "react"
import Image from "next/image"
import { Lightbulb, Minus, Pause, Play, Plus, Thermometer } from "lucide-react"

import { cn } from "@/lib/utils"

import { Button } from "./ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover"

export function HomeIllustration() {
  const [light, setLight] = useState(true)
  const [music, setMusic] = useState(true)
  const [temperature, setTemperature] = useState(21.5)
  return (
    <div
      role="group"
      aria-label="Interactive room preview with sample devices"
      className="room-scene relative mx-auto aspect-[1.26] w-full max-w-[650px] select-none"
    >
      <div
        aria-hidden
        className="dot-field pointer-events-none absolute -inset-x-28 -inset-y-10 opacity-60"
      />
      {["room", "room-night", "quiet", "quiet-night"].map((file, i) => (
        <Image
          key={file}
          alt={
            i === 0
              ? "A miniature living room at sunset with a smart lamp, sofa and music display"
              : ""
          }
          src={"/" + file + ".webp"}
          width={1460}
          height={1160}
          unoptimized
          preload={i === 0}
          className={cn(
            "absolute inset-0 w-full transition-opacity duration-500",
            i !== (music ? 0 : 2) + (light ? 0 : 1) && "opacity-0"
          )}
        />
      ))}
      <button
        type="button"
        aria-label="Floor lamp"
        role="switch"
        aria-checked={light}
        onClick={() => setLight(!light)}
        className="device-chip absolute left-[-2%] top-[19%]"
      >
        <Lightbulb className={light ? "text-amber-300" : "text-slate-400"} />
        Floor lamp
        <span
          className={cn(
            "flex w-8 items-center rounded-full p-0.5 transition-colors",
            light ? "bg-[#8266ff]" : "bg-slate-600"
          )}
        >
          <span
            className={cn(
              "size-3 rounded-full bg-white transition-transform",
              light && "translate-x-4"
            )}
          />
        </span>
      </button>
      <Popover>
        <PopoverTrigger
          aria-label="Set preview temperature"
          className="device-chip absolute right-[3%] top-[9%]"
        >
          <Thermometer className="text-[#63d9ff]" />
          {temperature.toFixed(1)} °C
        </PopoverTrigger>
        <PopoverContent className="w-56 space-y-3">
          <p className="text-sm font-bold">Preview temperature</p>
          <div className="flex items-center justify-between">
            <Button
              size="icon"
              variant="outline"
              aria-label="Cooler"
              disabled={temperature <= 15}
              onClick={() => setTemperature(temperature - 0.5)}
            >
              <Minus />
            </Button>
            <output className="font-bold tabular-nums">
              {temperature.toFixed(1)} °C
            </output>
            <Button
              size="icon"
              variant="outline"
              aria-label="Warmer"
              disabled={temperature >= 30}
              onClick={() => setTemperature(temperature + 0.5)}
            >
              <Plus />
            </Button>
          </div>
        </PopoverContent>
      </Popover>
      <button
        type="button"
        aria-label={music ? "Pause preview music" : "Play preview music"}
        onClick={() => setMusic(!music)}
        className="device-chip absolute bottom-[17%] right-[1%]"
      >
        <span aria-hidden className="flex h-5 items-center gap-[3px]">
          {[8, 14, 20, 10, 16, 7].map((h, i) => (
            <span
              key={h}
              className={cn(
                "w-0.5 rounded-full bg-[#70efd2]",
                music && "equalizer"
              )}
              style={{ height: music ? h : 3, animationDelay: i * -0.19 + "s" }}
            />
          ))}
        </span>
        {music ? "Chill mix" : "Paused"}
        {music ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
      </button>
    </div>
  )
}
