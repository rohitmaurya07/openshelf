import { Compass } from 'lucide-react';

export function EmptyState({ title = 'Nothing found', description, action }) {
  return (
    <div className="surface-card p-10 text-center max-w-lg mx-auto my-8">
      <Compass className="w-8 h-8 mx-auto mb-3 text-muted" />
      <h3 className="font-editorial text-xl font-medium mb-1">{title}</h3>
      {description && <p className="text-sm text-secondary mb-5">{description}</p>}
      {action}
    </div>
  );
}
