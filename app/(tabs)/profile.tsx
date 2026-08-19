import {
  useCallback,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  router,
  useFocusEffect,
} from 'expo-router';

import { supabase } from '../../lib/supabase';

type Profile = {
  id: string;
  email: string;
  username: string | null;
  university: string;
  current_streak: number;
  longest_streak: number;
  treats_earned: number;
  map_visibility: string;
  last_streak_date: string | null;
};

export default function ProfileScreen() {
  const [
    profile,
    setProfile,
  ] =
    useState<Profile | null>(
      null
    );

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [])
  );

  async function loadProfile() {
    try {
      const {
        data: { user },
        error: userError,
      } =
        await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        router.replace('/login');
        return;
      }

      const {
        data:
          existingProfile,

        error:
          profileError,
      } =
        await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();

      if (profileError) {
        throw profileError;
      }

      if (existingProfile) {
        setProfile(
          existingProfile
        );

        return;
      }

      const email =
        user.email ?? '';

      const username =
        email
          ? email.split('@')[0]
          : 'Patriot';

      const {
        data:
          createdProfile,

        error:
          createError,
      } =
        await supabase
          .from('profiles')
          .insert({
            id: user.id,

            email,

            username,

            university:
              'George Mason University',

            current_streak: 0,

            longest_streak: 0,

            treats_earned: 0,

            map_visibility:
              'friends',
          })
          .select()
          .single();

      if (createError) {
        throw createError;
      }

      setProfile(
        createdProfile
      );
    } catch (error: any) {
      Alert.alert(
        'Could not load profile',
        error.message
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  async function refresh() {
    setRefreshing(true);

    await loadProfile();
  }

  async function signOut() {
    const {
      error,
    } =
      await supabase.auth.signOut();

    if (error) {
      Alert.alert(
        'Sign out failed',
        error.message
      );

      return;
    }

    router.replace('/login');
  }

  if (loading) {
    return (
      <View
        style={
          styles.loadingContainer
        }
      >
        <ActivityIndicator
          size="large"
          color="#006633"
        />

        <Text
          style={
            styles.loadingText
          }
        >
          Loading profile...
        </Text>
      </View>
    );
  }

  if (!profile) {
    return (
      <View
        style={
          styles.loadingContainer
        }
      >
        <Text
          style={
            styles.errorTitle
          }
        >
          Profile unavailable
        </Text>

        <TouchableOpacity
          style={
            styles.retryButton
          }
          onPress={
            loadProfile
          }
        >
          <Text
            style={
              styles.retryText
            }
          >
            Try Again
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const displayName =
    profile.username ||
    profile.email.split('@')[0];

  const firstLetter =
    displayName
      .charAt(0)
      .toUpperCase();

  return (
    <ScrollView
      style={
        styles.container
      }
      contentContainerStyle={
        styles.content
      }
      refreshControl={
        <RefreshControl
          refreshing={
            refreshing
          }
          onRefresh={refresh}
        />
      }
    >
      <View
        style={
          styles.avatar
        }
      >
        <Text
          style={
            styles.avatarText
          }
        >
          {firstLetter}
        </Text>
      </View>

      <Text
        style={styles.name}
      >
        {displayName}
      </Text>

      <Text
        style={styles.email}
      >
        {profile.email}
      </Text>

      <Text
        style={
          styles.school
        }
      >
        🎓 {profile.university}
      </Text>

      <View
        style={styles.stats}
      >
        <View
          style={styles.stat}
        >
          <Text
            style={
              styles.statNumber
            }
          >
            🔥{' '}
            {
              profile.current_streak
            }
          </Text>

          <Text
            style={
              styles.statLabel
            }
          >
            Day streak
          </Text>
        </View>

        <View
          style={styles.stat}
        >
          <Text
            style={
              styles.statNumber
            }
          >
            🏆{' '}
            {
              profile.longest_streak
            }
          </Text>

          <Text
            style={
              styles.statLabel
            }
          >
            Best streak
          </Text>
        </View>

        <View
          style={styles.stat}
        >
          <Text
            style={
              styles.statNumber
            }
          >
            🎁{' '}
            {
              profile.treats_earned
            }
          </Text>

          <Text
            style={
              styles.statLabel
            }
          >
            Treats
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.option}
      >
        <Text
          style={
            styles.optionText
          }
        >
          📅 Connect Calendar
        </Text>

        <Text
          style={
            styles.optionSubtext
          }
        >
          Import classes and
          deadlines
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.option}
      >
        <Text
          style={
            styles.optionText
          }
        >
          🔒 Privacy & Map
          Visibility
        </Text>

        <Text
          style={
            styles.optionSubtext
          }
        >
          Currently:{' '}
          {
            profile.map_visibility
          }
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.option}
      >
        <Text
          style={
            styles.optionText
          }
        >
          🎓 George Mason
          University
        </Text>

        <Text
          style={
            styles.optionSubtext
          }
        >
          Fairfax Campus
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.option}
      >
        <Text
          style={
            styles.optionText
          }
        >
          ⚙️ Settings
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={
          styles.signOutButton
        }
        onPress={signOut}
      >
        <Text
          style={
            styles.signOutText
          }
        >
          Sign Out
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles =
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor:
        '#F7F8FA',
    },

    content: {
      padding: 20,
      paddingTop: 80,
      paddingBottom: 50,
      alignItems: 'center',
    },

    loadingContainer: {
      flex: 1,
      backgroundColor:
        '#F7F8FA',
      justifyContent:
        'center',
      alignItems: 'center',
      padding: 24,
    },

    loadingText: {
      marginTop: 12,
      color: '#6B7280',
    },

    errorTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: '#111827',
      marginBottom: 16,
    },

    retryButton: {
      backgroundColor:
        '#006633',
      borderRadius: 12,
      paddingVertical: 12,
      paddingHorizontal: 20,
    },

    retryText: {
      color: '#FFFFFF',
      fontWeight: '700',
    },

    avatar: {
      height: 90,
      width: 90,
      borderRadius: 45,
      backgroundColor:
        '#006633',
      justifyContent:
        'center',
      alignItems: 'center',
    },

    avatarText: {
      color: '#FFFFFF',
      fontSize: 36,
      fontWeight: '700',
    },

    name: {
      fontSize: 24,
      fontWeight: '700',
      marginTop: 14,
      color: '#111827',
    },

    email: {
      color: '#6B7280',
      marginTop: 4,
    },

    school: {
      color: '#006633',
      fontWeight: '600',
      marginTop: 8,
      marginBottom: 26,
    },

    stats: {
      width: '100%',
      flexDirection: 'row',
      justifyContent:
        'space-between',
      backgroundColor:
        '#FFFFFF',
      borderRadius: 18,
      padding: 18,
      marginBottom: 26,
    },

    stat: {
      flex: 1,
      alignItems: 'center',
    },

    statNumber: {
      fontSize: 18,
      fontWeight: '700',
      color: '#111827',
    },

    statLabel: {
      color: '#6B7280',
      marginTop: 5,
      fontSize: 12,
    },

    option: {
      width: '100%',
      backgroundColor:
        '#FFFFFF',
      borderRadius: 14,
      padding: 17,
      marginBottom: 10,
    },

    optionText: {
      fontSize: 16,
      color: '#111827',
      fontWeight: '600',
    },

    optionSubtext: {
      color: '#6B7280',
      fontSize: 13,
      marginTop: 5,
    },

    signOutButton: {
      width: '100%',
      borderWidth: 1,
      borderColor:
        '#DC2626',
      borderRadius: 14,
      padding: 16,
      alignItems: 'center',
      marginTop: 18,
    },

    signOutText: {
      color: '#DC2626',
      fontSize: 16,
      fontWeight: '700',
    },
  });