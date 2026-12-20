import { AeroIconButton } from '@/components/aero-icon-button';
import type { ComponentProps } from 'react';

import { TabPageHeader } from '@/components/tab-page-header';
import { MaxContentWidth } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';

export function AdminPageHeader({ title, icon }: Pick<ComponentProps<typeof TabPageHeader>, 'title' | 'icon'>) {
  const { logout } = useAuth();
  return <TabPageHeader title={title} icon={icon} tone="sapphire" maxWidth={MaxContentWidth} action={
    <AeroIconButton icon="log-out-outline" label="Выйти" onPress={logout} hitSlop={8} />
  } />;
}
