import { Button, LinkButton } from '@nocoo/basalt/components/button';
import { InputGroup } from '@nocoo/basalt/components/input-group';
import { ArrowUpRight, History, Search, SquarePen } from '@nocoo/basalt/icons';
import { ChatInbox } from '@/components/chat/ChatInbox';
import { chatStatusLabel, displayLabel } from '@/lib/labels';
import type { ChatViewModel } from '@/viewmodels/useChatViewModel';

export default function ChatSidebar({ vm, onNavigate }: { vm: ChatViewModel; onNavigate(): void }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-4 px-3 pt-5 pb-3">
        <p className="px-2 text-xs font-medium text-basalt-muted-foreground">Conversations</p>
        <Button
          variant="secondary"
          className="w-full justify-start"
          onClick={() => {
            vm.newChat();
            onNavigate();
          }}
        >
          <SquarePen className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          New chat
        </Button>
        <InputGroup>
          <InputGroup.Addon>
            <Search strokeWidth={1.5} aria-hidden="true" />
          </InputGroup.Addon>
          <InputGroup.Input
            value={vm.search}
            onChange={(event) => vm.setSearch(event.target.value)}
            placeholder="Search chats"
            aria-label="Search conversations"
          />
        </InputGroup>
      </div>
      <ChatInbox
        aria-label="Conversations"
        className="flex-1 px-2"
        activeId={vm.activeConversationId ?? ''}
        onSelect={(id) => {
          vm.selectConversation(id);
          onNavigate();
        }}
        items={vm.conversations.map((item) => ({
          id: item.id,
          title: item.title,
          preview: `${displayLabel(item.agent)} · ${chatStatusLabel(item.status)}`,
        }))}
      />
      {vm.conversations.length === 0 ? (
        <p className="px-5 pb-5 text-xs leading-5 text-basalt-muted-foreground">
          {vm.search ? 'No conversations found.' : 'Your conversations will appear here.'}
        </p>
      ) : null}
      <div className="border-t border-basalt-border/60 p-3">
        <LinkButton href="/sessions" variant="ghost" size="sm" className="w-full justify-between">
          <span className="flex items-center gap-2">
            <History className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            Saved runs
          </span>
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
        </LinkButton>
      </div>
    </div>
  );
}
