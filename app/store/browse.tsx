"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Bookmark, Search, X } from "lucide-react"

import type { StoreApp } from "@/lib/catalog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import { AppCard, CategoryIcon, useSaved } from "./app-card"

export function Browse({ apps }: { apps: StoreApp[] }) {
  const params = useSearchParams()
  const saved = useSaved()
  const categories = Array.from(
    new Set(apps.flatMap((app) => app.categories))
  ).sort()
  const category = params.get("category") || ""
  const release = params.get("release") || "all"
  const recent = params.get("sort") === "recent"
  const savedOnly = params.get("saved") === "1"
  const search = params.get("q") || ""
  const [q, setQuery] = useState(search)
  useEffect(() => {
    // History updates arrive through Next transitions, sometimes behind the input.
    if (search === (new URLSearchParams(location.search).get("q") || ""))
      setQuery(search)
  }, [search])
  function filter(name: string, value: string) {
    const url = new URL(window.location.href)
    if (value) url.searchParams.set(name, value)
    else url.searchParams.delete(name)
    window.history.replaceState(null, "", url)
  }
  const results = apps.filter(
    (app) =>
      (!category || app.categories.includes(category)) &&
      (!savedOnly || saved.includes(app.identifier)) &&
      (release === "experimental"
        ? app.experimental
        : release === "stable"
          ? !app.experimental
          : true) &&
      [
        app.identifier,
        app.name,
        app.description,
        app.author.name,
        ...app.categories,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase())
  )
  if (recent) results.sort((a, b) => b.published - a.published)
  return (
    <>
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border bg-card p-3 lg:flex-row">
        <label className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-3 size-5 text-muted-foreground" />
          <Input
            className="h-11 pl-11"
            type="search"
            aria-label="Search apps"
            placeholder="Search apps or developers"
            value={q}
            onChange={(e) => {
              setQuery(e.target.value)
              filter("q", e.target.value)
            }}
          />
        </label>
        <div className="grid gap-2 text-sm font-semibold sm:flex">
          <select
            aria-label="Release type"
            value={release}
            onChange={(e) => filter("release", e.target.value)}
            className="h-11 min-w-0 rounded-xl border bg-background px-3 sm:flex-1"
          >
            <option value="all">All releases</option>
            <option value="stable">Stable only</option>
            <option value="experimental">Experimental only</option>
          </select>
          <Button
            variant={savedOnly ? "default" : "outline"}
            className="h-11"
            aria-pressed={savedOnly}
            onClick={() => filter("saved", savedOnly ? "" : "1")}
          >
            <Bookmark />
            Saved ({saved.length})
          </Button>
        </div>
      </div>
      {categories.length > 0 && (
        <div
          role="group"
          aria-label="App category"
          className="flex gap-2 overflow-x-auto px-1 pb-4 pt-1 [scrollbar-width:thin]"
        >
          {["", ...categories].map((item) => (
            <Button
              key={item}
              variant={category === item ? "default" : "outline"}
              className="shrink-0 capitalize"
              aria-pressed={category === item}
              onClick={() => filter("category", item)}
            >
              <CategoryIcon category={item} />
              {item || "All apps"}
            </Button>
          ))}
        </div>
      )}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <span role="status">
          {results.length} {results.length === 1 ? "app" : "apps"}{" "}
          {savedOnly && "saved on this browser"}
        </span>
        <select
          className="bg-background p-2"
          aria-label="Sort apps"
          value={recent ? "recent" : "name"}
          onChange={(e) => filter("sort", e.target.value)}
        >
          <option value="name">Name A–Z</option>
          <option value="recent">Recently updated</option>
        </select>
      </div>
      {!results.length ? (
        <div className="sheet space-y-4 text-center">
          <h2 className="text-xl font-bold">
            {!apps.length
              ? "No releases yet"
              : savedOnly && !saved.length
                ? "Bookmark apps to find them here"
                : "No matching apps"}
          </h2>
          <Button
            variant="outline"
            onClick={() => window.history.replaceState(null, "", "/store")}
          >
            <X />
            Clear filters
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {results.map((app) => (
            <AppCard app={app} key={app.identifier} />
          ))}
        </div>
      )}
    </>
  )
}
