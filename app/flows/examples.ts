import type { Catalog, FlowDraft } from "./model"

export const sample: Catalog = {
  trigger: [
    { id: "motion", source: "Hall sensor", title: "Motion detected", args: [] },
    {
      id: "clock",
      source: "Date & time",
      title: "The time is",
      args: [{ name: "time", type: "time" }],
    },
    { id: "button", source: "Homey", title: "This Flow is started", args: [] },
  ],
  condition: [
    { id: "dark", source: "Sun", title: "The sun has set", args: [] },
    { id: "presence", source: "Presence", title: "Someone is home", args: [] },
    {
      id: "cold",
      source: "Thermostat",
      title: "Temperature is below",
      args: [
        {
          type: "number",
          name: "temperature",
          min: 5,
          max: 30,
          step: 0.5,
          units: "°C",
        },
      ],
    },
  ],
  action: [
    {
      id: "light",
      source: "Floor lamp",
      title: "Set brightness",
      args: [
        {
          type: "range",
          name: "brightness",
          min: 0,
          max: 100,
          step: 1,
          units: "%",
        },
      ],
    },
    {
      id: "speaker",
      source: "Living room",
      title: "Play a playlist",
      args: [
        {
          type: "dropdown",
          name: "music",
          values: [
            { id: "sunrise", title: "Sunrise" },
            { id: "chill", title: "Chill mix" },
          ],
        },
      ],
    },
    {
      id: "heat",
      source: "Thermostat",
      title: "Set the temperature",
      args: [
        {
          type: "number",
          name: "temperature",
          min: 5,
          max: 30,
          step: 0.5,
          units: "°C",
        },
      ],
    },
    {
      id: "notify",
      source: "Notifications",
      title: "Send a message",
      args: [{ type: "text", name: "message" }],
    },
  ],
}
export const examples: FlowDraft[] = [
  {
    name: "Welcome home",
    trigger: { id: "motion", args: {} },
    conditions: [{ id: "dark", args: {} }],
    actions: [
      { id: "light", args: { brightness: "65" } },
      { id: "speaker", args: { music: "chill" } },
    ],
  },
  {
    name: "Warm mornings",
    trigger: { id: "clock", args: { time: "07:30" } },
    conditions: [
      { id: "presence", args: {} },
      { id: "cold", args: { temperature: "19" } },
    ],
    actions: [{ id: "heat", args: { temperature: "21" } }],
  },
  {
    name: "Movie night",
    trigger: { id: "button", args: {} },
    conditions: [],
    actions: [{ id: "light", args: { brightness: "15" } }],
  },
]
