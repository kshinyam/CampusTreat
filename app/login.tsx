import {
  useMemo,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  router,
} from 'expo-router';

import type {
  User,
} from '@supabase/supabase-js';

import {
  supabase,
} from '../lib/supabase';

import {
  useAppTheme,
} from '../context/ThemeContext';

import type {
  AppTheme,
} from '../lib/theme';


export default function LoginScreen() {
  const {
    theme,
  } =
    useAppTheme();


  const styles =
    useMemo(
      () =>
        createStyles(theme),
      [
        theme,
      ]
    );


  const [
    mode,
    setMode,
  ] =
    useState<
      'login' |
      'signup'
    >(
      'login'
    );


  const [
    email,
    setEmail,
  ] =
    useState('');


  const [
    username,
    setUsername,
  ] =
    useState('');


  const [
    password,
    setPassword,
  ] =
    useState('');


  const [
    confirmPassword,
    setConfirmPassword,
  ] =
    useState('');


  const [
    loading,
    setLoading,
  ] =
    useState(false);


  function isGMUEmail(
    value:
      string
  ) {
    return value
      .trim()
      .toLowerCase()
      .endsWith(
        '@gmu.edu'
      );
  }


  async function ensureProfiles(
    user:
      User,

    preferredUsername?:
      string
  ) {
    const cleanEmail =
      user.email
        ?.trim()
        .toLowerCase() ??
      '';


    const {
      data:
        existingProfile,

      error:
        readError,
    } =
      await supabase
        .from(
          'profiles'
        )
        .select(
          `
          id,
          email,
          username,
          university
          `
        )
        .eq(
          'id',
          user.id
        )
        .maybeSingle();


    if (
      readError
    ) {
      throw readError;
    }


    const metadataUsername =
      typeof user
        .user_metadata
        ?.username ===
      'string'
        ? user
            .user_metadata
            .username
            .trim()
        : '';


    const fallbackUsername =
      cleanEmail
        ? cleanEmail
            .split(
              '@'
            )[0]
        : 'Patriot';


    const finalUsername =
      existingProfile
        ?.username
        ?.trim() ||
      preferredUsername
        ?.trim() ||
      metadataUsername ||
      fallbackUsername;


    const finalUniversity =
      existingProfile
        ?.university ||
      'George Mason University';


    if (
      !existingProfile
    ) {
      const {
        error:
          profileCreateError,
      } =
        await supabase
          .from(
            'profiles'
          )
          .insert({
            id:
              user.id,

            email:
              cleanEmail,

            username:
              finalUsername,

            university:
              'George Mason University',

            current_streak:
              0,

            longest_streak:
              0,

            treats_earned:
              0,

            map_visibility:
              'friends',
          });


      if (
        profileCreateError
      ) {
        throw profileCreateError;
      }
    }


    const {
      error:
        publicProfileError,
    } =
      await supabase
        .from(
          'public_profiles'
        )
        .upsert(
          {
            user_id:
              user.id,

            username:
              finalUsername,

            university:
              finalUniversity,

            updated_at:
              new Date()
                .toISOString(),
          },
          {
            onConflict:
              'user_id',
          }
        );


    if (
      publicProfileError
    ) {
      throw publicProfileError;
    }
  }


  async function signUp() {
    const cleanEmail =
      email
        .trim()
        .toLowerCase();


    const cleanUsername =
      username.trim();


    if (
      !cleanEmail
    ) {
      Alert.alert(
        'Email required',
        'Enter your GMU email address.'
      );


      return;
    }


    if (
      !isGMUEmail(
        cleanEmail
      )
    ) {
      Alert.alert(
        'GMU email required',
        'Campus TREAT is currently limited to George Mason University. Please use an @gmu.edu email.'
      );


      return;
    }


    if (
      !cleanUsername
    ) {
      Alert.alert(
        'Username required',
        'Choose a username.'
      );


      return;
    }


    if (
      password.length <
      6
    ) {
      Alert.alert(
        'Password too short',
        'Your password must be at least 6 characters.'
      );


      return;
    }


    if (
      password !==
      confirmPassword
    ) {
      Alert.alert(
        'Passwords do not match',
        'Enter the same password in both fields.'
      );


      return;
    }


    try {
      setLoading(
        true
      );


      const {
        data,
        error,
      } =
        await supabase
          .auth
          .signUp({
            email:
              cleanEmail,

            password,

            options: {
              data: {
                username:
                  cleanUsername,
              },
            },
          });


      if (
        error
      ) {
        Alert.alert(
          'Could not create account',
          error.message
        );


        return;
      }


      if (
        !data.user
      ) {
        Alert.alert(
          'Could not create account',
          'Supabase did not return a user.'
        );


        return;
      }


      /*
        If Supabase immediately
        created a session, create
        the app profiles now.
      */

      if (
        data.session
      ) {
        await ensureProfiles(
          data.user,
          cleanUsername
        );


        router.replace(
          '/(tabs)'
        );


        return;
      }


      /*
        With email confirmation,
        the user is not authenticated
        yet. Username is stored in
        Auth metadata and the profiles
        will be created after sign-in.
      */

      Alert.alert(
        'Check your GMU email',
        'Your account was created. Verify your email, then return here and sign in.'
      );


      setMode(
        'login'
      );


      setPassword(
        ''
      );


      setConfirmPassword(
        ''
      );
    } catch (
      error: any
    ) {
      Alert.alert(
        'Unexpected error',
        error.message
      );
    } finally {
      setLoading(
        false
      );
    }
  }


  async function signIn() {
    const cleanEmail =
      email
        .trim()
        .toLowerCase();


    if (
      !cleanEmail ||
      !password
    ) {
      Alert.alert(
        'Missing information',
        'Enter your email and password.'
      );


      return;
    }


    if (
      !isGMUEmail(
        cleanEmail
      )
    ) {
      Alert.alert(
        'GMU email required',
        'Campus TREAT currently requires an @gmu.edu account.'
      );


      return;
    }


    try {
      setLoading(
        true
      );


      const {
        data,
        error,
      } =
        await supabase
          .auth
          .signInWithPassword({
            email:
              cleanEmail,

            password,
          });


      if (
        error
      ) {
        Alert.alert(
          'Sign in failed',
          error.message
        );


        return;
      }


      if (
        !data.user
      ) {
        return;
      }


      await ensureProfiles(
        data.user
      );


      router.replace(
        '/(tabs)'
      );
    } catch (
      error: any
    ) {
      Alert.alert(
        'Unexpected error',
        error.message
      );
    } finally {
      setLoading(
        false
      );
    }
  }


  return (
    <KeyboardAvoidingView
      style={
        styles.screen
      }
      behavior={
        Platform.OS ===
        'ios'
          ? 'padding'
          : undefined
      }
    >
      <ScrollView
        style={
          styles.scrollView
        }
        contentContainerStyle={
          styles.content
        }
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={
            styles.loginCard
          }
        >
          <View
            style={
              styles.logoCircle
            }
          >
            <Text
              style={
                styles.logo
              }
            >
              CT
            </Text>
          </View>


          <Text
            style={
              styles.eyebrow
            }
          >
            GEORGE MASON UNIVERSITY
          </Text>


          <Text
            style={
              styles.title
            }
          >
            Campus TREAT
          </Text>


          <Text
            style={
              styles.subtitle
            }
          >
            Turn your goals into
            progress, streaks, and
            rewards.
          </Text>


          <View
            style={
              styles.toggleContainer
            }
          >
            <TouchableOpacity
              style={[
                styles.toggleButton,

                mode ===
                  'login' &&
                  styles.toggleButtonActive,
              ]}
              onPress={() =>
                setMode(
                  'login'
                )
              }
            >
              <Text
                style={[
                  styles.toggleText,

                  mode ===
                    'login' &&
                    styles.toggleTextActive,
                ]}
              >
                Sign In
              </Text>
            </TouchableOpacity>


            <TouchableOpacity
              style={[
                styles.toggleButton,

                mode ===
                  'signup' &&
                  styles.toggleButtonActive,
              ]}
              onPress={() =>
                setMode(
                  'signup'
                )
              }
            >
              <Text
                style={[
                  styles.toggleText,

                  mode ===
                    'signup' &&
                    styles.toggleTextActive,
                ]}
              >
                Create Account
              </Text>
            </TouchableOpacity>
          </View>


          {mode ===
            'signup' && (
            <>
              <Text
                style={
                  styles.label
                }
              >
                Username
              </Text>

              <TextInput
                style={
                  styles.input
                }
                placeholder="Patriot123"
                placeholderTextColor={
                  theme.colors.textMuted
                }
                autoCapitalize="none"
                autoCorrect={
                  false
                }
                value={
                  username
                }
                onChangeText={
                  setUsername
                }
                selectionColor={
                  theme.colors.primary
                }
              />
            </>
          )}


          <Text
            style={
              styles.label
            }
          >
            GMU Email
          </Text>


          <TextInput
            style={
              styles.input
            }
            placeholder="username@gmu.edu"
            placeholderTextColor={
              theme.colors.textMuted
            }
            autoCapitalize="none"
            autoCorrect={
              false
            }
            keyboardType="email-address"
            value={
              email
            }
            onChangeText={
              setEmail
            }
            selectionColor={
              theme.colors.primary
            }
          />


          <Text
            style={
              styles.label
            }
          >
            Password
          </Text>


          <TextInput
            style={
              styles.input
            }
            placeholder="Password"
            placeholderTextColor={
              theme.colors.textMuted
            }
            secureTextEntry
            value={
              password
            }
            onChangeText={
              setPassword
            }
            selectionColor={
              theme.colors.primary
            }
          />


          {mode ===
            'signup' && (
            <>
              <Text
                style={
                  styles.label
                }
              >
                Confirm Password
              </Text>

              <TextInput
                style={
                  styles.input
                }
                placeholder="Confirm password"
                placeholderTextColor={
                  theme.colors.textMuted
                }
                secureTextEntry
                value={
                  confirmPassword
                }
                onChangeText={
                  setConfirmPassword
                }
                selectionColor={
                  theme.colors.primary
                }
              />
            </>
          )}


          <TouchableOpacity
            style={[
              styles.primaryButton,

              loading &&
                styles.disabledButton,
            ]}
            onPress={
              mode ===
              'login'
                ? signIn
                : signUp
            }
            disabled={
              loading
            }
          >
            {loading ? (
              <ActivityIndicator
                color={
                  theme.colors.primaryText
                }
              />
            ) : (
              <Text
                style={
                  styles.primaryButtonText
                }
              >
                {mode ===
                'login'
                  ? 'Sign In'
                  : 'Create GMU Account'}
              </Text>
            )}
          </TouchableOpacity>


          <View
            style={
              styles.schoolNotice
            }
          >
            <View
              style={
                styles.schoolBadge
              }
            >
              <Text
                style={
                  styles.schoolBadgeText
                }
              >
                GMU
              </Text>
            </View>


            <Text
              style={
                styles.schoolNoticeText
              }
            >
              Currently available to
              George Mason University
              students.
            </Text>
          </View>


          <View
            style={
              styles.securityNotice
            }
          >
            <View
              style={
                styles.privateBadge
              }
            >
              <Text
                style={
                  styles.privateBadgeText
                }
              >
                PRIVATE
              </Text>
            </View>


            <Text
              style={
                styles.securityText
              }
            >
              An @gmu.edu email is
              required. Your exact
              location will never be
              shown publicly.
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}


function createStyles(
  theme:
    AppTheme
) {
  return StyleSheet.create({
    screen: {
      flex:
        1,

      backgroundColor:
        theme.colors.background,
    },


    scrollView: {
      flex:
        1,

      backgroundColor:
        theme.colors.background,
    },


    content: {
      flexGrow:
        1,

      width:
        '100%',

      maxWidth:
        600,

      alignSelf:
        'center',

      justifyContent:
        'center',

      padding:
        24,

      paddingTop:
        70,

      paddingBottom:
        50,
    },


    loginCard: {
      backgroundColor:
        theme.colors.surface,

      borderRadius:
        24,

      padding:
        28,

      borderWidth:
        1,

      borderColor:
        theme.colors.border,
    },


    logoCircle: {
      width:
        70,

      height:
        70,

      borderRadius:
        35,

      backgroundColor:
        theme.colors.primary,

      alignItems:
        'center',

      justifyContent:
        'center',

      marginBottom:
        18,
    },


    logo: {
      color:
        theme.colors.primaryText,

      fontSize:
        21,

      fontWeight:
        '800',

      letterSpacing:
        0.5,
    },


    eyebrow: {
      color:
        theme.colors.primary,

      fontSize:
        9,

      fontWeight:
        '800',

      letterSpacing:
        1.1,

      marginBottom:
        5,
    },


    title: {
      fontSize:
        32,

      fontWeight:
        '700',

      color:
        theme.colors.text,
    },


    subtitle: {
      color:
        theme.colors.textMuted,

      fontSize:
        16,

      lineHeight:
        23,

      marginTop:
        7,

      marginBottom:
        28,
    },


    toggleContainer: {
      flexDirection:
        'row',

      backgroundColor:
        theme.colors.surfaceSecondary,

      padding:
        4,

      borderRadius:
        14,

      marginBottom:
        26,

      borderWidth:
        1,

      borderColor:
        theme.colors.border,
    },


    toggleButton: {
      flex:
        1,

      paddingVertical:
        11,

      paddingHorizontal:
        6,

      alignItems:
        'center',

      borderRadius:
        11,
    },


    toggleButtonActive: {
      backgroundColor:
        theme.colors.surfaceElevated,

      borderWidth:
        1,

      borderColor:
        theme.colors.borderStrong,
    },


    toggleText: {
      color:
        theme.colors.textMuted,

      fontWeight:
        '600',

      fontSize:
        13,
    },


    toggleTextActive: {
      color:
        theme.colors.primary,

      fontWeight:
        '700',
    },


    label: {
      color:
        theme.colors.textSecondary,

      fontWeight:
        '600',

      marginBottom:
        7,
    },


    input: {
      backgroundColor:
        theme.colors.inputBackground,

      borderWidth:
        1,

      borderColor:
        theme.colors.borderStrong,

      borderRadius:
        14,

      paddingHorizontal:
        16,

      paddingVertical:
        14,

      color:
        theme.colors.text,

      fontSize:
        16,

      marginBottom:
        18,
    },


    primaryButton: {
      backgroundColor:
        theme.colors.primary,

      paddingVertical:
        16,

      borderRadius:
        14,

      alignItems:
        'center',

      marginTop:
        6,
    },


    disabledButton: {
      opacity:
        0.6,
    },


    primaryButtonText: {
      color:
        theme.colors.primaryText,

      fontSize:
        16,

      fontWeight:
        '700',
    },


    schoolNotice: {
      backgroundColor:
        theme.colors.primarySoft,

      borderRadius:
        14,

      padding:
        13,

      marginTop:
        24,

      flexDirection:
        'row',

      alignItems:
        'center',

      borderWidth:
        1,

      borderColor:
        theme.colors.primarySoftText,
    },


    schoolBadge: {
      backgroundColor:
        theme.colors.primary,

      borderRadius:
        8,

      paddingHorizontal:
        9,

      paddingVertical:
        6,

      marginRight:
        10,
    },


    schoolBadgeText: {
      color:
        theme.colors.primaryText,

      fontSize:
        9,

      fontWeight:
        '800',

      letterSpacing:
        0.5,
    },


    schoolNoticeText: {
      flex:
        1,

      color:
        theme.colors.primarySoftText,

      fontSize:
        13,

      fontWeight:
        '600',

      lineHeight:
        18,
    },


    securityNotice: {
      flexDirection:
        'row',

      alignItems:
        'center',

      marginTop:
        10,

      padding:
        12,

      backgroundColor:
        theme.colors.surfaceSecondary,

      borderRadius:
        14,

      borderWidth:
        1,

      borderColor:
        theme.colors.border,
    },


    privateBadge: {
      borderWidth:
        1,

      borderColor:
        theme.colors.borderStrong,

      borderRadius:
        7,

      paddingHorizontal:
        7,

      paddingVertical:
        5,

      marginRight:
        10,
    },


    privateBadgeText: {
      color:
        theme.colors.textSecondary,

      fontSize:
        8,

      fontWeight:
        '800',

      letterSpacing:
        0.5,
    },


    securityText: {
      flex:
        1,

      color:
        theme.colors.textMuted,

      fontSize:
        12,

      lineHeight:
        18,
    },
  });
}