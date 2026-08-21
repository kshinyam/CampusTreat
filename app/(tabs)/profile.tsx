import {
  useCallback,
  useMemo,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  router,
  useFocusEffect,
} from 'expo-router';

import DateTimePicker from '@react-native-community/datetimepicker';

import type {
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';

import {
  supabase,
} from '../../lib/supabase';

import {
  cancelGoalDeadlineRemindersAsync,
  requestGoalReminderPermissionAsync,
  scheduleTestGoalReminderAsync,
  syncGoalDeadlineRemindersAsync,
} from '../../lib/goal-reminders';

import {
  useAppTheme,
} from '../../context/ThemeContext';

import type {
  AppTheme,
  ThemePreference,
} from '../../lib/theme';


type Profile = {
  id: string;

  email: string;

  username:
    | string
    | null;

  university: string;

  current_streak: number;

  longest_streak: number;

  treats_earned: number;

  map_visibility: string;

  last_streak_date:
    | string
    | null;

  deadline_reminders_enabled:
    boolean;

  deadline_reminder_hour:
    number;

  deadline_reminder_minute:
    number;
};


const THEME_OPTIONS: {
  value:
    ThemePreference;

  label:
    string;

  description:
    string;
}[] = [
  {
    value:
      'system',

    label:
      'System',

    description:
      'Follow your device or browser appearance.',
  },

  {
    value:
      'light',

    label:
      'Light',

    description:
      'Always use the light Campus TREAT theme.',
  },

  {
    value:
      'dark',

    label:
      'Dark',

    description:
      'Always use the dark Campus TREAT theme.',
  },
];


export default function ProfileScreen() {
  const {
    theme,
    isDark,
    preference,
    setThemePreference,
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


  const [
    profile,
    setProfile,
  ] =
    useState<
      Profile | null
    >(null);


  const [
    loading,
    setLoading,
  ] =
    useState(true);


  const [
    refreshing,
    setRefreshing,
  ] =
    useState(false);


  const [
    editingUsername,
    setEditingUsername,
  ] =
    useState(false);


  const [
    usernameDraft,
    setUsernameDraft,
  ] =
    useState('');


  const [
    savingUsername,
    setSavingUsername,
  ] =
    useState(false);


  const [
    signingOut,
    setSigningOut,
  ] =
    useState(false);


  const [
    deletingAccount,
    setDeletingAccount,
  ] =
    useState(false);


  const [
    savingReminders,
    setSavingReminders,
  ] =
    useState(false);


  const [
    showTimePicker,
    setShowTimePicker,
  ] =
    useState(false);


  const [
    reminderHour,
    setReminderHour,
  ] =
    useState(9);


  const [
    reminderMinute,
    setReminderMinute,
  ] =
    useState(0);


  const [
    reminderTimeChanged,
    setReminderTimeChanged,
  ] =
    useState(false);


  const [
    testingReminder,
    setTestingReminder,
  ] =
    useState(false);


  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [])
  );


  async function loadProfile() {
    try {
      const {
        data: {
          user,
        },

        error:
          userError,
      } =
        await supabase
          .auth
          .getUser();


      if (
        userError
      ) {
        throw userError;
      }


      if (
        !user
      ) {
        router.replace(
          '/login'
        );


        return;
      }


      const {
        data,
        error,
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
            university,
            current_streak,
            longest_streak,
            treats_earned,
            map_visibility,
            last_streak_date,
            deadline_reminders_enabled,
            deadline_reminder_hour,
            deadline_reminder_minute
            `
          )
          .eq(
            'id',
            user.id
          )
          .maybeSingle();


      if (
        error
      ) {
        throw error;
      }


      if (
        !data
      ) {
        const email =
          user.email
            ?.trim()
            .toLowerCase() ??
          '';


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
          metadataUsername ||
          email.split(
            '@'
          )[0] ||
          'Patriot';


        const {
          data:
            createdProfile,

          error:
            createError,
        } =
          await supabase
            .from(
              'profiles'
            )
            .insert({
              id:
                user.id,

              email,

              username:
                fallbackUsername,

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

              deadline_reminders_enabled:
                false,

              deadline_reminder_hour:
                9,

              deadline_reminder_minute:
                0,
            })
            .select(
              `
              id,
              email,
              username,
              university,
              current_streak,
              longest_streak,
              treats_earned,
              map_visibility,
              last_streak_date,
              deadline_reminders_enabled,
              deadline_reminder_hour,
              deadline_reminder_minute
              `
            )
            .single();


        if (
          createError
        ) {
          throw createError;
        }


        setProfile(
          createdProfile
        );


        setUsernameDraft(
          createdProfile
            .username ??
          ''
        );


        setReminderHour(
          createdProfile
            .deadline_reminder_hour
        );


        setReminderMinute(
          createdProfile
            .deadline_reminder_minute
        );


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
                  fallbackUsername,

                university:
                  'George Mason University',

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
          console.warn(
            'Could not create public profile:',
            publicProfileError.message
          );
        }


        return;
      }


      setProfile(
        data
      );


      setUsernameDraft(
        data.username ??
        ''
      );


      setReminderHour(
        data
          .deadline_reminder_hour
      );


      setReminderMinute(
        data
          .deadline_reminder_minute
      );


      setReminderTimeChanged(
        false
      );
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not load profile',

        error.message
      );
    } finally {
      setLoading(
        false
      );


      setRefreshing(
        false
      );
    }
  }


  async function refreshProfile() {
    setRefreshing(
      true
    );


    await loadProfile();
  }


  function startEditingUsername() {
    if (
      !profile
    ) {
      return;
    }


    setUsernameDraft(
      profile.username ??
      ''
    );


    setEditingUsername(
      true
    );
  }


  function cancelEditingUsername() {
    setUsernameDraft(
      profile?.username ??
      ''
    );


    setEditingUsername(
      false
    );
  }


  function validateUsername(
    value: string
  ) {
    const trimmed =
      value.trim();


    if (
      trimmed.length <
        3 ||
      trimmed.length >
        20
    ) {
      return (
        'Username must be between ' +
        '3 and 20 characters.'
      );
    }


    if (
      !/^[A-Za-z0-9_]+$/.test(
        trimmed
      )
    ) {
      return (
        'Use only letters, ' +
        'numbers, and underscores.'
      );
    }


    return null;
  }


  async function saveUsername() {
    const newUsername =
      usernameDraft.trim();


    const validationError =
      validateUsername(
        newUsername
      );


    if (
      validationError
    ) {
      Alert.alert(
        'Invalid username',

        validationError
      );


      return;
    }


    if (
      newUsername
        .toLowerCase() ===
      (
        profile?.username ??
        ''
      ).toLowerCase()
    ) {
      setEditingUsername(
        false
      );


      return;
    }


    try {
      setSavingUsername(
        true
      );


      const {
        data,
        error,
      } =
        await supabase
          .rpc(
            'set_my_username',

            {
              p_username:
                newUsername,
            }
          );


      if (
        error
      ) {
        if (
          error.code ===
            '23505' ||
          error.message
            .toLowerCase()
            .includes(
              'already taken'
            )
        ) {
          Alert.alert(
            'Username unavailable',

            `@${newUsername} is already taken.`
          );


          return;
        }


        throw error;
      }


      const savedUsername =
        data ??
        newUsername;


      setProfile(
        (
          current
        ) =>
          current
            ? {
                ...current,

                username:
                  savedUsername,
              }
            : current
      );


      setUsernameDraft(
        savedUsername
      );


      setEditingUsername(
        false
      );


      Alert.alert(
        'Username updated',

        `Your public username is now @${savedUsername}.`
      );
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not update username',

        error.message
      );
    } finally {
      setSavingUsername(
        false
      );
    }
  }


  function formatReminderTime(
    hour: number,

    minute: number
  ) {
    const date =
      new Date();


    date.setHours(
      hour,
      minute,
      0,
      0
    );


    return date
      .toLocaleTimeString(
        'en-US',

        {
          hour:
            'numeric',

          minute:
            '2-digit',
        }
      );
  }


  function getReminderPickerDate() {
    const date =
      new Date();


    date.setHours(
      reminderHour,
      reminderMinute,
      0,
      0
    );


    return date;
  }


  async function toggleDeadlineReminders(
    enabled: boolean
  ) {
    if (
      !profile
    ) {
      return;
    }


    try {
      setSavingReminders(
        true
      );


      if (
        enabled
      ) {
        const permissionGranted =
          await requestGoalReminderPermissionAsync();


        if (
          !permissionGranted
        ) {
          Alert.alert(
            'Notifications not allowed',

            'Enable notifications for Campus TREAT in your phone settings to use deadline reminders.'
          );


          return;
        }
      }


      const {
        error,
      } =
        await supabase
          .from(
            'profiles'
          )
          .update({
            deadline_reminders_enabled:
              enabled,
          })
          .eq(
            'id',
            profile.id
          );


      if (
        error
      ) {
        throw error;
      }


      setProfile(
        (
          current
        ) =>
          current
            ? {
                ...current,

                deadline_reminders_enabled:
                  enabled,
              }
            : current
      );


      if (
        enabled
      ) {
        const result =
          await syncGoalDeadlineRemindersAsync();


        Alert.alert(
          'Deadline reminders enabled',

          result.scheduled ===
          0
            ? 'Reminders are enabled. No future deadline reminders need to be scheduled right now.'
            : `${result.scheduled} upcoming reminder${
                result.scheduled ===
                1
                  ? ''
                  : 's'
              } scheduled.`
        );
      } else {
        await cancelGoalDeadlineRemindersAsync();


        Alert.alert(
          'Deadline reminders off',

          'Campus TREAT deadline reminders have been cancelled.'
        );
      }
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not update reminders',

        error.message
      );
    } finally {
      setSavingReminders(
        false
      );
    }
  }


  function changeReminderTime(
    event:
      DateTimePickerEvent,

    selectedDate?:
      Date
  ) {
    if (
      Platform.OS ===
      'android'
    ) {
      setShowTimePicker(
        false
      );
    }


    if (
      event.type ===
        'dismissed' ||
      !selectedDate
    ) {
      return;
    }


    setReminderHour(
      selectedDate
        .getHours()
    );


    setReminderMinute(
      selectedDate
        .getMinutes()
    );


    setReminderTimeChanged(
      true
    );
  }


  function adjustWebReminderTime(
    minutesToAdd:
      number
  ) {
    const minutesInDay =
      24 * 60;


    const currentMinutes =
      (
        reminderHour *
        60
      ) +
      reminderMinute;


    const nextMinutes =
      (
        currentMinutes +
        minutesToAdd +
        minutesInDay
      ) %
      minutesInDay;


    setReminderHour(
      Math.floor(
        nextMinutes /
        60
      )
    );


    setReminderMinute(
      nextMinutes %
      60
    );


    setReminderTimeChanged(
      true
    );
  }


  async function saveReminderTime() {
    if (
      !profile
    ) {
      return;
    }


    try {
      setSavingReminders(
        true
      );


      const {
        error,
      } =
        await supabase
          .from(
            'profiles'
          )
          .update({
            deadline_reminder_hour:
              reminderHour,

            deadline_reminder_minute:
              reminderMinute,
          })
          .eq(
            'id',
            profile.id
          );


      if (
        error
      ) {
        throw error;
      }


      setProfile(
        (
          current
        ) =>
          current
            ? {
                ...current,

                deadline_reminder_hour:
                  reminderHour,

                deadline_reminder_minute:
                  reminderMinute,
              }
            : current
      );


      setReminderTimeChanged(
        false
      );


      if (
        profile
          .deadline_reminders_enabled
      ) {
        const result =
          await syncGoalDeadlineRemindersAsync();


        Alert.alert(
          'Reminder time updated',

          `${result.scheduled} upcoming reminder${
            result.scheduled ===
            1
              ? ''
              : 's'
          } rescheduled for ${formatReminderTime(
            reminderHour,
            reminderMinute
          )}.`
        );
      } else {
        Alert.alert(
          'Reminder time saved',

          `Future reminders will use ${formatReminderTime(
            reminderHour,
            reminderMinute
          )}.`
        );
      }
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not save reminder time',

        error.message
      );
    } finally {
      setSavingReminders(
        false
      );
    }
  }


  async function testReminder() {
    try {
      setTestingReminder(
        true
      );


      const scheduled =
        await scheduleTestGoalReminderAsync();


      if (
        !scheduled
      ) {
        Alert.alert(
          'Notifications not allowed',

          'Enable notifications for Campus TREAT in your phone settings first.'
        );


        return;
      }


      Alert.alert(
        'Test scheduled',

        'A Campus TREAT notification should appear in about 5 seconds.'
      );
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not test reminder',

        error.message
      );
    } finally {
      setTestingReminder(
        false
      );
    }
  }


  async function completeDeleteAccount() {
    try {
      setDeletingAccount(
        true
      );


      const {
        data: {
          user,
        },

        error:
          userError,
      } =
        await supabase
          .auth
          .getUser();


      if (
        userError
      ) {
        throw userError;
      }


      if (
        !user
      ) {
        router.replace(
          '/login'
        );


        return;
      }


      const {
        data:
          momentImages,

        error:
          imageListError,
      } =
        await supabase
          .from(
            'treat_moments'
          )
          .select(
            'image_path'
          )
          .eq(
            'user_id',
            user.id
          );


      if (
        imageListError
      ) {
        throw imageListError;
      }


      const imagePaths =
        (
          momentImages ??
          []
        )
          .map(
            (
              moment
            ) =>
              moment.image_path
          )
          .filter(
            (
              imagePath
            ): imagePath is string =>
              typeof imagePath ===
                'string' &&
              imagePath.length >
                0
          );


      if (
        imagePaths.length >
        0
      ) {
        const {
          error:
            storageError,
        } =
          await supabase
            .storage
            .from(
              'treat-moments'
            )
            .remove(
              imagePaths
            );


        if (
          storageError
        ) {
          throw new Error(
            `Could not remove your TREAT images: ${storageError.message}`
          );
        }
      }


      if (
        Platform.OS !==
        'web'
      ) {
        try {
          await cancelGoalDeadlineRemindersAsync();
        } catch (
          reminderError
        ) {
          console.warn(
            'Could not cancel goal reminders before account deletion:',
            reminderError
          );
        }
      }


      const {
        error:
          deleteError,
      } =
        await supabase
          .rpc(
            'delete_my_account'
          );


      if (
        deleteError
      ) {
        throw deleteError;
      }


      try {
        await supabase
          .auth
          .signOut();
      } catch (
        signOutError
      ) {
        console.warn(
          'Account was deleted, but local sign-out cleanup reported an error:',
          signOutError
        );
      }


      router.replace(
        '/login'
      );
    } catch (
      error: any
    ) {
      const message =
        error?.message ??
        'Could not delete your account.';


      if (
        Platform.OS ===
          'web' &&
        typeof window !==
          'undefined'
      ) {
        window.alert(
          `Could not delete account\n\n${message}`
        );
      } else {
        Alert.alert(
          'Could not delete account',

          message
        );
      }
    } finally {
      setDeletingAccount(
        false
      );
    }
  }


  function deleteAccount() {
    const message =
      'Permanently delete your Campus TREAT account, goals, tasks, check-ins, TREAT Moments, reactions, encouragements, and friendships? This cannot be undone.';


    if (
      Platform.OS ===
      'web'
    ) {
      const confirmed =
        typeof window ===
        'undefined'
          ? false
          : window.confirm(
              message
            );


      if (
        confirmed
      ) {
        void completeDeleteAccount();
      }


      return;
    }


    Alert.alert(
      'Delete Account',

      message,

      [
        {
          text:
            'Cancel',

          style:
            'cancel',
        },

        {
          text:
            'Delete Account',

          style:
            'destructive',

          onPress:
            () => {
              void completeDeleteAccount();
            },
        },
      ]
    );
  }


  async function completeSignOut() {
    try {
      setSigningOut(
        true
      );


      /*
        Goal deadline reminders are
        native local notifications.

        Do not call the native
        notification cleanup path on
        web, because unsupported web
        notification behavior should
        never block authentication.
      */

      if (
        Platform.OS !==
        'web'
      ) {
        try {
          await cancelGoalDeadlineRemindersAsync();
        } catch (
          reminderError
        ) {
          console.warn(
            'Could not cancel goal reminders before sign out:',
            reminderError
          );
        }
      }


      const {
        error,
      } =
        await supabase
          .auth
          .signOut();


      if (
        error
      ) {
        throw error;
      }


      router.replace(
        '/login'
      );
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not sign out',

        error.message
      );
    } finally {
      setSigningOut(
        false
      );
    }
  }


  function signOut() {
    /*
      React Native Alert button
      callbacks are not reliable on
      web. Use the browser's native
      confirmation dialog instead.
    */

    if (
      Platform.OS ===
      'web'
    ) {
      const confirmed =
        typeof window ===
        'undefined'
          ? true
          : window.confirm(
              'Are you sure you want to sign out?'
            );


      if (
        confirmed
      ) {
        void completeSignOut();
      }


      return;
    }


    Alert.alert(
      'Sign Out',

      'Are you sure you want to sign out?',

      [
        {
          text:
            'Cancel',

          style:
            'cancel',
        },

        {
          text:
            'Sign Out',

          style:
            'destructive',

          onPress:
            () => {
              void completeSignOut();
            },
        },
      ]
    );
  }


  if (
    loading
  ) {
    return (
      <View
        style={
          styles.loadingContainer
        }
      >
        <ActivityIndicator
          size="large"
          color={
            theme.colors.primary
          }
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


  if (
    !profile
  ) {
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
              styles.retryButtonText
            }
          >
            Retry
          </Text>
        </TouchableOpacity>
      </View>
    );
  }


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
          onRefresh={
            refreshProfile
          }
          tintColor={
            theme.colors.primary
          }
          colors={[
            theme.colors.primary,
          ]}
        />
      }
    >
      <Text
        style={
          styles.title
        }
      >
        Profile
      </Text>


      <Text
        style={
          styles.subtitle
        }
      >
        Your Campus TREAT
        identity and progress.
      </Text>


      <View
        style={
          styles.identityCard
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
            {(
              profile.username ??
              'P'
            )
              .charAt(0)
              .toUpperCase()}
          </Text>
        </View>


        <View
          style={
            styles.identityInfo
          }
        >
          <Text
            style={
              styles.displayUsername
            }
          >
            @
            {profile.username ??
              'Patriot'}
          </Text>

          <Text
            style={
              styles.university
            }
          >
            {
              profile.university
            }
          </Text>
        </View>
      </View>


      <View
        style={
          styles.section
        }
      >
        <Text
          style={
            styles.sectionTitle
          }
        >
          Appearance
        </Text>


        <View
          style={
            styles.card
          }
        >
          {THEME_OPTIONS.map(
            (
              option,
              index
            ) => {
              const selected =
                preference ===
                option.value;


              return (
                <TouchableOpacity
                  key={
                    option.value
                  }
                  style={[
                    styles.themeRow,

                    index >
                      0 &&
                      styles.themeRowBorder,

                    selected &&
                      styles.themeRowSelected,
                  ]}
                  onPress={() =>
                    void setThemePreference(
                      option.value
                    )
                  }
                  accessibilityRole="radio"
                  accessibilityState={{
                    checked:
                      selected,
                  }}
                >
                  <View
                    style={
                      styles.themeTextArea
                    }
                  >
                    <Text
                      style={
                        styles.themeLabel
                      }
                    >
                      {
                        option.label
                      }
                    </Text>

                    <Text
                      style={
                        styles.themeDescription
                      }
                    >
                      {
                        option.description
                      }
                    </Text>
                  </View>


                  <View
                    style={[
                      styles.themeRadio,

                      selected &&
                        styles.themeRadioSelected,
                    ]}
                  >
                    {selected && (
                      <View
                        style={
                          styles.themeRadioDot
                        }
                      />
                    )}
                  </View>
                </TouchableOpacity>
              );
            }
          )}
        </View>


        <Text
          style={
            styles.appearanceNote
          }
        >
          Current appearance:{' '}
          {isDark
            ? 'Dark'
            : 'Light'}
        </Text>
      </View>


      <View
        style={
          styles.section
        }
      >
        <Text
          style={
            styles.sectionTitle
          }
        >
          Public Identity
        </Text>


        <View
          style={
            styles.card
          }
        >
          <Text
            style={
              styles.fieldLabel
            }
          >
            Username
          </Text>


          {editingUsername ? (
            <>
              <TextInput
                style={
                  styles.usernameInput
                }
                value={
                  usernameDraft
                }
                onChangeText={
                  setUsernameDraft
                }
                autoCapitalize="none"
                autoCorrect={
                  false
                }
                maxLength={
                  20
                }
                placeholder="Patriot123"
                placeholderTextColor={
                  theme.colors.textMuted
                }
              />


              <Text
                style={
                  styles.usernameHelp
                }
              >
                3-20 characters.
                Letters, numbers,
                and underscores only.
              </Text>


              <View
                style={
                  styles.editButtons
                }
              >
                <TouchableOpacity
                  style={
                    styles.cancelButton
                  }
                  onPress={
                    cancelEditingUsername
                  }
                  disabled={
                    savingUsername
                  }
                >
                  <Text
                    style={
                      styles.cancelButtonText
                    }
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>


                <TouchableOpacity
                  style={
                    styles.saveButton
                  }
                  onPress={
                    saveUsername
                  }
                  disabled={
                    savingUsername
                  }
                >
                  {savingUsername ? (
                    <ActivityIndicator
                      size="small"
                      color={
                        theme.colors
                          .primaryText
                      }
                    />
                  ) : (
                    <Text
                      style={
                        styles.saveButtonText
                      }
                    >
                      Save
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <View
              style={
                styles.fieldRow
              }
            >
              <Text
                style={
                  styles.fieldValue
                }
              >
                @
                {profile.username ??
                  'Patriot'}
              </Text>


              <TouchableOpacity
                onPress={
                  startEditingUsername
                }
              >
                <Text
                  style={
                    styles.editText
                  }
                >
                  Edit
                </Text>
              </TouchableOpacity>
            </View>
          )}


          <View
            style={
              styles.divider
            }
          />


          <Text
            style={
              styles.fieldLabel
            }
          >
            GMU Email
          </Text>

          <Text
            style={
              styles.fieldValue
            }
          >
            {
              profile.email
            }
          </Text>


          <Text
            style={
              styles.privateNotice
            }
          >
            Your email is private
            and is not displayed in
            the social feed.
          </Text>
        </View>
      </View>


      <View
        style={
          styles.section
        }
      >
        <Text
          style={
            styles.sectionTitle
          }
        >
          Your Progress
        </Text>


        <View
          style={
            styles.statsRow
          }
        >
          <View
            style={
              styles.statCard
            }
          >
            <Text
              style={
                styles.statTag
              }
            >
              STREAK
            </Text>

            <Text
              style={
                styles.statNumber
              }
            >
              {
                profile.current_streak
              }
            </Text>

            <Text
              style={
                styles.statLabel
              }
            >
              Current
              Streak
            </Text>
          </View>


          <View
            style={
              styles.statCard
            }
          >
            <Text
              style={
                styles.statTag
              }
            >
              BEST
            </Text>

            <Text
              style={
                styles.statNumber
              }
            >
              {
                profile.longest_streak
              }
            </Text>

            <Text
              style={
                styles.statLabel
              }
            >
              Best
              Streak
            </Text>
          </View>


          <View
            style={
              styles.statCard
            }
          >
            <Text
              style={
                styles.statTag
              }
            >
              TREAT
            </Text>

            <Text
              style={
                styles.statNumber
              }
            >
              {
                profile.treats_earned
              }
            </Text>

            <Text
              style={
                styles.statLabel
              }
            >
              TREATs
              Earned
            </Text>
          </View>
        </View>
      </View>


      <View
        style={
          styles.section
        }
      >
        <Text
          style={
            styles.sectionTitle
          }
        >
          Deadline Reminders
        </Text>


        <View
          style={
            styles.card
          }
        >
          <View
            style={
              styles.reminderToggleRow
            }
          >
            <View
              style={
                styles.reminderToggleText
              }
            >
              <Text
                style={
                  styles.reminderTitle
                }
              >
                Goal reminders
              </Text>

              <Text
                style={
                  styles.reminderDescription
                }
              >
                Remind me the day
                before and the day
                a goal is due.
              </Text>
            </View>


            {savingReminders ? (
              <ActivityIndicator
                color={
                  theme.colors.primary
                }
              />
            ) : (
              <Switch
                value={
                  profile
                    .deadline_reminders_enabled
                }
                onValueChange={
                  toggleDeadlineReminders
                }
                trackColor={{
                  false:
                    theme.colors
                      .borderStrong,

                  true:
                    theme.colors
                      .primary,
                }}
              />
            )}
          </View>


          <View
            style={
              styles.divider
            }
          />


          <Text
            style={
              styles.fieldLabel
            }
          >
            Reminder time
          </Text>


          <TouchableOpacity
            style={
              styles.timeButton
            }
            onPress={() =>
              setShowTimePicker(
                !showTimePicker
              )
            }
          >
            <Text
              style={
                styles.timeButtonText
              }
            >
              {
                formatReminderTime(
                  reminderHour,
                  reminderMinute
                )
              }
            </Text>

            <Text
              style={
                styles.editText
              }
            >
              Change
            </Text>
          </TouchableOpacity>


          {showTimePicker && (
            <View
              style={
                styles.timePickerContainer
              }
            >
              {Platform.OS ===
              'web' ? (
                <View
                  style={
                    styles.webTimeEditor
                  }
                >
                  <Text
                    style={
                      styles.webTimeValue
                    }
                  >
                    {
                      formatReminderTime(
                        reminderHour,
                        reminderMinute
                      )
                    }
                  </Text>


                  <Text
                    style={
                      styles.webTimeHelp
                    }
                  >
                    Adjust the reminder
                    time.
                  </Text>


                  <View
                    style={
                      styles.webTimeRow
                    }
                  >
                    <TouchableOpacity
                      style={
                        styles.webTimeAdjustButton
                      }
                      onPress={() =>
                        adjustWebReminderTime(
                          -60
                        )
                      }
                    >
                      <Text
                        style={
                          styles.webTimeAdjustText
                        }
                      >
                        - 1 hour
                      </Text>
                    </TouchableOpacity>


                    <TouchableOpacity
                      style={
                        styles.webTimeAdjustButton
                      }
                      onPress={() =>
                        adjustWebReminderTime(
                          60
                        )
                      }
                    >
                      <Text
                        style={
                          styles.webTimeAdjustText
                        }
                      >
                        + 1 hour
                      </Text>
                    </TouchableOpacity>
                  </View>


                  <View
                    style={
                      styles.webTimeRow
                    }
                  >
                    <TouchableOpacity
                      style={
                        styles.webTimeAdjustButton
                      }
                      onPress={() =>
                        adjustWebReminderTime(
                          -5
                        )
                      }
                    >
                      <Text
                        style={
                          styles.webTimeAdjustText
                        }
                      >
                        - 5 min
                      </Text>
                    </TouchableOpacity>


                    <TouchableOpacity
                      style={
                        styles.webTimeAdjustButton
                      }
                      onPress={() =>
                        adjustWebReminderTime(
                          5
                        )
                      }
                    >
                      <Text
                        style={
                          styles.webTimeAdjustText
                        }
                      >
                        + 5 min
                      </Text>
                    </TouchableOpacity>
                  </View>


                  <TouchableOpacity
                    style={
                      styles.webTimeDoneButton
                    }
                    onPress={() =>
                      setShowTimePicker(
                        false
                      )
                    }
                  >
                    <Text
                      style={
                        styles.webTimeDoneText
                      }
                    >
                      Done
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <DateTimePicker
                  value={
                    getReminderPickerDate()
                  }
                  mode="time"
                  display={
                    Platform.OS ===
                    'ios'
                      ? 'spinner'
                      : 'default'
                  }
                  onChange={
                    changeReminderTime
                  }
                  themeVariant={
                    isDark
                      ? 'dark'
                      : 'light'
                  }
                  textColor={
                    theme.colors.text
                  }
                />
              )}
            </View>
          )}


          {reminderTimeChanged && (
            <TouchableOpacity
              style={
                styles.saveReminderButton
              }
              onPress={
                saveReminderTime
              }
              disabled={
                savingReminders
              }
            >
              {savingReminders ? (
                <ActivityIndicator
                  color={
                    theme.colors
                      .primaryText
                  }
                />
              ) : (
                <Text
                  style={
                    styles.saveReminderButtonText
                  }
                >
                  Save Reminder Time
                </Text>
              )}
            </TouchableOpacity>
          )}


          <Text
            style={
              styles.reminderExample
            }
          >
            Example: A goal due
            Tuesday will remind you
            Monday and Tuesday at{' '}
            {
              formatReminderTime(
                reminderHour,
                reminderMinute
              )
            }.
          </Text>


          <TouchableOpacity
            style={
              styles.testReminderButton
            }
            onPress={
              testReminder
            }
            disabled={
              testingReminder
            }
          >
            {testingReminder ? (
              <ActivityIndicator
                color={
                  theme.colors.primary
                }
              />
            ) : (
              <Text
                style={
                  styles.testReminderText
                }
              >
                Send Test Reminder
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>


      <View
        style={
          styles.section
        }
      >
        <Text
          style={
            styles.sectionTitle
          }
        >
          Social
        </Text>


        <TouchableOpacity
          style={
            styles.menuCard
          }
          onPress={() =>
            router.push(
              '/notifications'
            )
          }
        >
          <View>
            <Text
              style={
                styles.menuTitle
              }
            >
              Notifications
            </Text>

            <Text
              style={
                styles.menuSubtitle
              }
            >
              View friend
              encouragements.
            </Text>
          </View>

          <Text
            style={
              styles.chevron
            }
          >
            &gt;
          </Text>
        </TouchableOpacity>


        <TouchableOpacity
          style={
            styles.menuCard
          }
          onPress={() =>
            router.push(
              '/(tabs)/friends'
            )
          }
        >
          <View>
            <Text
              style={
                styles.menuTitle
              }
            >
              Friends
            </Text>

            <Text
              style={
                styles.menuSubtitle
              }
            >
              Find students and
              manage friendships.
            </Text>
          </View>

          <Text
            style={
              styles.chevron
            }
          >
            &gt;
          </Text>
        </TouchableOpacity>
      </View>


      <View
        style={
          styles.privacyCard
        }
      >
        <Text
          style={
            styles.privacyTitle
          }
        >
          Campus Privacy
        </Text>

        <Text
          style={
            styles.privacyText
          }
        >
          Campus check-ins use
          selected buildings rather
          than your precise GPS
          location. While checked in,
          signed-in students can see
          your public username and
          selected building. Exact GPS
          coordinates are never
          shared.
        </Text>
      </View>


      <View
        style={
          styles.dangerCard
        }
      >
        <Text
          style={
            styles.dangerTitle
          }
        >
          Delete account
        </Text>

        <Text
          style={
            styles.dangerText
          }
        >
          Permanently remove your
          Campus TREAT account,
          goals, tasks, check-ins,
          TREAT Moments, reactions,
          encouragements, and
          friendships. This cannot
          be undone.
        </Text>

        <TouchableOpacity
          style={[
            styles.deleteAccountButton,

            deletingAccount &&
              styles.deleteAccountButtonDisabled,
          ]}
          onPress={
            deleteAccount
          }
          disabled={
            deletingAccount ||
            signingOut
          }
        >
          {deletingAccount ? (
            <ActivityIndicator
              color={
                theme.colors.danger
              }
            />
          ) : (
            <Text
              style={
                styles.deleteAccountText
              }
            >
              Delete Account
            </Text>
          )}
        </TouchableOpacity>
      </View>


      <TouchableOpacity
        style={
          styles.signOutButton
        }
        onPress={
          signOut
        }
        disabled={
          signingOut ||
          deletingAccount
        }
      >
        {signingOut ? (
          <ActivityIndicator
            color={
              theme.colors.danger
            }
          />
        ) : (
          <Text
            style={
              styles.signOutText
            }
          >
            Sign Out
          </Text>
        )}
      </TouchableOpacity>


      <Text
        style={
          styles.versionText
        }
      >
        Campus TREAT - GMU
      </Text>
    </ScrollView>
  );
}


function createStyles(
  theme:
    AppTheme
) {
  return StyleSheet.create({
    container: {
      flex: 1,

      backgroundColor:
        theme.colors
          .background,
    },


    content: {
      padding: 20,

      paddingTop: 70,

      paddingBottom: 50,
    },


    loadingContainer: {
      flex: 1,

      alignItems:
        'center',

      justifyContent:
        'center',

      backgroundColor:
        theme.colors
          .background,

      padding: 24,
    },


    loadingText: {
      color:
        theme.colors
          .textMuted,

      marginTop: 12,
    },


    errorTitle: {
      color:
        theme.colors.text,

      fontSize: 20,

      fontWeight:
        '700',
    },


    retryButton: {
      backgroundColor:
        theme.colors.primary,

      borderRadius: 12,

      paddingHorizontal: 22,

      paddingVertical: 12,

      marginTop: 15,
    },


    retryButtonText: {
      color:
        theme.colors
          .primaryText,

      fontWeight:
        '700',
    },


    title: {
      fontSize: 30,

      fontWeight:
        '700',

      color:
        theme.colors.text,
    },


    subtitle: {
      color:
        theme.colors
          .textMuted,

      marginTop: 5,

      marginBottom: 23,
    },


    identityCard: {
      backgroundColor:
        theme.colors.hero,

      borderRadius: 20,

      padding: 20,

      flexDirection:
        'row',

      alignItems:
        'center',

      marginBottom: 28,

      borderWidth:
        theme.mode ===
        'dark'
          ? 1
          : 0,

      borderColor:
        theme.colors.border,
    },


    avatar: {
      width: 62,

      height: 62,

      borderRadius: 31,

      backgroundColor:
        theme.colors.surface,

      alignItems:
        'center',

      justifyContent:
        'center',

      marginRight: 15,
    },


    avatarText: {
      color:
        theme.colors.primary,

      fontSize: 25,

      fontWeight:
        '700',
    },


    identityInfo: {
      flex: 1,
    },


    displayUsername: {
      color:
        theme.colors.heroText,

      fontSize: 21,

      fontWeight:
        '700',
    },


    university: {
      color:
        theme.colors
          .heroSubtext,

      marginTop: 4,

      fontSize: 13,
    },


    section: {
      marginBottom: 27,
    },


    sectionTitle: {
      fontSize: 19,

      fontWeight:
        '700',

      color:
        theme.colors.text,

      marginBottom: 11,
    },


    card: {
      backgroundColor:
        theme.colors.surface,

      borderRadius: 17,

      padding: 17,

      borderWidth: 1,

      borderColor:
        theme.colors.border,
    },


    themeRow: {
      minHeight: 66,

      flexDirection:
        'row',

      alignItems:
        'center',

      justifyContent:
        'space-between',

      paddingVertical: 11,

      paddingHorizontal: 4,

      borderRadius: 12,
    },


    themeRowBorder: {
      borderTopWidth: 1,

      borderTopColor:
        theme.colors.border,
    },


    themeRowSelected: {
      backgroundColor:
        theme.colors
          .primarySoft,

      paddingHorizontal: 12,
    },


    themeTextArea: {
      flex: 1,

      paddingRight: 16,
    },


    themeLabel: {
      color:
        theme.colors.text,

      fontSize: 15,

      fontWeight:
        '700',
    },


    themeDescription: {
      color:
        theme.colors
          .textMuted,

      fontSize: 12,

      lineHeight: 17,

      marginTop: 3,
    },


    themeRadio: {
      width: 22,

      height: 22,

      borderRadius: 11,

      borderWidth: 2,

      borderColor:
        theme.colors
          .borderStrong,

      alignItems:
        'center',

      justifyContent:
        'center',
    },


    themeRadioSelected: {
      borderColor:
        theme.colors.primary,
    },


    themeRadioDot: {
      width: 10,

      height: 10,

      borderRadius: 5,

      backgroundColor:
        theme.colors.primary,
    },


    appearanceNote: {
      color:
        theme.colors
          .textMuted,

      fontSize: 11,

      marginTop: 8,
    },


    fieldLabel: {
      color:
        theme.colors
          .textMuted,

      fontSize: 12,

      fontWeight:
        '600',

      marginBottom: 5,
    },


    fieldRow: {
      flexDirection:
        'row',

      justifyContent:
        'space-between',

      alignItems:
        'center',
    },


    fieldValue: {
      color:
        theme.colors.text,

      fontSize: 16,

      fontWeight:
        '600',
    },


    editText: {
      color:
        theme.colors.primary,

      fontWeight:
        '700',

      padding: 6,
    },


    divider: {
      height: 1,

      backgroundColor:
        theme.colors.border,

      marginVertical: 16,
    },


    usernameInput: {
      borderWidth: 1,

      borderColor:
        theme.colors
          .borderStrong,

      borderRadius: 12,

      paddingHorizontal: 13,

      paddingVertical: 11,

      fontSize: 16,

      color:
        theme.colors.text,

      backgroundColor:
        theme.colors
          .inputBackground,
    },


    usernameHelp: {
      color:
        theme.colors
          .textMuted,

      fontSize: 12,

      marginTop: 7,
    },


    editButtons: {
      flexDirection:
        'row',

      gap: 10,

      marginTop: 13,
    },


    cancelButton: {
      flex: 1,

      borderWidth: 1,

      borderColor:
        theme.colors
          .borderStrong,

      borderRadius: 11,

      paddingVertical: 11,

      alignItems:
        'center',
    },


    cancelButtonText: {
      color:
        theme.colors
          .textSecondary,

      fontWeight:
        '600',
    },


    saveButton: {
      flex: 1,

      backgroundColor:
        theme.colors.primary,

      borderRadius: 11,

      paddingVertical: 11,

      alignItems:
        'center',
    },


    saveButtonText: {
      color:
        theme.colors
          .primaryText,

      fontWeight:
        '700',
    },


    privateNotice: {
      color:
        theme.colors
          .textMuted,

      fontSize: 11,

      lineHeight: 16,

      marginTop: 9,
    },


    statsRow: {
      flexDirection:
        'row',

      gap: 10,
    },


    statCard: {
      flex: 1,

      backgroundColor:
        theme.colors.surface,

      borderRadius: 16,

      paddingVertical: 17,

      alignItems:
        'center',

      borderWidth: 1,

      borderColor:
        theme.colors.border,
    },


    statTag: {
      color:
        theme.colors
          .primarySoftText,

      backgroundColor:
        theme.colors
          .primarySoft,

      borderRadius: 999,

      paddingHorizontal: 7,

      paddingVertical: 3,

      fontSize: 8,

      fontWeight:
        '800',

      letterSpacing: 0.5,
    },


    statNumber: {
      color:
        theme.colors.primary,

      fontSize: 25,

      fontWeight:
        '700',

      marginTop: 6,
    },


    statLabel: {
      color:
        theme.colors
          .textMuted,

      textAlign:
        'center',

      fontSize: 11,

      lineHeight: 15,

      marginTop: 3,
    },


    reminderToggleRow: {
      flexDirection:
        'row',

      alignItems:
        'center',

      justifyContent:
        'space-between',
    },


    reminderToggleText: {
      flex: 1,

      paddingRight: 15,
    },


    reminderTitle: {
      color:
        theme.colors.text,

      fontWeight:
        '700',

      fontSize: 15,
    },


    reminderDescription: {
      color:
        theme.colors
          .textMuted,

      fontSize: 12,

      lineHeight: 18,

      marginTop: 4,
    },


    timeButton: {
      borderWidth: 1,

      borderColor:
        theme.colors.border,

      borderRadius: 12,

      paddingHorizontal: 13,

      paddingVertical: 10,

      flexDirection:
        'row',

      alignItems:
        'center',

      justifyContent:
        'space-between',

      backgroundColor:
        theme.colors
          .surfaceSecondary,
    },


    timeButtonText: {
      color:
        theme.colors.text,

      fontWeight:
        '600',

      fontSize: 15,
    },


    timePickerContainer: {
      backgroundColor:
        theme.colors.surface,

      borderRadius: 12,

      overflow:
        'hidden',

      marginTop: 8,

      borderWidth: 1,

      borderColor:
        theme.colors.border,
    },


    webTimeEditor: {
      padding: 14,
    },


    webTimeValue: {
      color:
        theme.colors.text,

      fontSize: 24,

      fontWeight:
        '800',

      textAlign:
        'center',

      marginBottom: 4,
    },


    webTimeHelp: {
      color:
        theme.colors.textMuted,

      fontSize: 12,

      textAlign:
        'center',

      marginBottom: 14,
    },


    webTimeRow: {
      flexDirection:
        'row',

      gap: 10,

      marginBottom: 10,
    },


    webTimeAdjustButton: {
      flex: 1,

      minHeight: 42,

      alignItems:
        'center',

      justifyContent:
        'center',

      paddingHorizontal: 10,

      borderRadius: 10,

      borderWidth: 1,

      borderColor:
        theme.colors.borderStrong,

      backgroundColor:
        theme.colors.surfaceSecondary,
    },


    webTimeAdjustText: {
      color:
        theme.colors.text,

      fontSize: 13,

      fontWeight:
        '700',
    },


    webTimeDoneButton: {
      minHeight: 42,

      alignItems:
        'center',

      justifyContent:
        'center',

      borderRadius: 10,

      backgroundColor:
        theme.colors.primary,

      marginTop: 2,
    },


    webTimeDoneText: {
      color:
        theme.colors.primaryText,

      fontSize: 13,

      fontWeight:
        '700',
    },


    saveReminderButton: {
      backgroundColor:
        theme.colors.primary,

      borderRadius: 11,

      paddingVertical: 11,

      alignItems:
        'center',

      marginTop: 10,
    },


    saveReminderButtonText: {
      color:
        theme.colors
          .primaryText,

      fontWeight:
        '700',
    },


    reminderExample: {
      color:
        theme.colors
          .textMuted,

      fontSize: 11,

      lineHeight: 17,

      marginTop: 12,
    },


    testReminderButton: {
      borderWidth: 1,

      borderColor:
        theme.colors.primary,

      borderRadius: 11,

      paddingVertical: 11,

      alignItems:
        'center',

      marginTop: 13,
    },


    testReminderText: {
      color:
        theme.colors.primary,

      fontWeight:
        '700',

      fontSize: 13,
    },


    menuCard: {
      backgroundColor:
        theme.colors.surface,

      borderRadius: 15,

      padding: 16,

      marginBottom: 9,

      flexDirection:
        'row',

      justifyContent:
        'space-between',

      alignItems:
        'center',

      borderWidth: 1,

      borderColor:
        theme.colors.border,
    },


    menuTitle: {
      color:
        theme.colors.text,

      fontWeight:
        '700',

      fontSize: 15,
    },


    menuSubtitle: {
      color:
        theme.colors
          .textMuted,

      fontSize: 12,

      marginTop: 3,
    },


    chevron: {
      color:
        theme.colors
          .textMuted,

      fontSize: 22,

      marginLeft: 10,
    },


    privacyCard: {
      backgroundColor:
        theme.colors
          .primarySoft,

      borderRadius: 17,

      padding: 17,

      marginBottom: 24,

      borderWidth: 1,

      borderColor:
        theme.colors
          .primarySoftText,
    },


    privacyTitle: {
      color:
        theme.colors
          .primarySoftText,

      fontWeight:
        '700',

      marginBottom: 7,
    },


    privacyText: {
      color:
        theme.colors
          .textSecondary,

      fontSize: 13,

      lineHeight: 19,
    },


    dangerCard: {
      backgroundColor:
        theme.colors.dangerSoft,

      borderRadius: 17,

      padding: 17,

      marginBottom: 14,

      borderWidth: 1,

      borderColor:
        theme.colors.danger,
    },


    dangerTitle: {
      color:
        theme.colors.danger,

      fontSize: 16,

      fontWeight:
        '800',
    },


    dangerText: {
      color:
        theme.colors.textSecondary,

      fontSize: 13,

      lineHeight: 19,

      marginTop: 6,

      marginBottom: 14,
    },


    deleteAccountButton: {
      minHeight: 44,

      borderWidth: 1,

      borderColor:
        theme.colors.danger,

      borderRadius: 12,

      alignItems:
        'center',

      justifyContent:
        'center',

      backgroundColor:
        theme.colors.surface,
    },


    deleteAccountButtonDisabled: {
      opacity: 0.55,
    },


    deleteAccountText: {
      color:
        theme.colors.danger,

      fontSize: 14,

      fontWeight:
        '800',
    },


    signOutButton: {
      borderWidth: 1,

      borderColor:
        theme.colors.danger,

      borderRadius: 14,

      paddingVertical: 14,

      alignItems:
        'center',
    },


    signOutText: {
      color:
        theme.colors.danger,

      fontWeight:
        '700',

      fontSize: 15,
    },


    versionText: {
      color:
        theme.colors
          .textMuted,

      fontSize: 11,

      textAlign:
        'center',

      marginTop: 20,
    },
  });
}
