import { Button } from '@nocoo/basalt/components/button';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface ChatInboxItem {
  id: string;
  title: string;
  preview: string;
}

interface ChatInboxProps extends Omit<HTMLAttributes<HTMLElement>, 'onSelect'> {
  items: readonly ChatInboxItem[];
  activeId: string;
  onSelect: (id: string) => void;
}

export function ChatInbox({ items, activeId, onSelect, className, ...props }: ChatInboxProps) {
  return (
    <nav className={cn('min-h-0 overflow-y-auto', className)} aria-label="Conversations" {...props}>
      <div className="flex flex-col gap-basalt-nav-gap">
        {items.map((item) => (
          <Button
            key={item.id}
            type="button"
            variant="ghost"
            aria-current={item.id === activeId ? 'page' : undefined}
            className="min-w-0 w-full flex-col items-start justify-start gap-1 text-left font-normal"
            onClick={() => onSelect(item.id)}
          >
            <span className="block w-full truncate text-basalt-base font-medium">{item.title}</span>
            <span className="block w-full truncate text-basalt-sm text-basalt-muted-foreground">
              {item.preview}
            </span>
          </Button>
        ))}
      </div>
    </nav>
  );
}
