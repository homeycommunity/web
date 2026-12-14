export function PageHeading({
  title,
  description,
  eyebrow,
}: {
  title: string
  description: string
  eyebrow?: string
}) {
  return (
    <header className="mb-8 min-w-0">
      {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
      <h1 className="text-balance text-3xl font-extrabold tracking-[-.05em] md:text-[2.6rem] md:leading-tight">
        {title}
      </h1>
      <p className="mt-2 max-w-2xl text-pretty leading-relaxed text-muted-foreground">
        {description}
      </p>
    </header>
  )
}
