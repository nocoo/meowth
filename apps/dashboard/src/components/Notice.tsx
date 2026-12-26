import { Banner, type BannerProps } from '@nocoo/basalt/components/banner';

export type NoticeVariant = 'info' | 'success' | 'warning' | 'destructive';

const VARIANT_TO_TONE: Record<NoticeVariant, NonNullable<BannerProps['tone']>> = {
  info: 'info',
  success: 'success',
  warning: 'warning',
  destructive: 'danger',
};

export interface NoticeProps extends Omit<BannerProps, 'tone' | 'title' | 'description'> {
  variant?: NoticeVariant;
}

function Notice({ variant = 'info', role = 'status', ...props }: NoticeProps) {
  return <Banner tone={VARIANT_TO_TONE[variant]} role={role} data-slot="notice" {...props} />;
}

export { Notice };
