"use client"

import Link from "next/link"
import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import { addDays, addHours, format } from "date-fns"
import { CalendarIcon, Loader2 } from "lucide-react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import {
  API_SCOPES,
  getAllRequiredScopes,
  getIndentLevel,
  type ApiScope,
} from "@/config/api-scopes"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { formSchema, FormValues, HomeyOption } from "../types"

interface CreateKeyDialogProps {
  flowOnly: boolean
  homeys: HomeyOption[]
  error: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (values: FormValues) => Promise<void>
  isSubmitting: boolean
}

const EXPIRY_PRESETS = [
  { label: "24 hours", value: "24h", getDate: () => addHours(new Date(), 24) },
  { label: "7 days", value: "7d", getDate: () => addDays(new Date(), 7) },
  { label: "30 days", value: "30d", getDate: () => addDays(new Date(), 30) },
  { label: "90 days", value: "90d", getDate: () => addDays(new Date(), 90) },
  { label: "No expiry", value: "no-expiry", getDate: () => null },
  { label: "Custom", value: "custom", getDate: () => null },
] as const

export function CreateKeyDialog({
  flowOnly,
  homeys,
  error,
  open,
  onOpenChange,
  onSubmit,
  isSubmitting,
}: CreateKeyDialogProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: flowOnly ? "Homey MCP" : "",
      scopes: flowOnly ? ["homey:flows"] : [],
      noExpiry: false,
      expiresAt: EXPIRY_PRESETS[0].getDate(),
      expiryPreset: "24h",
    },
  })

  const flowKey = form.watch("scopes").includes("homey:flows")
  const homey = form.watch("flowHomeyId")
  const flows = useQuery({
    queryKey: ["flows", homey],
    enabled: flowKey && !!homey,
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await fetch(
        "/api/flows?homey=" + encodeURIComponent(homey ?? ""),
        { signal }
      )
      if (!response.ok) throw new Error("Cannot load Flows")
      return z
        .array(z.object({ id: z.string(), name: z.string() }))
        .parse(await response.json())
    },
  })
  const handleClose = () => {
    onOpenChange(false)
    form.reset()
  }

  const handlePresetChange = (value: string) => {
    form.setValue("expiryPreset", value)
    if (value === "no-expiry") {
      form.setValue("noExpiry", true)
      form.setValue("expiresAt", null)
    } else {
      form.setValue("noExpiry", false)
      if (value === "custom") {
        form.setValue("expiresAt", null)
      } else {
        const preset = EXPIRY_PRESETS.find((p) => p.value === value)
        if (preset) {
          form.setValue("expiresAt", preset.getDate())
        }
      }
    }
  }

  const handleScopeChange = (scope: ApiScope, checked: boolean) => {
    if (scope === "homey:flows") {
      form.setValue("scopes", checked ? [scope] : [])
      form.setValue("flowHomeyId", "")
      form.setValue("flowId", "")
      return
    }
    const currentScopes = form.getValues("scopes")
    let newScopes: ApiScope[]

    if (checked) {
      // Include the selected scope and its dependencies
      newScopes = getAllRequiredScopes([...currentScopes, scope])
    } else {
      // Remove the scope, but keep other scopes and their dependencies
      const remainingScopes = currentScopes.filter((s) => s !== scope)
      newScopes = getAllRequiredScopes(remainingScopes)
    }

    form.setValue("scopes", newScopes)
  }

  return (
    <Dialog open={open} onOpenChange={isSubmitting ? undefined : onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {flowOnly ? "Create Flow key" : "Create API Key"}
          </DialogTitle>
          <DialogDescription>
            {flowOnly
              ? "Allow an MCP client to run one Flow. Choose its Homey, Flow and expiry."
              : "Give your API key a name and select the scopes it needs."}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((values) => {
              const preset = EXPIRY_PRESETS.find(
                (item) => item.value === values.expiryPreset
              )
              return onSubmit({
                ...values,
                expiresAt:
                  preset && preset.value !== "custom"
                    ? preset.getDate()
                    : values.expiresAt,
              })
            })}
            className="space-y-6"
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-4">
              <FormLabel className="text-base">Scopes</FormLabel>
              <FormField
                control={form.control}
                name="scopes"
                render={({ field }) => (
                  <FormItem>
                    <div className="grid gap-4 rounded-lg border bg-muted/50 p-4">
                      {API_SCOPES.filter(
                        (scope) => !flowOnly || scope.value === "homey:flows"
                      ).map((scope) => {
                        const indent = getIndentLevel(scope.value) * 24
                        return (
                          <div
                            key={scope.value}
                            className="flex items-center space-x-2"
                            style={{ marginLeft: `${indent}px` }}
                          >
                            <Checkbox
                              id={scope.value}
                              aria-label={scope.label}
                              disabled={
                                flowOnly ||
                                (flowKey && scope.value !== "homey:flows")
                              }
                              checked={field.value?.includes(scope.value)}
                              onCheckedChange={(checked) => {
                                handleScopeChange(scope.value, !!checked)
                              }}
                            />
                            <div>
                              <label
                                htmlFor={scope.value}
                                className="text-sm font-medium"
                              >
                                {scope.label}
                              </label>
                              <p className="text-sm text-muted-foreground">
                                {scope.description}
                              </p>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {flowKey && (
              <div className="space-y-3">
                <p className="text-sm">
                  A Flow key replaces other scopes and can run only the selected
                  Flow.
                </p>
                {homeys.length === 0 ? (
                  <Link href="/control/homeys" className="underline">
                    Connect a Homey
                  </Link>
                ) : (
                  <select
                    className="w-full rounded-md border bg-background p-2"
                    aria-label="Homey"
                    value={homey ?? ""}
                    onChange={(event) => {
                      form.setValue("flowHomeyId", event.target.value)
                      form.setValue("flowId", "")
                    }}
                  >
                    <option value="">Choose Homey</option>
                    {homeys.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name || item.homeyId}
                      </option>
                    ))}
                  </select>
                )}
                {homey &&
                  (flows.isPending ? (
                    <p role="status">Loading Flows…</p>
                  ) : flows.isError ? (
                    <Button type="button" onClick={() => flows.refetch()}>
                      Retry loading Flows
                    </Button>
                  ) : flows.data.length === 0 ? (
                    <p>
                      No enabled standard Flows with a manual trigger found.
                    </p>
                  ) : (
                    <select
                      aria-label="Flow"
                      className="w-full rounded-md border bg-background p-2"
                      {...form.register("flowId")}
                    >
                      <option value="">Choose Flow</option>
                      {flows.data.map((flow) => (
                        <option key={flow.id} value={flow.id}>
                          {flow.name}
                        </option>
                      ))}
                    </select>
                  ))}
              </div>
            )}
            <div>
              <FormLabel className="text-base">Expiration</FormLabel>
              <div className="mt-4 grid gap-4 rounded-lg border bg-muted/50 p-4">
                <FormField
                  control={form.control}
                  name="expiryPreset"
                  render={({ field }) => (
                    <FormItem className="space-y-4">
                      <Select
                        onValueChange={handlePresetChange}
                        defaultValue={field.value}
                        value={field.value}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select an expiry preset" />
                        </SelectTrigger>
                        <SelectContent>
                          {EXPIRY_PRESETS.map((preset) => (
                            <SelectItem
                              key={preset.value}
                              className="flex items-center space-x-3 space-y-0"
                              value={preset.value}
                            >
                              {preset.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      {field.value === "custom" && (
                        <FormField
                          control={form.control}
                          name="expiresAt"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Popover>
                                  <PopoverTrigger asChild>
                                    <Button
                                      variant="outline"
                                      className={cn(
                                        "w-full justify-start text-left font-normal",
                                        !field.value && "text-muted-foreground"
                                      )}
                                    >
                                      <CalendarIcon className="mr-2 size-4" />
                                      {field.value ? (
                                        format(field.value, "PPP")
                                      ) : (
                                        <span>Pick a date</span>
                                      )}
                                    </Button>
                                  </PopoverTrigger>
                                  <PopoverContent
                                    className="w-auto p-0"
                                    align="start"
                                  >
                                    <Calendar
                                      mode="single"
                                      selected={field.value || undefined}
                                      onSelect={field.onChange}
                                      disabled={(date: Date) =>
                                        date < new Date()
                                      }
                                      autoFocus
                                    />
                                  </PopoverContent>
                                </Popover>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={handleClose}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
