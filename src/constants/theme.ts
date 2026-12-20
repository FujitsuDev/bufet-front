/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Aero = {
  ink: '#0d3d5d',
  muted: '#4b6578',
  blue: '#086ca8',
  field: '#e8f6ff',
  surface: '#f5fcff',
  card: '#f9fcfe',
  rim: '#9dcfeb',
} as const;

export const AeroTones = {
  aqua: {
    halo: ['#9dfbff00', '#75eafa6b', '#a8fff059', '#d2ffef00'],
    shade: ['#2175af52', '#d2faff22', '#b0ffee6a'],
    refraction: ['#ffffff00', '#e7fff5ba', '#86e6f4cd', '#d9c5ffad', '#ffffff00'],
    bevel: ['#46b8e900', '#7ed5ec8e', '#b9f4facf'],
  },
  mint: {
    halo: ['#a9ffe200', '#83ffd18a', '#d7ff964f', '#d0fff800'],
    shade: ['#136a775a', '#d7ffe043', '#b8ee7f8c'],
    refraction: ['#ffffff00', '#eaffcfcb', '#7ce4bcdf', '#caffecd0', '#ffffff00'],
    bevel: ['#57c6a900', '#98e4c690', '#c7ffdbde'],
  },
  sapphire: {
    halo: ['#aaa9ff00', '#aabaff91', '#86cbff79', '#dcf0ff00'],
    shade: ['#23388786', '#b7ccff34', '#84bfff66'],
    refraction: ['#ffffff00', '#dae7ffcf', '#91b5fbe3', '#debeffca', '#ffffff00'],
    bevel: ['#547ded00', '#8caef79b', '#c7d8ffde'],
  },
} as const;

export type AeroTone = keyof typeof AeroTones;

export const AeroField = {
  color: Aero.ink,
  backgroundColor: '#f0fbff',
  borderWidth: 1,
  borderColor: '#659ab9',
  borderBottomColor: '#d8f8ff',
  boxShadow: 'inset 0 3px 7px #236f9f56, inset 0 -2px 4px #b0e8ff, 0 1px 0 #ffffffdf',
} as const;

const aeroColors = {
  text: Aero.ink,
  background: '#cbefff',
  menuBar: Aero.surface,
  backgroundElement: Aero.field,
  backgroundSelected: '#c4e8fb',
  textSecondary: Aero.muted,
} as const;

export const Colors = { light: aeroColors, dark: aeroColors } as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const MaxContentWidth = 800;
export const ButtonAccent = Aero.blue;


export const CafeteriaTitle = { fontSize: 20, lineHeight: 26, color: Aero.ink } as const;

export const TabCardInsets = { paddingLeft: 13, paddingRight: 18 } as const;

export const Shadows = {
  card: { boxShadow: '0 5px 24px 1px rgba(10, 78, 119, 0.14)' },
  header: { boxShadow: '0 5px 22px 1px rgba(10, 78, 119, 0.18)' },
  navigation: { boxShadow: '0 4px 4px rgba(13, 82, 124, 0.24)' },
  navigationSelection: { boxShadow: '0 3px 4px rgba(23, 106, 157, 0.25)' },
  popover: { boxShadow: '0 6px 26px 2px rgba(10, 78, 119, 0.20)' },
} as const;
