"use client"

import { LogIn } from "lucide-react"
import { signIn } from "next-auth/react"

import { buttonVariants } from "./ui/button"

export default function SignIn() {
  return (
    <button
      type="button"
      aria-label="Sign in"
      onClick={() => signIn("logto")}
      className={buttonVariants({
        size: "sm",
        className: "rounded-full h-10 px-3 sm:px-5",
      })}
    >
      <LogIn className="h-6 w-6" />
      <span className="hidden sm:inline-block">Sign in</span>
    </button>
  )
}
