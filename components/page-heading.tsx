export function PageHeading({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <header className="mb-7 space-y-2">
      <h1 className="text-balance text-3xl font-bold tracking-[-0.04em] md:text-4xl">
        {title}
      </h1>
      <p className="max-w-2xl text-pretty leading-relaxed text-muted-foreground">
        {description}
      </p>
    </header>
  )
}
