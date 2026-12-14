"use client"

import { ArrowUpRight } from "lucide-react"
import { signIn } from "next-auth/react"

import { buttonVariants } from "./ui/button"

export default function SignIn({
  label = "Sign in",
  redirectTo,
}: {
  label?: string
  redirectTo?: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => signIn("logto", { redirectTo })}
      className={buttonVariants({
        size: "sm",
        className: "h-10 px-3 sm:px-5",
      })}
    >
      {label}
      <ArrowUpRight className="hidden sm:block" />
    </button>
  )
}
