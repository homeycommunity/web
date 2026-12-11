import type { Prisma } from "@prisma/client"

export const newestFirst: Prisma.AppVersionOrderByWithRelationInput[] = [
  { publishedAt: "desc" },
  { id: "desc" },
]
