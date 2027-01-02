import { LayerCard } from '@nocoo/basalt';
import { Button } from '@nocoo/basalt/components/button';
import { PageHeader } from '@nocoo/basalt/components/page-header';
import useSettingsViewModel from '@/viewmodels/useSettingsViewModel';
import SettingsContent from './SettingsContent';
import SettingsSkeleton from './SettingsSkeleton';

// docs/architecture/06 §7.5 + features/02 §4.4 — Phase 2 Stage C5.
// Page shell: owns the viewmodel + loading/error/ready branch.
// Heading and the Dashboard build row are always rendered — the
// build version is a compile-time constant, orthogonal to the
// healthz probe, so we surface its real value even while the
// daemon health is still loading.

export default function SettingsPage() {
  const vm = useSettingsViewModel();

  return (
    <section className="space-y-6" aria-labelledby="settings-heading">
      <PageHeader
        description="Dashboard version and daemon connection."
        title={<span id="settings-heading">Settings</span>}
      />
      <LayerCard outlined padding="lg" className="max-w-3xl space-y-4">
        <dl className="grid min-w-0 grid-cols-1 gap-2 text-sm sm:grid-cols-[10rem_minmax(0,1fr)]">
          <dt className="text-basalt-muted-foreground">Dashboard build</dt>
          <dd className="min-w-0 break-words font-mono">{vm.version}</dd>
        </dl>
        {vm.status.kind === 'loading' ? (
          <SettingsSkeleton />
        ) : (
          <SettingsContent status={vm.status} />
        )}
        {vm.status.kind === 'error' ||
        (vm.status.kind === 'ready' && !vm.status.daemonReachable) ? (
          <Button variant="outline" size="sm" onClick={vm.refresh}>
            Retry connection
          </Button>
        ) : null}
      </LayerCard>
    </section>
  );
}
