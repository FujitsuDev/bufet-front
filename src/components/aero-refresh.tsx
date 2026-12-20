import { RefreshControl, type RefreshControlProps } from 'react-native';

import { Aero } from '@/constants/theme';

export function AeroRefresh(props: RefreshControlProps) {
  return <RefreshControl colors={[Aero.blue, '#3ba3c9']} tintColor={Aero.blue}
    progressBackgroundColor="#ecfaff" {...props} />;
}
