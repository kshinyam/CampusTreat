export type ThemeMode =
  | 'light'
  | 'dark';


export type ThemePreference =
  | 'system'
  | 'light'
  | 'dark';


export type AppTheme = {
  mode: ThemeMode;

  colors: {
    background: string;

    surface: string;

    surfaceSecondary: string;

    surfaceElevated: string;

    text: string;

    textSecondary: string;

    textMuted: string;

    border: string;

    borderStrong: string;

    primary: string;

    primaryText: string;

    primarySoft: string;

    primarySoftText: string;

    hero: string;

    heroText: string;

    heroSubtext: string;

    success: string;

    successSoft: string;

    warning: string;

    warningSoft: string;

    danger: string;

    dangerSoft: string;

    inputBackground: string;

    overlay: string;

    tabBar: string;

    mapContainer: string;
  };
};


export const lightTheme:
  AppTheme = {
  mode: 'light',

  colors: {
    background:
      '#F4F7F5',

    surface:
      '#FFFFFF',

    surfaceSecondary:
      '#F7F8FA',

    surfaceElevated:
      '#FFFFFF',

    text:
      '#111827',

    textSecondary:
      '#4B5563',

    textMuted:
      '#6B7280',

    border:
      '#E5E7EB',

    borderStrong:
      '#D1D5DB',

    primary:
      '#006633',

    primaryText:
      '#FFFFFF',

    primarySoft:
      '#E7F3EB',

    primarySoftText:
      '#006633',

    hero:
      '#006633',

    heroText:
      '#FFFFFF',

    heroSubtext:
      '#D9EFE1',

    success:
      '#15803D',

    successSoft:
      '#DCFCE7',

    warning:
      '#B45309',

    warningSoft:
      '#FEF3C7',

    danger:
      '#DC2626',

    dangerSoft:
      '#FEE2E2',

    inputBackground:
      '#FFFFFF',

    overlay:
      'rgba(0, 0, 0, 0.35)',

    tabBar:
      '#FFFFFF',

    mapContainer:
      '#E5E7EB',
  },
};


export const darkTheme:
  AppTheme = {
  mode: 'dark',

  colors: {
    background:
      '#0D1110',

    surface:
      '#161C19',

    surfaceSecondary:
      '#1D2521',

    surfaceElevated:
      '#202923',

    text:
      '#F5F7F6',

    textSecondary:
      '#C3CBC6',

    textMuted:
      '#929D97',

    border:
      '#29332E',

    borderStrong:
      '#3A4740',

    primary:
      '#4DBA7A',

    primaryText:
      '#07150D',

    primarySoft:
      '#173524',

    primarySoftText:
      '#74D69C',

    hero:
      '#14301F',

    heroText:
      '#F5F7F6',

    heroSubtext:
      '#B7DCC5',

    success:
      '#4ADE80',

    successSoft:
      '#153823',

    warning:
      '#FBBF24',

    warningSoft:
      '#3A2E13',

    danger:
      '#F87171',

    dangerSoft:
      '#3A1C1C',

    inputBackground:
      '#1D2521',

    overlay:
      'rgba(0, 0, 0, 0.65)',

    tabBar:
      '#121815',

    mapContainer:
      '#171D1A',
  },
};


export function getTheme(
  mode: ThemeMode
): AppTheme {
  return mode ===
    'dark'
    ? darkTheme
    : lightTheme;
}