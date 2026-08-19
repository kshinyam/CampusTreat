import { useState } from 'react';

import {
    Alert,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

import { router } from 'expo-router';

import { supabase } from '../lib/supabase';

export default function DevLoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function signUp() {
    if (!email.trim() || !password.trim()) {
      Alert.alert(
        'Missing information',
        'Enter both an email and password.'
      );

      return;
    }

    try {
      setLoading(true);

      const { error } =
        await supabase.auth.signUp({
          email: email.trim(),
          password,
        });

      if (error) {
        Alert.alert('Sign up error', error.message);
        return;
      }

      Alert.alert(
        'Account created',
        'Check your email if Supabase requires confirmation, then sign in.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function signIn() {
    if (!email.trim() || !password.trim()) {
      Alert.alert(
        'Missing information',
        'Enter both an email and password.'
      );

      return;
    }

    try {
      setLoading(true);

      const { error } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (error) {
        Alert.alert('Login error', error.message);
        return;
      }

      router.replace('/(tabs)/goals');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Campus TREAT
      </Text>

      <Text style={styles.subtitle}>
        Temporary development login
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#9CA3AF"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor="#9CA3AF"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity
        style={styles.primaryButton}
        onPress={signIn}
        disabled={loading}
      >
        <Text style={styles.primaryButtonText}>
          {loading ? 'Please wait...' : 'Sign In'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={signUp}
        disabled={loading}
      >
        <Text style={styles.secondaryButtonText}>
          Create Test Account
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F8FA',
    padding: 24,
    justifyContent: 'center',
  },

  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },

  subtitle: {
    color: '#6B7280',
    fontSize: 16,
    marginBottom: 30,
  },

  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#111827',
    marginBottom: 14,
  },

  primaryButton: {
    backgroundColor: '#006633',
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },

  secondaryButton: {
    borderWidth: 1,
    borderColor: '#006633',
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 12,
  },

  secondaryButtonText: {
    color: '#006633',
    fontSize: 16,
    fontWeight: '700',
  },
});