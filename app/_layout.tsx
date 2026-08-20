import {
  useEffect,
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

import type {
  Session,
} from '@supabase/supabase-js';

import {
  supabase,
} from '../lib/supabase';


export default function RootLayout() {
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
    if (loading) {
      return;
    }


    const isOnLogin =
      segments[0] ===
      'login';


    /*
      Every route except login
      requires authentication.

      This now protects:
      - tabs
      - treat-moment
    */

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


  if (loading) {
    return (
      <View
        style={
          styles.loading
        }
      >
        <ActivityIndicator
          size="large"
          color="#006633"
        />
      </View>
    );
  }


  return (
    <Stack
      screenOptions={{
        headerShown:
          false,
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
    </Stack>
  );
}


const styles =
  StyleSheet.create({
    loading: {
      flex: 1,

      alignItems:
        'center',

      justifyContent:
        'center',

      backgroundColor:
        '#F7F8FA',
    },
  });