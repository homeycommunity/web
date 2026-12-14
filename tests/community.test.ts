import assert from "node:assert/strict"
import test from "node:test"

import { dashboardSchema } from "../app/control/dashboards/schema"
import { releaseDetails } from "../app/store/[identifier]/release"
import { summarize } from "../lib/catalog"

const board = {
  id: "existing",
  homeyId: "house",
  name: "Living room",
  deviceIds: ["lamp", "heater"],
  layout: {
    refresh: "30",
    tiles: [
      {
        deviceId: "lamp",
        title: "Reading light",
        wide: true,
        highlight: "dim",
      },
    ],
  },
}
test("existing dashboard layouts preserve their device order and tile settings", () => {
  assert.deepEqual(dashboardSchema.parse(board), board)
  const { layout, ...original } = board
  assert.deepEqual(dashboardSchema.parse(original), original)
  const customized = {
    ...board,
    layout: {
      ...layout,
      palette: "Ocean",
      scene: "Night",
      columns: 4,
      clock: true,
      compact: true,
      tiles: [
        {
          ...layout.tiles[0],
          icon: "Light",
          color: "Mint",
          note: "By the sofa",
          hideControls: true,
        },
      ],
    },
  }
  assert.deepEqual(
    dashboardSchema.parse(JSON.parse(JSON.stringify(customized))),
    customized
  )
})

test("dashboard settings reject unsupported styles, repeated devices and oversized notes", () => {
  const tile = board.layout.tiles[0]
  for (const settings of [
    { columns: 5 },
    { scene: "url(example)" },
    { palette: "custom" },
    { tiles: [tile, tile] },
    ...[
      { note: "x".repeat(91) },
      { icon: "Unknown" },
      { color: "custom" },
      { hideControls: "false" },
    ].map((value) => ({ tiles: [{ ...tile, ...value }] })),
  ]) {
    assert.equal(
      dashboardSchema.safeParse({
        ...board,
        layout: { ...board.layout, ...settings },
      }).success,
      false
    )
  }
  assert.equal(
    dashboardSchema.safeParse({ ...board, deviceIds: ["lamp", "lamp"] })
      .success,
    false
  )
})

test("catalog handles single and multiple categories, missing metadata and partial Flow lists", () => {
  assert.deepEqual(
    summarize({
      category: ["  ENERGY ", "energy", "Lights", ""],
      drivers: [{}, {}],
      flow: { actions: [{}] },
    }),
    {
      categories: ["energy", "lights"],
      drivers: 2,
      triggers: 0,
      conditions: 0,
      actions: 1,
    }
  )
  assert.deepEqual(summarize({ category: "Music" }).categories, ["music"])
  assert.deepEqual(summarize(null), {
    categories: ["other"],
    drivers: 0,
    triggers: 0,
    conditions: 0,
    actions: 0,
  })
})

test("app details keep device filters and expose only fields used to render Flow cards", () => {
  const arg = { name: "device", type: "device", filter: "driver_id=lamp" }
  assert.deepEqual(
    releaseDetails({
      drivers: [{ id: "lamp", name: { en: "Lamp" } }],
      author: { email: "private@example.invalid" },
      flow: {
        actions: [
          {
            id: "dim",
            title: { en: "Dim light" },
            hint: "Brightness",
            args: [arg],
          },
        ],
      },
    }),
    {
      drivers: [{ id: "lamp", name: "Lamp" }],
      flow: {
        actions: [
          { id: "dim", title: "Dim light", hint: "Brightness", args: [arg] },
        ],
        conditions: [],
        triggers: [],
      },
    }
  )
  assert.deepEqual(releaseDetails(null), {
    drivers: [],
    flow: { actions: [], conditions: [], triggers: [] },
  })
})
