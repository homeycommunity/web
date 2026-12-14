import Image from "next/image"
import Link from "next/link"

import { siteConfig } from "@/config/site"

export function Brand() {
  return (
    <Link
      href="/"
      aria-label={siteConfig.name}
      className="flex shrink-0 items-center gap-2 whitespace-nowrap text-xl font-bold tracking-[-.05em] max-[365px]:gap-1 max-[365px]:text-[14px]"
    >
      <Image
        src="/mark.svg"
        width={37}
        height={37}
        alt=""
        className="size-8 sm:size-10"
      />
      <span>
        Homey<span className="hidden font-medium sm:inline"> Community</span>
        <span className="text-primary"> Space</span>
      </span>
    </Link>
  )
}
