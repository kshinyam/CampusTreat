import {
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  ActivityIndicator,
  StyleSheet,
  View,
} from 'react-native';

import {
  Stack,
  useRouter,
  useSegments,
} from 'expo-router';

import {
  StatusBar,
} from 'expo-status-bar';

import type {
  Session,
} from '@supabase/supabase-js';

import {
  supabase,
} from '../lib/supabase';

import {
  ThemeProvider,
  useAppTheme,
} from '../context/ThemeContext';

import type {
  AppTheme,
} from '../lib/theme';


export default function RootLayout() {
  return (
    <ThemeProvider>
      <RootLayoutContent />
    </ThemeProvider>
  );
}


function RootLayoutContent() {
  const [
    session,
    setSession,
  ] =
    useState<
      Session | null
    >(null);


  const [
    loading,
    setLoading,
  ] =
    useState(true);


  const router =
    useRouter();


  const segments =
    useSegments();


  const {
    theme,
    isDark,
  } =
    useAppTheme();


  const styles =
    useMemo(
      () =>
        createStyles(
          theme
        ),

      [
        theme,
      ]
    );


  useEffect(() => {
    supabase
      .auth
      .getSession()
      .then(
        ({
          data,
        }) => {
          setSession(
            data.session
          );


          setLoading(
            false
          );
        }
      );


    const {
      data: {
        subscription,
      },
    } =
      supabase
        .auth
        .onAuthStateChange(
          (
            _event,
            currentSession
          ) => {
            setSession(
              currentSession
            );
          }
        );


    return () => {
      subscription
        .unsubscribe();
    };
  }, []);


  useEffect(() => {
    if (
      loading
    ) {
      return;
    }


    const isOnLogin =
      segments[0] ===
      'login';


    if (
      !session &&
      !isOnLogin
    ) {
      router.replace(
        '/login'
      );


      return;
    }


    if (
      session &&
      isOnLogin
    ) {
      router.replace(
        '/(tabs)'
      );
    }
  }, [
    session,
    loading,
    segments,
    router,
  ]);


  if (
    loading
  ) {
    return (
      <>
        <StatusBar
          style={
            isDark
              ? 'light'
              : 'dark'
          }
        />

        <View
          style={
            styles.loading
          }
        >
          <ActivityIndicator
            size="large"
            color={
              theme.colors.primary
            }
          />
        </View>
      </>
    );
  }


  return (
    <>
      <StatusBar
        style={
          isDark
            ? 'light'
            : 'dark'
        }
      />

      <Stack
        screenOptions={{
          headerShown:
            false,

          contentStyle: {
            backgroundColor:
              theme.colors
                .background,
          },
        }}
      >
        <Stack.Screen
          name="login"
        />

        <Stack.Screen
          name="(tabs)"
        />

        <Stack.Screen
          name="treat-moment"
          options={{
            presentation:
              'modal',
          }}
        />

        <Stack.Screen
          name="notifications"
          options={{
            presentation:
              'modal',
          }}
        />
      </Stack>
    </>
  );
}


function createStyles(
  theme:
    AppTheme
) {
  return StyleSheet.create({
    loading: {
      flex: 1,

      alignItems:
        'center',

      justifyContent:
        'center',

      backgroundColor:
        theme.colors
          .background,
    },
  });
}