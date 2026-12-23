export default function EmptyState({ title, description, action }) {
  return (
    <section className="rounded-xl border border-dashed border-border-strong px-5 py-10 text-center">
      <p className="mx-auto h-10 w-10 rounded-full border border-accent/30 bg-accent-soft" aria-hidden="true" />
      <h2 className="mt-4 font-semibold text-text">{title}</h2>
      {description && <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </section>
  );
}
