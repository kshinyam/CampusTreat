import { useState } from 'react';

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

import { router } from 'expo-router';

import { supabase } from '../lib/supabase';

export default function LoginScreen() {
  const [mode, setMode] =
    useState<'login' | 'signup'>('login');

  const [email, setEmail] = useState('');
  const [username, setUsername] =
    useState('');

  const [password, setPassword] =
    useState('');

  const [confirmPassword, setConfirmPassword] =
    useState('');

  const [loading, setLoading] =
    useState(false);

  function isGMUEmail(value: string) {
    return value
      .trim()
      .toLowerCase()
      .endsWith('@gmu.edu');
  }

  async function signUp() {
    const cleanEmail =
      email.trim().toLowerCase();

    const cleanUsername =
      username.trim();

    if (!cleanEmail) {
      Alert.alert(
        'Email required',
        'Enter your GMU email address.'
      );

      return;
    }

    if (!isGMUEmail(cleanEmail)) {
      Alert.alert(
        'GMU email required',
        'Campus TREAT is currently limited to George Mason University. Please use an @gmu.edu email.'
      );

      return;
    }

    if (!cleanUsername) {
      Alert.alert(
        'Username required',
        'Choose a username.'
      );

      return;
    }

    if (password.length < 6) {
      Alert.alert(
        'Password too short',
        'Your password must be at least 6 characters.'
      );

      return;
    }

    if (password !== confirmPassword) {
      Alert.alert(
        'Passwords do not match',
        'Enter the same password in both fields.'
      );

      return;
    }

    try {
      setLoading(true);

      const {
        data,
        error,
      } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
      });

      if (error) {
        Alert.alert(
          'Could not create account',
          error.message
        );

        return;
      }

      if (!data.user) {
        Alert.alert(
          'Could not create account',
          'Supabase did not return a user.'
        );

        return;
      }

      if (data.session) {
        const { error: profileError } =
          await supabase
            .from('profiles')
            .insert({
              id: data.user.id,
              email: cleanEmail,
              username: cleanUsername,
            });

        if (profileError) {
          Alert.alert(
            'Profile error',
            profileError.message
          );

          return;
        }

        router.replace('/(tabs)');
        return;
      }

      Alert.alert(
        'Check your GMU email',
        'Your account was created. Verify your email, then return here and sign in.'
      );

      setMode('login');
      setPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      Alert.alert(
        'Unexpected error',
        error.message
      );
    } finally {
      setLoading(false);
    }
  }

  async function signIn() {
    const cleanEmail =
      email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      Alert.alert(
        'Missing information',
        'Enter your email and password.'
      );

      return;
    }

    if (!isGMUEmail(cleanEmail)) {
      Alert.alert(
        'GMU email required',
        'Campus TREAT currently requires an @gmu.edu account.'
      );

      return;
    }

    try {
      setLoading(true);

      const {
        data,
        error,
      } =
        await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

      if (error) {
        Alert.alert(
          'Sign in failed',
          error.message
        );

        return;
      }

      if (!data.user) {
        return;
      }

      const {
        data: existingProfile,
        error: profileReadError,
      } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profileReadError) {
        Alert.alert(
          'Profile error',
          profileReadError.message
        );

        return;
      }

      if (!existingProfile) {
        const { error: profileCreateError } =
          await supabase
            .from('profiles')
            .insert({
              id: data.user.id,
              email:
                data.user.email ??
                cleanEmail,
              username:
                cleanEmail.split('@')[0],
            });

        if (profileCreateError) {
          Alert.alert(
            'Profile error',
            profileCreateError.message
          );

          return;
        }
      }

      router.replace('/(tabs)');
    } catch (error: any) {
      Alert.alert(
        'Unexpected error',
        error.message
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={
        Platform.OS === 'ios'
          ? 'padding'
          : undefined
      }
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.logoCircle}>
          <Text style={styles.logo}>
            🎯
          </Text>
        </View>

        <Text style={styles.title}>
          Campus TREAT
        </Text>

        <Text style={styles.subtitle}>
          Turn your goals into progress,
          streaks, and rewards.
        </Text>

        <View style={styles.toggleContainer}>
          <TouchableOpacity
            style={[
              styles.toggleButton,
              mode === 'login' &&
                styles.toggleButtonActive,
            ]}
            onPress={() =>
              setMode('login')
            }
          >
            <Text
              style={[
                styles.toggleText,
                mode === 'login' &&
                  styles.toggleTextActive,
              ]}
            >
              Sign In
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.toggleButton,
              mode === 'signup' &&
                styles.toggleButtonActive,
            ]}
            onPress={() =>
              setMode('signup')
            }
          >
            <Text
              style={[
                styles.toggleText,
                mode === 'signup' &&
                  styles.toggleTextActive,
              ]}
            >
              Create Account
            </Text>
          </TouchableOpacity>
        </View>

        {mode === 'signup' && (
          <>
            <Text style={styles.label}>
              Username
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Patriot123"
              placeholderTextColor="#9CA3AF"
              autoCapitalize="none"
              value={username}
              onChangeText={setUsername}
            />
          </>
        )}

        <Text style={styles.label}>
          GMU Email
        </Text>

        <TextInput
          style={styles.input}
          placeholder="username@gmu.edu"
          placeholderTextColor="#9CA3AF"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />

        <Text style={styles.label}>
          Password
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#9CA3AF"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        {mode === 'signup' && (
          <>
            <Text style={styles.label}>
              Confirm Password
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Confirm password"
              placeholderTextColor="#9CA3AF"
              secureTextEntry
              value={confirmPassword}
              onChangeText={
                setConfirmPassword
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
            mode === 'login'
              ? signIn
              : signUp
          }
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator
              color="#FFFFFF"
            />
          ) : (
            <Text
              style={
                styles.primaryButtonText
              }
            >
              {mode === 'login'
                ? 'Sign In'
                : 'Create GMU Account'}
            </Text>
          )}
        </TouchableOpacity>

        <Text style={styles.schoolNotice}>
          🎓 Currently available to
          George Mason University students.
        </Text>

        <Text style={styles.securityNotice}>
          An @gmu.edu email is required.
          Your exact location will never be
          shown publicly.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F7F8FA',
  },

  content: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 90,
    paddingBottom: 50,
  },

  logoCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#E7F3EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },

  logo: {
    fontSize: 36,
  },

  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#111827',
  },

  subtitle: {
    color: '#6B7280',
    fontSize: 16,
    lineHeight: 23,
    marginTop: 7,
    marginBottom: 28,
  },

  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#E5E7EB',
    padding: 4,
    borderRadius: 14,
    marginBottom: 26,
  },

  toggleButton: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    borderRadius: 11,
  },

  toggleButtonActive: {
    backgroundColor: '#FFFFFF',
  },

  toggleText: {
    color: '#6B7280',
    fontWeight: '600',
  },

  toggleTextActive: {
    color: '#006633',
  },

  label: {
    color: '#374151',
    fontWeight: '600',
    marginBottom: 7,
  },

  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: '#111827',
    fontSize: 16,
    marginBottom: 18,
  },

  primaryButton: {
    backgroundColor: '#006633',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 6,
  },

  disabledButton: {
    opacity: 0.6,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },

  schoolNotice: {
    textAlign: 'center',
    marginTop: 26,
    color: '#006633',
    fontWeight: '600',
  },

  securityNotice: {
    textAlign: 'center',
    marginTop: 10,
    color: '#6B7280',
    fontSize: 13,
    lineHeight: 18,
  },
});