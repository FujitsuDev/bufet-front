import { AeroMist } from '@/components/aero-mist';

export function AeroGlass({ radius = 16 }: { radius?: number }) {
  return <AeroMist radius={radius} drops />;
}
