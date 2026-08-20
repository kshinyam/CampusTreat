import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import type {
  ReactNode,
} from 'react';

import {
  Appearance,
} from 'react-native';

import type {
  ColorSchemeName,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  getTheme,
} from '../lib/theme';

import type {
  AppTheme,
  ThemeMode,
  ThemePreference,
} from '../lib/theme';


const THEME_STORAGE_KEY =
  'campus-treat-theme';


type ThemeContextValue = {
  preference:
    ThemePreference;

  mode:
    ThemeMode;

  theme:
    AppTheme;

  setThemePreference:
    (
      preference:
        ThemePreference
    ) => Promise<void>;

  isDark:
    boolean;

  ready:
    boolean;
};


const ThemeContext =
  createContext<
    ThemeContextValue | undefined
  >(undefined);


type ThemeProviderProps = {
  children:
    ReactNode;
};


function resolveThemeMode(
  preference:
    ThemePreference,

  systemScheme:
    ColorSchemeName
): ThemeMode {
  if (
    preference ===
    'light'
  ) {
    return 'light';
  }


  if (
    preference ===
    'dark'
  ) {
    return 'dark';
  }


  return systemScheme ===
    'dark'
    ? 'dark'
    : 'light';
}


export function ThemeProvider({
  children,
}: ThemeProviderProps) {
  const [
    preference,
    setPreference,
  ] =
    useState<
      ThemePreference
    >('system');


  const [
    systemScheme,
    setSystemScheme,
  ] =
    useState<
      ColorSchemeName
    >(
      Appearance
        .getColorScheme()
    );


  const [
    ready,
    setReady,
  ] =
    useState(false);


  useEffect(() => {
    async function loadTheme() {
      try {
        const stored =
          await AsyncStorage
            .getItem(
              THEME_STORAGE_KEY
            );


        if (
          stored ===
            'system' ||
          stored ===
            'light' ||
          stored ===
            'dark'
        ) {
          setPreference(
            stored
          );
        }
      } catch (
        error
      ) {
        console.warn(
          'Could not load theme preference:',
          error
        );
      } finally {
        setReady(
          true
        );
      }
    }


    void loadTheme();
  }, []);


  useEffect(() => {
    const subscription =
      Appearance
        .addChangeListener(
          ({
            colorScheme,
          }) => {
            setSystemScheme(
              colorScheme
            );
          }
        );


    return () => {
      subscription
        .remove();
    };
  }, []);


  const mode =
    resolveThemeMode(
      preference,
      systemScheme
    );


  const theme =
    useMemo(
      () =>
        getTheme(
          mode
        ),

      [
        mode,
      ]
    );


  const setThemePreference =
    useCallback(
      async (
        nextPreference:
          ThemePreference
      ) => {
        setPreference(
          nextPreference
        );


        try {
          await AsyncStorage
            .setItem(
              THEME_STORAGE_KEY,
              nextPreference
            );
        } catch (
          error
        ) {
          console.warn(
            'Could not save theme preference:',
            error
          );
        }
      },

      []
    );


  const value =
    useMemo<
      ThemeContextValue
    >(
      () => ({
        preference,

        mode,

        theme,

        setThemePreference,

        isDark:
          mode ===
          'dark',

        ready,
      }),

      [
        preference,
        mode,
        theme,
        setThemePreference,
        ready,
      ]
    );


  return (
    <ThemeContext.Provider
      value={
        value
      }
    >
      {children}
    </ThemeContext.Provider>
  );
}


export function useAppTheme() {
  const context =
    useContext(
      ThemeContext
    );


  if (
    !context
  ) {
    throw new Error(
      'useAppTheme must be used inside ThemeProvider'
    );
  }


  return context;
}