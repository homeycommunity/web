import { useState } from "react"
import {
  ArrowDown,
  ArrowUp,
  Check,
  ListFilter,
  Play,
  Plus,
  Search,
  Trash2,
  Zap,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

import { blankCard, type Card, type Kind, type Selection } from "./model"

const stages = {
  trigger: {
    label: "When",
    hint: "Start with one event",
    Icon: Zap,
    style: "from-blue-500/15 text-blue-700 dark:text-blue-300",
    limit: 1,
  },
  condition: {
    label: "And",
    hint: "All conditions must pass",
    Icon: ListFilter,
    style: "from-violet-500/15 text-violet-700 dark:text-violet-300",
    limit: 8,
  },
  action: {
    label: "Then",
    hint: "Choose one or more actions",
    Icon: Play,
    style: "from-teal-500/15 text-teal-700 dark:text-teal-300",
    limit: 12,
  },
}
function Picker({
  options,
  current,
  kind,
  choose,
}: {
  options: Card[]
  current?: Card
  kind: Kind
  choose: (selection: Selection) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, search] = useState("")
  const matches = options.filter((card) =>
    (card.source + " " + card.title)
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  )
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value)
        search("")
      }}
    >
      <DialogTrigger asChild>
        {current ? (
          <button
            type="button"
            className="flex w-full items-center justify-between gap-3 text-left"
          >
            <span className="min-w-0 break-words">
              <span className="mb-1 block text-xs font-bold text-muted-foreground">
                {current.source}
              </span>
              <span className="block text-lg font-extrabold tracking-tight">
                {current.title}
              </span>
            </span>
            <span className="text-xs font-bold text-primary">Change</span>
          </button>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="h-12 w-full border-dashed bg-transparent text-foreground"
          >
            <Plus />
            Choose {kind}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[96vw] overflow-auto">
        <DialogHeader>
          <DialogTitle>Choose {kind}</DialogTitle>
          <DialogDescription>
            Search by device, app or card name.
          </DialogDescription>
        </DialogHeader>
        <div className="relative">
          <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
          <Input
            className="pl-10"
            aria-label="Find a card"
            placeholder="Find a card"
            value={query}
            onChange={(event) => search(event.target.value)}
          />
        </div>
        <div className="max-h-[50dvh] space-y-2 overflow-auto p-1">
          {!matches.length && <p>No matching cards</p>}
          {matches.map((card) => (
            <button
              type="button"
              className="flex w-full items-center justify-between gap-3 rounded-xl border bg-card p-3 text-left hover:border-primary"
              key={card.id}
              onClick={() => {
                choose({ id: card.id, args: {} })
                setOpen(false)
              }}
            >
              <span className="min-w-0 break-words">
                <span className="block text-xs text-muted-foreground">
                  {card.source}
                </span>
                <span className="font-bold">{card.title}</span>
              </span>
              {current?.id === card.id && (
                <Check className="size-4 shrink-0 text-primary" />
              )}
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function Field({
  arg,
  value,
  change,
}: {
  arg: Card["args"][number]
  value: string
  change: (value: string) => void
}) {
  const numeric = arg.type === "number" || arg.type === "range"
  const title = arg.title || arg.name.replaceAll("_", " ")
  return (
    <div className="block min-w-0 space-y-2 border-t pt-3 text-sm">
      <span className="flex flex-wrap justify-between gap-2 font-semibold capitalize text-muted-foreground">
        {title}
        {numeric && arg.units && (
          <span className="normal-case">{arg.units}</span>
        )}
      </span>
      {arg.type === "dropdown" ? (
        <select
          aria-label={title}
          className="h-10 w-full rounded-lg border bg-background px-2"
          required
          value={value}
          onChange={(e) => change(e.target.value)}
        >
          <option value="">Choose an option</option>
          {arg.values.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      ) : (
        <>
          {numeric &&
            arg.type === "range" &&
            arg.min != null &&
            arg.max != null && (
              <input
                aria-label={title + " slider"}
                type="range"
                min={arg.min}
                max={arg.max}
                step={arg.step ?? "any"}
                value={value || arg.min}
                onChange={(e) => change(e.target.value)}
                className="w-full"
              />
            )}
          <Input
            aria-label={title}
            required
            type={numeric ? "number" : arg.type}
            value={value}
            maxLength={500}
            min={numeric ? (arg.min ?? undefined) : undefined}
            max={numeric ? (arg.max ?? undefined) : undefined}
            step={numeric ? (arg.step ?? "any") : undefined}
            onChange={(e) => change(e.target.value)}
          />
        </>
      )}
      {numeric && (
        <span className="block text-xs text-muted-foreground">
          {[
            arg.min != null ? "Min " + arg.min : "",
            arg.max != null ? "Max " + arg.max : "",
            arg.step ? "Step " + arg.step : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      )}
    </div>
  )
}

export function FlowColumn({
  kind,
  options,
  items,
  update,
}: {
  kind: Kind
  options: Card[]
  items: Selection[]
  update: (cards: Selection[]) => void
}) {
  const { label, hint, Icon, style, limit } = stages[kind]
  function move(from: number, to: number) {
    update(
      items.map((item, i) =>
        i === from ? items[to] : i === to ? items[from] : item
      )
    )
  }
  const add =
    kind !== "trigger" && items.length < limit && items.every((item) => item.id)
  return (
    <section
      className={
        "min-w-0 rounded-3xl border bg-gradient-to-b to-card to-70% p-4 xl:p-5 " +
        style
      }
    >
      <div className="mb-5 flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-card/80">
          <Icon className="size-5" />
        </span>
        <div>
          <h2 className="text-2xl font-extrabold">{label}</h2>
          <p className="mt-0.5 text-xs font-semibold text-muted-foreground">
            {hint}
          </p>
        </div>
      </div>
      <div className="space-y-3 text-foreground">
        {items.map((item, index) => {
          const card = options.find((option) => option.id === item.id)
          function replace(next: Selection) {
            update(items.map((existing, i) => (i === index ? next : existing)))
          }
          return (
            <div
              key={index}
              className="space-y-4 rounded-2xl border bg-card p-4 shadow-sm"
            >
              <Picker
                options={options}
                kind={kind}
                current={card}
                choose={(next) => {
                  if (item.id !== next.id) replace(next)
                }}
              />
              {item.id && !card && (
                <p role="alert">
                  This card is unavailable. Choose a replacement.
                </p>
              )}
              {card?.args.map((arg) => (
                <Field
                  key={arg.name}
                  arg={arg}
                  value={item.args[arg.name] ?? ""}
                  change={(value) =>
                    replace({
                      ...item,
                      args: { ...item.args, [arg.name]: value },
                    })
                  }
                />
              ))}
              {kind !== "trigger" && (
                <div className="flex items-center gap-1 border-t pt-2 [&_button]:size-8">
                  {items.length > 1 && (
                    <>
                      <Button
                        type="button"
                        variant="ghost"
                        aria-label={"Move " + kind + " " + (index + 1) + " up"}
                        disabled={!index}
                        onClick={() => move(index, index - 1)}
                      >
                        <ArrowUp />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        aria-label={
                          "Move " + kind + " " + (index + 1) + " down"
                        }
                        disabled={index === items.length - 1}
                        onClick={() => move(index, index + 1)}
                      >
                        <ArrowDown />
                      </Button>
                    </>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    className="ml-auto"
                    aria-label={"Remove " + kind + " " + (index + 1)}
                    onClick={() => update(items.filter((_, i) => i !== index))}
                  >
                    <Trash2 />
                  </Button>
                </div>
              )}
            </div>
          )
        })}
        {kind === "condition" && !items.length && (
          <p className="rounded-xl border bg-card/60 p-4 text-sm text-muted-foreground">
            Optional. Without conditions, every trigger starts the actions.
          </p>
        )}
        {add && (
          <Button
            type="button"
            variant="outline"
            className="w-full border-dashed bg-transparent"
            onClick={() => update([...items, blankCard()])}
          >
            <Plus />
            Add {kind}
          </Button>
        )}
      </div>
    </section>
  )
}
