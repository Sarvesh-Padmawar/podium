export default function PageHeader({ eyebrow, title, description, back, actions }) {
  return (
    <header className="mb-6">
      {back}
      {eyebrow && <p className="mt-4 text-xs font-bold uppercase tracking-[0.18em] text-accent-hover">{eyebrow}</p>}
      <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">{title}</h1>
          {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-text-muted">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
      </div>
    </header>
  );
}
