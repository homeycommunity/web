import { z } from "zod"

export const palettes = z.enum(["Aurora", "Ocean", "Ember", "Forest", "Slate"])
export const scenes = z.enum(["Gradient", "Sunset", "Night"])
export const icons = z.enum([
  "Auto",
  "Light",
  "Climate",
  "Power",
  "Door",
  "Music",
  "Water",
  "Camera",
  "Blinds",
  "Motion",
  "Plug",
  "Home",
])
export const accents = z.enum(["Auto", "Lilac", "Blue", "Mint", "Gold", "Rose"])
export const chartRanges = z.enum(["last24Hours", "last7Days"])
export type ChartRange = z.infer<typeof chartRanges>
export const chartLimit = 4
const tileSettings = z.object({
  deviceId: z.string().min(1).max(191),
  title: z.string().max(60),
  wide: z.boolean(),
  highlight: z.string().max(191),
  icon: icons.optional(),
  color: accents.optional(),
  group: z.string().max(32).optional(),
  favorite: z.boolean().optional(),
  chart: chartRanges.optional(),
  note: z.string().max(90).optional(),
  hideControls: z.boolean().optional(),
})
export type TileSettings = z.infer<typeof tileSettings>

export const flowIdSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,191}$/)
export const layoutSchema = z.object({
  palette: palettes.optional(),
  scene: scenes.optional(),
  columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).optional(),
  compact: z.boolean().optional(),
  clock: z.boolean().optional(),
  flowIds: z
    .array(flowIdSchema)
    .max(12)
    .refine((ids) => new Set(ids).size === ids.length)
    .optional(),
  refresh: z.enum(["30", "60", "300", "manual"]),
  tiles: z
    .array(tileSettings)
    .max(64)
    .refine(
      (tiles) =>
        new Set(tiles.map((tile) => tile.deviceId)).size === tiles.length &&
        tiles.filter((t) => t.chart).length <= chartLimit
    ),
})
export const defaultLayout: z.infer<typeof layoutSchema> = {
  refresh: "30",
  tiles: [],
}

export const dashboardSchema = z.object({
  layout: layoutSchema.optional(),
  id: z.string().min(1).optional(),
  name: z.string().trim().min(1).max(80),
  homeyId: z.string().min(1).max(191),
  deviceIds: z
    .array(z.string().min(1).max(191))
    .min(1)
    .max(64)
    .refine((ids) => new Set(ids).size === ids.length),
})
export type Draft = z.infer<typeof dashboardSchema>
export type Board = Draft & { id: string }
export const controlSchema = z.discriminatedUnion("key", [
  z.object({ key: z.literal("onoff"), value: z.boolean() }),
  z.object({
    key: z.literal("dim"),
    value: z.number(),
    min: z.number(),
    max: z.number(),
    step: z.number(),
  }),
  z.object({
    key: z.literal("target_temperature"),
    value: z.number(),
    min: z.number(),
    max: z.number(),
    step: z.number(),
    units: z.string().optional(),
  }),
])
export type Control = z.infer<typeof controlSchema>
export const tilesSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    zone: z.string().optional(),
    controls: z.array(controlSchema).default([]),
    available: z.boolean().optional(),
    readings: z.array(
      z.object({
        key: z.string().optional(),
        label: z.string(),
        value: z.string(),
      })
    ),
  })
)
export type DeviceTile = z.infer<typeof tilesSchema>[number]
