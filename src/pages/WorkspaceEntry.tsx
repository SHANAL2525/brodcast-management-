import { Link } from 'react-router-dom'

export function WorkspaceEntry({ title }: { title: string }) {
  return <section className="mx-auto max-w-xl space-y-4 p-6">
    <h1 className="text-2xl font-semibold">{title}</h1>
    <p className="text-sm text-neutral-600">Return to the role selector to open a workspace.</p>
    <Link to="/" className="inline-block text-sm font-semibold text-red-800 underline">Choose a role</Link>
  </section>
}
