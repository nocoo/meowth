import { LinkProvider, Toaster, TooltipProvider } from '@nocoo/basalt';
import { AccentProvider } from '@nocoo/basalt/providers/accent';
import { ThemeProvider } from '@nocoo/basalt/providers/theme';
import { type AnchorHTMLAttributes, forwardRef, type ReactNode } from 'react';
import { Link } from 'react-router';
import { THEME_STORAGE_KEY } from '@/lib/theme-init';

export const MEOWTH_ACCENT = {
  primary: { light: '217 91% 60%', dark: '217 91% 65%' },
} as const;

export interface AppLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href: string;
}

export const AppLink = forwardRef<HTMLAnchorElement, AppLinkProps>(function AppLink(
  { href, children, ...props },
  ref,
) {
  if (/^(https?:|mailto:|tel:)/.test(href)) {
    return (
      <a ref={ref} href={href} {...props}>
        {children}
      </a>
    );
  }
  return (
    <Link ref={ref} to={href} {...props}>
      {children}
    </Link>
  );
});

export function BasaltRouteProviders({ children }: { children: ReactNode }) {
  return <LinkProvider render={AppLink}>{children}</LinkProvider>;
}

export function BasaltProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider defaultTheme="system" storageKey={THEME_STORAGE_KEY}>
      <AccentProvider defaultAccent="primary" persist={false} paletteOverrides={MEOWTH_ACCENT}>
        <TooltipProvider>
          <Toaster />
          {children}
        </TooltipProvider>
      </AccentProvider>
    </ThemeProvider>
  );
}
