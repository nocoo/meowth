import {
  Avatar,
  AvatarFallback,
  Sidebar as BasaltSidebar,
  SidebarBrand,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  SidebarNav,
  SidebarToggle,
  SidebarUser,
} from '@nocoo/basalt';
import { useLocation, useNavigate } from 'react-router';
import BrandMark from '@/components/BrandMark';
import { isItemActive, NAV_GROUPS } from '@/lib/navigation';
import { APP_VERSION } from '@/lib/version';

export interface SidebarProps {
  mobile?: boolean;
  onDismiss?: () => void;
}

function SidebarUserAvatar() {
  return (
    <Avatar>
      <AvatarFallback>M</AvatarFallback>
    </Avatar>
  );
}

function SidebarBody({ mobile, onDismiss }: { mobile: boolean; onDismiss?: () => void }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  return (
    <>
      <SidebarHeader>
        <SidebarBrand
          logo={<BrandMark size={24} alt="Meowth" />}
          name="Meowth"
          version={`v${APP_VERSION}`}
          action={
            mobile ? (
              <SidebarToggle
                mode="dismiss"
                dismissLabel="Close navigation"
                {...(onDismiss ? { onDismiss } : {})}
              />
            ) : (
              <SidebarToggle />
            )
          }
        />
      </SidebarHeader>

      <SidebarNav aria-label="Pages">
        {NAV_GROUPS.map((group) => (
          <SidebarGroup key={group.label} label={group.label}>
            {group.items.map((item) => (
              <SidebarItem
                key={item.to}
                icon={
                  <item.Icon className="h-4 w-4 shrink-0" aria-hidden="true" strokeWidth={1.5} />
                }
                label={item.label}
                active={isItemActive(item, pathname)}
                onClick={() => navigate(item.to)}
              />
            ))}
          </SidebarGroup>
        ))}
      </SidebarNav>

      <SidebarFooter>
        <SidebarUser
          name="Meowth"
          email="Local daemon"
          avatar={<SidebarUserAvatar />}
          tooltip="Meowth"
        />
      </SidebarFooter>
    </>
  );
}

export function Sidebar({ mobile = false, onDismiss }: SidebarProps) {
  return (
    <BasaltSidebar aria-label="Primary navigation" resizable={false}>
      <SidebarBody mobile={mobile} {...(onDismiss ? { onDismiss } : {})} />
    </BasaltSidebar>
  );
}
