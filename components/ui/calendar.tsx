"use client"

import * as React from "react"
import { DayPicker } from "react-day-picker"

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"

export type CalendarProps = React.ComponentProps<typeof DayPicker>

const monthButton = cn(
  buttonVariants({ variant: "outline", size: "icon" }),
  "size-7 bg-transparent"
)

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      classNames={{
        months: "relative flex flex-col gap-4 sm:flex-row",
        month: "space-y-4",
        month_caption: "flex h-7 items-center justify-center",
        caption_label: "text-sm font-medium",
        nav: "absolute inset-x-0 top-0 flex justify-between",
        button_previous: monthButton,
        button_next: monthButton,
        chevron: "fill-current",
        month_grid: "w-full border-collapse",
        weekday: "size-9 text-xs font-normal text-muted-foreground",
        day: "size-9 p-0 text-center",
        day_button: cn(
          buttonVariants({ variant: "ghost", size: "icon" }),
          "size-9 font-normal"
        ),
        selected: "[&>button]:bg-primary [&>button]:text-primary-foreground",
        today: "[&:not([data-selected])>button]:bg-accent",
        outside: "text-muted-foreground opacity-50",
        hidden: "invisible",
        ...classNames,
      }}
      {...props}
    />
  )
}

export { Calendar }
