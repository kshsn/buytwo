interface EmptyStateProps {
  children: React.ReactNode;
}

export function EmptyState({ children }: EmptyStateProps) {
  return <div className="rounded border border-line bg-white p-8 text-center text-muted">{children}</div>;
}
