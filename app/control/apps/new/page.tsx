"use client"

import { useCallback, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import axios from "axios"
import { useForm } from "react-hook-form"
import * as z from "zod"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { PageHeading } from "@/components/page-heading"
import { controlAppsNewSchema } from "@/app/control/apps/new/schema"

export const dynamic = "force-dynamic"
export default function ControlAppsNewPage() {
  const form = useForm<z.infer<typeof controlAppsNewSchema>>({
    resolver: zodResolver(controlAppsNewSchema),
    defaultValues: {
      name: "",
      identifier: "",
      description: "",
    },
  })

  const [submitError, setSubmitError] = useState<string | null>(null)
  const onSubmit = useCallback(
    async (values: z.infer<typeof controlAppsNewSchema>) => {
      try {
        axios
          .post("/api/control/apps/new", values)
          .then((response) => {
            location.href = "/control/apps"
          })
          .catch((error) => {
            setSubmitError(error.response.data.message)
          })
      } catch (error) {
        console.log(error)
      }
    },
    []
  )

  return (
    <section className="container max-w-3xl mx-auto py-10">
      <div className="flex flex-col gap-6">
        <PageHeading
          title="New app"
          description="Add the details for your community app."
        />
        {submitError && (
          <div className="bg-destructive/15 border border-destructive text-destructive px-4 py-3 rounded-lg">
            {submitError}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>App Details</CardTitle>
            <CardDescription>
              Enter the basic information about your app.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-6"
              >
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>App Name</FormLabel>
                      <FormControl>
                        <Input placeholder="My Awesome App" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe your app's features and functionality..."
                          className="min-h-[100px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="identifier"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Unique Identifier</FormLabel>
                      <FormControl>
                        <Input placeholder="com.developer.app" {...field} />
                      </FormControl>
                      <FormDescription>
                        Must match the identifier in your manifest.json file
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="pt-4">
                  <Button type="submit" className="w-full sm:w-auto">
                    Create App
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
