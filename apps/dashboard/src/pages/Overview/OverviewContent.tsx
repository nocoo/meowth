import { Badge, LayerCard } from '@nocoo/basalt';
import { LinkButton } from '@nocoo/basalt/components/button';
import { SectionRule } from '@nocoo/basalt/components/section-rule';
import { StatCard, StatGrid } from '@nocoo/basalt/components/stat-card';
import {
  Activity,
  ArrowUpRight,
  Bot,
  KeyRound,
  ListTree,
  MessageSquare,
} from '@nocoo/basalt/icons';
import { Link } from 'react-router';
import SessionStatusBadge from '@/components/SessionStatusBadge';
import { displayLabel } from '@/lib/labels';
import type { OverviewData } from '@/viewmodels/useOverviewViewModel';

export interface OverviewContentProps {
  data: OverviewData;
}

export default function OverviewContent({ data }: OverviewContentProps) {
  const { health, tokens, sessions, agents } = data;
  const installed = agents.filter((agent) => agent.installed).length;
  const reachable = health?.ok === true;

  return (
    <div className="space-y-6">
      <StatGrid columns={4}>
        <StatCard
          title="Daemon"
          icon={<Activity strokeWidth={1.5} aria-hidden="true" />}
          subtitle="Local service connection"
          status={
            <Badge tone={reachable ? 'success' : 'warning'} dot>
              {reachable ? 'Reachable' : 'Unknown'}
            </Badge>
          }
        />
        <StatCard
          title="Tokens"
          icon={<KeyRound strokeWidth={1.5} aria-hidden="true" />}
          value={tokens.length}
          subtitle="Access credentials"
        />
        <StatCard
          title="Recent sessions"
          icon={<ListTree strokeWidth={1.5} aria-hidden="true" />}
          value={sessions.length}
          subtitle="Most recent agent runs"
        />
        <StatCard
          title="Agents installed"
          icon={<Bot strokeWidth={1.5} aria-hidden="true" />}
          value={`${installed} / ${agents.length}`}
          subtitle="Local coding backends"
        />
      </StatGrid>

      <div className="grid min-w-0 grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="min-w-0 space-y-3" aria-label="Recent activity">
          <SectionRule
            title="Recent activity"
            actions={
              <LinkButton href="/sessions" variant="ghost" size="sm">
                View sessions
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </LinkButton>
            }
          />
          <LayerCard padding="none" outlined>
            {sessions.length === 0 ? (
              <LayerCard.Empty
                icon={<ListTree className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />}
                title="No sessions yet"
                description="Start a conversation with a local agent to see activity here."
                action={
                  <LinkButton href="/chat" variant="outline" size="sm">
                    <MessageSquare className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    Open chat
                  </LinkButton>
                }
              />
            ) : (
              <ul className="divide-y divide-basalt-border/60">
                {sessions.slice(0, 5).map((session) => (
                  <li key={session.id}>
                    <Link
                      to={`/sessions/${session.id}`}
                      className="basalt-focus basalt-focus-inset flex min-w-0 items-center gap-3 p-4 transition-colors hover:bg-basalt-hover"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-basalt-widget bg-basalt-accent text-basalt-muted-foreground">
                        <MessageSquare className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {session.thread_name || `${displayLabel(session.backend_type)} session`}
                        </p>
                        <p className="mt-1 truncate text-xs text-basalt-muted-foreground">
                          {displayLabel(session.backend_type)}
                          {session.model ? ` · ${session.model}` : ''}
                        </p>
                      </div>
                      <SessionStatusBadge status={session.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </LayerCard>
        </section>

        <section className="min-w-0 space-y-3" aria-label="Agent availability">
          <SectionRule
            title="Agent availability"
            actions={
              <LinkButton href="/agents" variant="ghost" size="sm">
                View agents
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </LinkButton>
            }
          />
          <LayerCard padding="none" outlined>
            {agents.length === 0 ? (
              <LayerCard.Empty title="No backends reported." />
            ) : (
              <ul className="divide-y divide-basalt-border/60">
                {agents.map((agent) => (
                  <li key={agent.type} className="flex min-w-0 items-center gap-3 px-4 py-3">
                    <Bot
                      className="h-4 w-4 shrink-0 text-basalt-muted-foreground"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {displayLabel(agent.type)}
                    </span>
                    <Badge
                      tone={agent.installed ? 'success' : 'neutral'}
                      variant={agent.installed ? 'soft' : 'outline'}
                      dot
                    >
                      {agent.installed ? 'Installed' : 'Not installed'}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </LayerCard>
        </section>
      </div>
    </div>
  );
}
