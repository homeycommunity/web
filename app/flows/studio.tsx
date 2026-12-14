"use client"

import { useState } from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import {
  ArrowRight,
  Check,
  CirclePause,
  House,
  Plus,
  RefreshCw,
  Workflow,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

import { createFlow, getStudio } from "./actions"
import { DraftLibrary } from "./draft-library"
import { examples, sample } from "./examples"
import { FlowColumn } from "./flow-column"
import {
  blankFlow,
  compileFlow,
  type Catalog,
  type FlowDraft,
  type Selection,
} from "./model"

type Homey = { id: string; homeyId: string; name: string | null }
function describe(item: Selection, cards: Catalog[keyof Catalog]) {
  const card = cards.find((option) => option.id === item.id)
  if (!card) return "Unavailable"
  const values = card.args.map((arg) => {
    const raw = item.args[arg.name]
    const display =
      arg.type === "dropdown"
        ? arg.values.find((choice) => choice.id === raw)?.title
        : raw + ("units" in arg ? (arg.units ?? "") : "")
    return (arg.title || arg.name) + " · " + display
  })
  return [card.source, card.title, ...values].join(" / ")
}

export function Studio({ homeys }: { homeys: Homey[] }) {
  const [target, setTarget] = useState(homeys[0]?.id ?? "")
  const [drafts, setDrafts] = useState<Record<string, FlowDraft>>({
    "": examples[0],
  })
  const [review, setReview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [created, setCreated] = useState("")
  const homey = homeys.find((item) => item.id === target)
  const studio = useQuery({
    queryKey: ["flow-studio", target],
    enabled: !!target,
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
    queryFn: () => getStudio(target),
  })
  const catalog = target ? studio.data?.catalog : sample
  const draft = drafts[target] ?? blankFlow()
  const ready = catalog && compileFlow(draft, catalog)
  const name = homey?.name || homey?.homeyId
  function update(next: FlowDraft) {
    setDrafts((current) => ({ ...current, [target]: next }))
    setError("")
    setCreated("")
  }
  function reset(next: FlowDraft) {
    if (
      examples.includes(draft) ||
      !!created ||
      (!draft.trigger.id &&
        !draft.name &&
        !draft.conditions.length &&
        !draft.actions.some((item) => item.id)) ||
      window.confirm(
        "Replace this draft? Saved Homey Flows will stay unchanged."
      )
    )
      update(next)
  }
  async function publish() {
    if (!homey || !ready || busy) return
    setBusy(true)
    setError("")
    try {
      const result = await createFlow(homey.id, draft)
      if (result.error) {
        setError(result.error)
        return
      }
      setCreated(ready.name)
      setReview(false)
      await studio.refetch()
    } catch {
      setError("Creation not confirmed. Check your Homey before trying again.")
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <fieldset disabled={busy} className="min-w-0 space-y-5">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4">
          <label className="flex min-w-0 max-w-full items-center gap-2 font-semibold">
            <House className="size-5 shrink-0 text-primary" />
            <select
              aria-label="Flow workspace"
              className="h-10 min-w-0 rounded-xl border bg-background px-3 text-sm"
              value={target}
              onChange={(event) => {
                setTarget(event.target.value)
                setCreated("")
                setError("")
              }}
            >
              <option value="">Sample Homey</option>
              {homeys.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name || item.homeyId}
                </option>
              ))}
            </select>
          </label>
          <Input
            className="min-w-0 flex-[1_1_15rem] font-bold"
            placeholder="Name this Flow"
            maxLength={80}
            aria-label="Flow name"
            value={draft.name}
            onChange={(e) => update({ ...draft, name: e.target.value })}
          />
          <Button variant="outline" onClick={() => reset(blankFlow())}>
            <Plus />
            New Flow
          </Button>
          <Button
            disabled={!ready || !!created}
            onClick={() => setReview(true)}
          >
            {target ? "Review Flow" : "Preview Flow"}
            <ArrowRight />
          </Button>
        </div>
        {!target ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="mr-2 font-bold">Try an example</span>
            {examples.map((example) => (
              <Button
                variant="outline"
                size="sm"
                key={example.name}
                onClick={() => reset(example)}
              >
                {example.name}
              </Button>
            ))}
            <span className="ml-auto text-muted-foreground">
              Sample only · No devices will change
            </span>
          </div>
        ) : (
          <p className="text-sm leading-6 text-muted-foreground">
            Use standard cards from {name}. New Flows start disabled. Save a
            local draft before leaving this page.
          </p>
        )}
        {target && studio.isPending && (
          <p role="status">Reading cards from Homey…</p>
        )}
        {target && !studio.isPending && !catalog && (
          <div className="sheet space-y-3">
            <p>
              Couldn’t load your Homey cards. Check the connection and Flow
              permissions.
            </p>
            <Button variant="outline" onClick={() => studio.refetch()}>
              Retry
            </Button>
          </div>
        )}
        {created && (
          <div role="status" className="sheet flex items-start gap-3">
            <Check className="size-6 shrink-0 text-primary" />
            <p className="break-words">
              <strong>{created}</strong> was created disabled. Review and enable
              it in Homey. If it supports manual starts, add it under{" "}
              <Link
                className="font-bold text-primary"
                href="/control/dashboards"
              >
                Dashboards → Edit dashboard → Flow shortcuts
              </Link>
              .
            </p>
          </div>
        )}
        {catalog && (
          <>
            <div className="grid items-start gap-4 lg:grid-cols-3">
              <FlowColumn
                kind="trigger"
                options={catalog.trigger}
                items={[draft.trigger]}
                update={([trigger]) => update({ ...draft, trigger })}
              />
              <FlowColumn
                kind="condition"
                options={catalog.condition}
                items={draft.conditions}
                update={(conditions) => update({ ...draft, conditions })}
              />
              <FlowColumn
                kind="action"
                options={catalog.action}
                items={draft.actions}
                update={(actions) => update({ ...draft, actions })}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
              <p className="max-w-2xl">
                {ready
                  ? target
                    ? "Ready for review. Homey will run the Flow after you enable it."
                    : "Preview the selected cards without running them."
                  : "Enter a name, choose one trigger and at least one action, then complete every card."}
              </p>
              {target && (
                <p>Complex cards and tags require the Homey editor.</p>
              )}
            </div>
          </>
        )}
        <DraftLibrary key={target} target={target} draft={draft} load={reset} />
        {target && studio.data && (
          <section className="sheet">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="section-title">Flows on {name}</h2>
              <Button
                size="sm"
                variant="outline"
                disabled={studio.isFetching}
                onClick={() => studio.refetch()}
              >
                <RefreshCw />
                Refresh
              </Button>
            </div>
            {!studio.data.flows.length && <p>No standard Flows yet.</p>}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {studio.data.flows.map((flow) => (
                <div
                  key={flow.id}
                  className="flex min-w-0 items-center gap-3 rounded-xl border p-4"
                >
                  {flow.enabled ? (
                    <Workflow className="size-5 shrink-0 text-primary" />
                  ) : (
                    <CirclePause className="size-5 shrink-0 text-muted-foreground" />
                  )}
                  <div className="min-w-0">
                    <h3 className="font-bold">{flow.name}</h3>
                    <span className="text-xs text-muted-foreground">
                      {flow.enabled
                        ? flow.triggerable
                          ? "Enabled · Shortcut available"
                          : "Enabled"
                        : "Disabled"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </fieldset>
      <Dialog
        open={review}
        onOpenChange={(open) => {
          if (!busy) {
            setReview(open)
            setError("")
          }
        }}
      >
        {catalog && (
          <DialogContent className="max-h-[90dvh] w-[96vw] overflow-auto">
            <DialogHeader>
              <DialogTitle>{draft.name}</DialogTitle>
              <DialogDescription>
                {target
                  ? "Create this disabled Flow on " +
                    name +
                    ". Enable it in Homey after checking its cards."
                  : "This preview uses sample cards. Nothing will run or be published."}
              </DialogDescription>
            </DialogHeader>
            {[
              {
                title: "When",
                lines: [describe(draft.trigger, catalog.trigger)],
              },
              {
                title: "And",
                lines: draft.conditions.map((item) =>
                  describe(item, catalog.condition)
                ),
              },
              {
                title: "Then",
                lines: draft.actions.map((item) =>
                  describe(item, catalog.action)
                ),
              },
            ].map(({ title, lines }) => (
              <div className="min-w-0 space-y-2" key={title}>
                <h3 className="eyebrow">{title}</h3>
                {lines.length ? (
                  lines.map((line, i) => (
                    <p
                      key={i}
                      className="break-words rounded-xl border bg-card p-3 text-sm"
                    >
                      {line}
                    </p>
                  ))
                ) : (
                  <p className="text-sm">No conditions</p>
                )}
              </div>
            ))}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                disabled={busy}
                variant="outline"
                onClick={() => {
                  setReview(false)
                  setError("")
                }}
              >
                Back to editor
              </Button>
              {target && (
                <Button disabled={busy || !ready} onClick={publish}>
                  {busy ? "Creating…" : "Create disabled Flow"}
                </Button>
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  )
}
