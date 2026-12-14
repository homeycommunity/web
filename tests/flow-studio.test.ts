import assert from "node:assert/strict"
import test from "node:test"
import axios from "axios"

import { dashboardSchema } from "../app/control/dashboards/schema"
import { examples, sample } from "../app/flows/examples"
import { publishFlow } from "../app/flows/homey"
import { compileFlow, parseCards } from "../app/flows/model"

test("group and chart settings survive serialization and limit pinned Insights requests", () => {
  const tiles = Array.from({ length: 5 }, (_, i) => ({
    deviceId: String(i),
    title: "",
    highlight: "",
    wide: false,
    group: "Kitchen",
    favorite: true,
    chart: "last7Days",
  }))
  const board = {
    name: "Home",
    homeyId: "test",
    deviceIds: tiles.map((item) => item.deviceId),
    layout: { refresh: "30", tiles: tiles.slice(0, 4) },
  }
  assert.deepEqual(
    dashboardSchema.parse(JSON.parse(JSON.stringify(board))),
    board
  )
  for (const invalid of [
    tiles,
    [{ ...tiles[0], chart: "forever" }],
    [{ ...tiles[0], group: "x".repeat(33) }],
  ]) {
    assert.equal(
      dashboardSchema.safeParse({
        ...board,
        layout: { ...board.layout, tiles: invalid },
      }).success,
      false
    )
  }
})
test("example Flows compile typed numbers, dropdowns and times", () => {
  for (const example of examples) assert.ok(compileFlow(example, sample))
  assert.deepEqual(compileFlow(examples[0], sample)?.actions, [
    { id: "light", args: { brightness: 65 } },
    { id: "speaker", args: { music: "chill" } },
  ])
  for (const actions of [
    [],
    [{ id: "speaker", args: { music: "unknown" } }],
    [{ id: "notify", args: { message: "[[unbound]]" } }],
    [{ id: "light", args: { brightness: "105" } }],
    [{ id: "light", args: { brightness: "12.5" } }],
    [{ id: "motion", args: {} }],
  ]) {
    assert.equal(compileFlow({ ...examples[0], actions }, sample), null)
  }
  assert.equal(
    compileFlow(
      { ...examples[1], trigger: { id: "clock", args: { time: "26:30" } } },
      sample
    ),
    null
  )
})
test("unsupported cards do not make a whole catalog unusable", () => {
  assert.deepEqual(
    parseCards({
      "homey:device:lamp:on": { title: "On", ownerName: "Lamp", args: null },
      "homey:device:lamp:broken": { args: [{}] },
      "homey:manager:flow:deprecated": { title: "Old", deprecated: true },
      "homey:manager:flow:token": {
        title: "Requires token",
        droptoken: ["string"],
      },
      "homey:manager:flow:advanced": {
        title: "Lookup",
        args: [{ name: "device", type: "autocomplete" }],
      },
    }),
    [{ id: "homey:device:lamp:on", title: "On", source: "Lamp", args: [] }]
  )
})

test("publishing rechecks cards, creates disabled only, and avoids replaying an uncertain write", async () => {
  const cards = {
    "/flow/flowcardtrigger": {
      "homey:device:motion:seen": { title: "Motion" },
    },
    "/flow/flowcardcondition": {},
    "/flow/flowcardaction": {
      "homey:device:lamp:dim": {
        title: "Brightness",
        args: [
          { name: "brightness", type: "range", min: 0, max: 100, step: 5 },
        ],
      },
    },
  }
  const draft = {
    name: "Reading",
    trigger: { id: "homey:device:motion:seen", args: {} },
    conditions: [],
    actions: [{ id: "homey:device:lamp:dim", args: { brightness: "65" } }],
    enabled: true,
  }
  const writes: unknown[] = []
  let timeout = false
  const existing: Record<string, { name: string; enabled: boolean }> = {}
  const client = axios.create({
    adapter: async (config) => {
      const catalog: Record<string, unknown> = {
        ...cards,
        "/flow/flow": existing,
      }
      let data = catalog[config.url ?? ""]
      if (config.method === "post") {
        assert.equal(config.url, "/flow/flow")
        const body = JSON.parse(config.data)
        writes.push(body)
        existing[body.name] = { name: body.name, enabled: body.enabled }
        if (timeout) throw new Error("Response lost")
        data = { id: "new-id", enabled: false }
      }
      return { data, status: 200, statusText: "OK", headers: {}, config }
    },
  })
  for (const actions of [
    [{ id: "homey:device:other:on", args: {} }],
    [{ id: draft.actions[0].id, args: { brightness: "62" } }],
  ]) {
    assert.ok((await publishFlow(client, { ...draft, actions })).error)
  }
  assert.deepEqual(writes, [])
  assert.deepEqual(await publishFlow(client, draft), { created: "new-id" })
  assert.deepEqual(writes, [
    {
      ...draft,
      enabled: false,
      actions: [{ id: "homey:device:lamp:dim", args: { brightness: 65 } }],
    },
  ])
  timeout = true
  const second = { ...draft, name: "Quiet" }
  assert.match((await publishFlow(client, second)).error ?? "", /unconfirmed/)
  assert.match(
    (await publishFlow(client, second)).error ?? "",
    /already exists/
  )
  assert.equal(writes.length, 2)
})
