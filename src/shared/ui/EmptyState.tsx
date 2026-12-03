export function EmptyState({ title, description }: { title: string; description?: string }) {
  return <div className="px-5 py-10 text-center">
    <p className="text-sm font-semibold text-neutral-800">{title}</p>
    {description && <p className="mt-1 text-sm text-neutral-600">{description}</p>}
  </div>
}
