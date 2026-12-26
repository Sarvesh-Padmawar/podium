export default function EmptyState({ title, description, action }) {
  return (
    <section className="rounded-[10px] border-[1.5px] border-dashed border-ink px-5 py-10 text-center">
      <p className="mx-auto h-10 w-10 rounded-full border-[1.5px] border-ink bg-paper-deep" aria-hidden="true" />
      <h2 className="mt-4 font-semibold text-ink">{title}</h2>
      {description && <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </section>
  );
}
