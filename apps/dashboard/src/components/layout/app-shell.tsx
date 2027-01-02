import { ContentIsland, SidebarDrawer, SidebarProvider, ThemeToggle } from '@nocoo/basalt';
import { AppHeader, AppHeaderMenuButton, ProjectLinks } from '@nocoo/basalt/components/app-header';
import {
  AppMain,
  AppSkipLink,
  AppShell as BasaltAppShell,
} from '@nocoo/basalt/components/app-shell';
import { useEffect, useId, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { activeNavItem } from '@/lib/navigation';
import { MobileNavProvider, useMobileNav } from './mobile-nav-context';
import { Sidebar } from './sidebar';

function AppShellInner() {
  const { mobileOpen, setMobileOpen } = useMobileNav();
  const { pathname } = useLocation();
  const current = activeNavItem(pathname);
  const isChat = pathname === '/chat';
  const menuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const drawerId = useId();

  // biome-ignore lint/correctness/useExhaustiveDependencies: pathname change is the trigger; setMobileOpen identity is stable
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, setMobileOpen]);

  return (
    <BasaltAppShell layout={isChat ? 'workspace' : 'responsive'}>
      <AppSkipLink>Skip to main content</AppSkipLink>
      <div className="hidden shrink-0 md:flex">
        <Sidebar />
      </div>

      <SidebarDrawer
        id={drawerId}
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        returnFocusRef={menuTriggerRef}
        title="Navigation"
        description="Browse Meowth pages"
      >
        <Sidebar mobile onDismiss={() => setMobileOpen(false)} />
      </SidebarDrawer>

      <AppMain>
        <AppHeader
          leading={
            <AppHeaderMenuButton
              ref={menuTriggerRef}
              className="md:hidden"
              aria-controls={drawerId}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
            />
          }
          breadcrumbs={[{ href: '/', label: 'Meowth' }]}
          title={current?.label}
          titleAs={isChat ? 'h1' : 'span'}
          actions={
            <>
              <ProjectLinks github="nocoo/meowth" hexly="meowth" name="Meowth" />
              <ThemeToggle />
            </>
          }
        />
        <ContentIsland className={isChat ? 'flex flex-col p-0 md:p-0 lg:px-0' : undefined}>
          <Outlet />
        </ContentIsland>
      </AppMain>
    </BasaltAppShell>
  );
}

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <SidebarProvider collapsed={collapsed} onCollapsedChange={setCollapsed}>
      <MobileNavProvider>
        <AppShellInner />
      </MobileNavProvider>
    </SidebarProvider>
  );
}
