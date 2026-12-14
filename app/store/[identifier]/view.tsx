"use client"

import { useState } from "react"
import Link from "next/link"
import { useConnectionMultiple } from "@/effects/useConnectionMultiple"
import type { App, AppVersion, Homey, HomeyApp, User } from "@prisma/client"
import axios from "axios"
import { ArrowLeft, BellRing, Download, Play, Settings2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import SignIn from "@/components/sign-in"

import { AppIcon, SaveApp } from "../app-card"
import type { ReleaseDetails } from "./release"

type Release = Pick<
  AppVersion,
  "version" | "experimental" | "changelog" | "env"
> &
  ReleaseDetails & { date: string; category: string }
type Props = {
  signedIn: boolean
  app: Pick<App, "name" | "description" | "identifier"> & {
    author: Pick<User, "name">
  }
  versions: Release[]
  homeys: (Pick<
    Homey,
    "id" | "name" | "homeyId" | "localUrl" | "remoteForwardedUrl"
  > & { HomeyApp: Pick<HomeyApp, "appId">[] })[]
}
export function StoreIdentifierView({
  app,
  homeys,
  versions,
  signedIn,
}: Props) {
  const [version, select] = useState(versions[0])
  const [driverId, filter] = useState("")
  const [busy, setBusy] = useState(false)
  const connections = useConnectionMultiple(homeys)
  const companions = homeys.filter((homey) =>
    homey.HomeyApp.some((item) => item.appId === "space.homeycommunity.app")
  )
  const direct = connections.filter(
    (item) => item.isConnected && item.workingUrl
  )
  async function queue(id: string) {
    setBusy(true)
    try {
      const response = await fetch(
        "/store/" +
          encodeURIComponent(app.identifier) +
          "/install/" +
          encodeURIComponent(id) +
          "?version=" +
          encodeURIComponent(version.version),
        { method: "POST" }
      )
      if (!response.ok) throw new Error()
      toast.info("Install requested. Check your Homey for progress.")
    } catch {
      toast.error("Could not confirm the request. Check Homey before retrying.")
    } finally {
      setBusy(false)
    }
  }
  async function install(url: string, homeyId: string) {
    setBusy(true)
    try {
      const homeyResponse = await fetch(`/api/hcs/homey-token/${homeyId}`, {
        method: "GET",
        credentials: "include",
      })
      if (!homeyResponse.ok) throw new Error("Refresh your Homey connection")
      const homey = await homeyResponse.json()
      if (
        !homey.sessionToken ||
        ![homey.localUrl, homey.remoteForwardedUrl].includes(url)
      )
        throw new Error("Refresh your Homey connection")

      const storeResponse = await fetch(
        `/api/hcs/apps/${app.identifier}/download/${version.version}`,
        {
          method: "GET",
          credentials: "include",
        }
      )

      if (!storeResponse.ok) throw new Error("Download failed")
      const blob = await storeResponse.blob()

      const formData = new FormData()
      formData.append("app", blob, "app.tar.gz")
      formData.append("env", version.env || "{}")
      formData.append("purgeSettings", "false")
      formData.append("debug", "false")

      const response = await fetch(`${url}/api/manager/devkit`, {
        method: "POST",
        body: formData,
        headers: {
          Authorization: `Bearer ${homey.sessionToken}`,
        },
      })

      if (!response.ok) throw new Error("Install failed")
      await axios.put(
        url + "/api/manager/apps/app/" + app.identifier,
        { origin: "devkit_install", channel: "test" },
        { headers: { Authorization: "Bearer " + homey.sessionToken } }
      )
      toast.success("Installed " + app.name)
    } catch {
      toast.error(
        "Could not confirm installation. Check your Homey and its connection before retrying."
      )
    } finally {
      setBusy(false)
    }
  }

  const groups = [
    {
      label: "Triggers",
      Icon: BellRing,
      items: version.flow.triggers,
      color: "text-orange-600 dark:text-orange-300",
    },
    {
      label: "Conditions",
      Icon: Settings2,
      items: version.flow.conditions,
      color: "text-primary",
    },
    {
      label: "Actions",
      Icon: Play,
      items: version.flow.actions,
      color: "text-teal-700 dark:text-teal-300",
    },
  ]
  return (
    <main className="container max-w-6xl space-y-8 py-10 md:py-14">
      <Link
        href="/store"
        className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-primary"
      >
        <ArrowLeft className="size-4" /> App Store
      </Link>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_21rem]">
        <section className="min-w-0 space-y-6">
          <div className="flex items-start gap-4">
            <AppIcon category={version.category} />
            <div className="min-w-0 flex-1">
              <h1 className="text-3xl font-extrabold md:text-4xl">
                {app.name}
              </h1>
              <p className="mt-1 break-words text-muted-foreground">
                {app.author.name ? (
                  <Link
                    className="font-bold text-primary hover:underline"
                    href={{ pathname: "/store", query: { q: app.author.name } }}
                  >
                    {app.author.name}
                  </Link>
                ) : (
                  "Community developer"
                )}{" "}
                · <span className="capitalize">{version.category}</span>
              </p>
            </div>
            <SaveApp identifier={app.identifier} name={app.name} />
          </div>
          <p className="whitespace-pre-line break-words text-lg leading-8 text-muted-foreground">
            {app.description}
          </p>
          {version.changelog && (
            <div className="border-t pt-5">
              <h2 className="mb-2 text-xl font-bold">
                New in v{version.version}
              </h2>
              <p className="whitespace-pre-line break-words text-muted-foreground">
                {version.changelog}
              </p>
            </div>
          )}
        </section>
        <aside className="sheet space-y-4 bg-gradient-to-br from-secondary to-card">
          <h2 className="text-xl font-extrabold">Install on Homey</h2>
          <select
            aria-label="App version"
            className="w-full rounded-xl border bg-background p-3 font-semibold"
            disabled={busy}
            value={version.version}
            onChange={(e) => {
              const release = versions.find((v) => v.version === e.target.value)
              if (release) {
                select(release)
                filter("")
              }
            }}
          >
            {versions.map((v) => (
              <option key={v.version} value={v.version}>
                v{v.version} · {v.experimental ? "Experimental" : "Stable"}
              </option>
            ))}
          </select>
          <p className="text-sm text-muted-foreground">
            Published {version.date}
          </p>
          {version.experimental && (
            <p className="text-sm font-bold">
              Experimental release. Features may change or stop working.
            </p>
          )}
          {!signedIn ? (
            <SignIn
              label="Sign in to install"
              redirectTo={"/store/" + encodeURIComponent(app.identifier)}
            />
          ) : (
            <>
              {companions.map((h) => (
                <Button
                  key={h.id}
                  className="h-auto w-full whitespace-normal break-all"
                  disabled={busy}
                  onClick={() => queue(h.id)}
                >
                  <Download />
                  {h.name || h.homeyId} · Companion
                </Button>
              ))}
              {direct.map((h) => (
                <Button
                  key={h.homeyId}
                  className="h-auto w-full whitespace-normal break-all"
                  disabled={busy}
                  onClick={() =>
                    h.workingUrl && install(h.workingUrl, h.homeyId)
                  }
                >
                  <Download />
                  {homeys.find((item) => item.homeyId === h.homeyId)?.name ||
                    h.homeyId}{" "}
                  · Direct (beta)
                </Button>
              ))}
              {!direct.length && !companions.length && (
                <div className="space-y-3">
                  {homeys.length > 0 && (
                    <p role="status" className="text-sm">
                      {connections.length
                        ? "No direct connection. Check your network or install the Companion app."
                        : "Checking connections…"}
                    </p>
                  )}
                  <Button asChild>
                    <Link href="/control/homeys">
                      {homeys.length ? "Check Homeys" : "Connect Homey"}
                    </Link>
                  </Button>
                </div>
              )}
            </>
          )}
          <Link
            className="block text-sm font-semibold text-primary hover:underline"
            href="/download"
          >
            Get the desktop installer
          </Link>
        </aside>
      </div>
      {!!version.drivers.length && (
        <section>
          <h2 className="section-title">Supported devices</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {[{ id: "", name: "All devices" }, ...version.drivers].map(
              (driver) => (
                <Button
                  key={driver.id}
                  variant={driverId === driver.id ? "default" : "outline"}
                  size="sm"
                  aria-pressed={driver.id === driverId}
                  className="h-auto max-w-full whitespace-normal break-all"
                  onClick={() => filter(driver.id)}
                >
                  {driver.name || driver.id}
                </Button>
              )
            )}
          </div>
        </section>
      )}
      {groups.some((group) => group.items.length > 0) && (
        <section>
          <h2 className="section-title">Flow cards</h2>
          <div className="mt-4 grid items-start gap-4 md:grid-cols-3">
            {groups.map(({ label, items, Icon, color }) => {
              const matches = items.filter(
                (card) =>
                  !driverId ||
                  card.args.some(
                    (arg) =>
                      arg.name === "device" &&
                      arg.filter === "driver_id=" + driverId
                  )
              )
              return (
                <div key={label} className="sheet space-y-4">
                  <h3 className="flex items-center gap-2 text-lg font-bold">
                    <Icon className={color} />
                    {label} · {matches.length}
                  </h3>
                  {!matches.length && (
                    <p className="text-sm text-muted-foreground">
                      No matching cards
                    </p>
                  )}
                  {matches.map((card) => (
                    <article
                      key={card.id}
                      className="space-y-2 break-words border-t pt-4 text-sm"
                    >
                      <h4 className="font-bold">{card.title || card.id}</h4>
                      {card.hint && (
                        <p className="text-muted-foreground">{card.hint}</p>
                      )}
                      {card.args.map((arg) => (
                        <p
                          key={arg.name}
                          className="text-xs text-muted-foreground"
                        >
                          {arg.name} ·{" "}
                          {arg.type === "device"
                            ? version.drivers.find(
                                (d) => "driver_id=" + d.id === arg.filter
                              )?.name || arg.type
                            : arg.type}
                        </p>
                      ))}
                    </article>
                  ))}
                </div>
              )
            })}
          </div>
        </section>
      )}
    </main>
  )
}
