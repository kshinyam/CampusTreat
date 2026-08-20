import {
  useCallback,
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

import DateTimePicker, {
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


export default function ProfileScreen() {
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
          'Deadline reminders enabled 🔔',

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
        'Test scheduled 🔔',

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


  async function signOut() {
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
            async () => {
              try {
                setSigningOut(
                  true
                );


                await cancelGoalDeadlineRemindersAsync();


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
            🎓{' '}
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
                placeholderTextColor="#9CA3AF"
              />


              <Text
                style={
                  styles.usernameHelp
                }
              >
                3–20 characters.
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
                      color="#FFFFFF"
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
            🔒 Your email is private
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
                styles.statEmoji
              }
            >
              🔥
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
                styles.statEmoji
              }
            >
              🏆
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
                styles.statEmoji
              }
            >
              🎁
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
                🔔 Goal reminders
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
                color="#006633"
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
              🕘{' '}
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
                themeVariant="light"
                textColor="#111827"
              />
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
                  color="#FFFFFF"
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
                color="#006633"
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
              🔔 Notifications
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
            ›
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
              👥 Friends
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
            ›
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
          🔒 Campus Privacy
        </Text>

        <Text
          style={
            styles.privacyText
          }
        >
          Campus check-ins use
          selected buildings rather
          than your precise GPS
          location. Other students
          see aggregate activity
          counts rather than your
          exact location.
        </Text>
      </View>


      <TouchableOpacity
        style={
          styles.signOutButton
        }
        onPress={
          signOut
        }
        disabled={
          signingOut
        }
      >
        {signingOut ? (
          <ActivityIndicator
            color="#DC2626"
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
        Campus TREAT · GMU
      </Text>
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
        '#F7F8FA',

      padding: 24,
    },


    loadingText: {
      color:
        '#6B7280',

      marginTop: 12,
    },


    errorTitle: {
      color:
        '#111827',

      fontSize: 20,

      fontWeight:
        '700',
    },


    retryButton: {
      backgroundColor:
        '#006633',

      borderRadius: 12,

      paddingHorizontal: 22,

      paddingVertical: 12,

      marginTop: 15,
    },


    retryButtonText: {
      color:
        '#FFFFFF',

      fontWeight:
        '700',
    },


    title: {
      fontSize: 30,

      fontWeight:
        '700',

      color:
        '#111827',
    },


    subtitle: {
      color:
        '#6B7280',

      marginTop: 5,

      marginBottom: 23,
    },


    identityCard: {
      backgroundColor:
        '#006633',

      borderRadius: 20,

      padding: 20,

      flexDirection:
        'row',

      alignItems:
        'center',

      marginBottom: 28,
    },


    avatar: {
      width: 62,

      height: 62,

      borderRadius: 31,

      backgroundColor:
        '#FFFFFF',

      alignItems:
        'center',

      justifyContent:
        'center',

      marginRight: 15,
    },


    avatarText: {
      color:
        '#006633',

      fontSize: 25,

      fontWeight:
        '700',
    },


    identityInfo: {
      flex: 1,
    },


    displayUsername: {
      color:
        '#FFFFFF',

      fontSize: 21,

      fontWeight:
        '700',
    },


    university: {
      color:
        '#D9EFE1',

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
        '#111827',

      marginBottom: 11,
    },


    card: {
      backgroundColor:
        '#FFFFFF',

      borderRadius: 17,

      padding: 17,
    },


    fieldLabel: {
      color:
        '#6B7280',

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
        '#111827',

      fontSize: 16,

      fontWeight:
        '600',
    },


    editText: {
      color:
        '#006633',

      fontWeight:
        '700',

      padding: 6,
    },


    divider: {
      height: 1,

      backgroundColor:
        '#E5E7EB',

      marginVertical: 16,
    },


    usernameInput: {
      borderWidth: 1,

      borderColor:
        '#D1D5DB',

      borderRadius: 12,

      paddingHorizontal: 13,

      paddingVertical: 11,

      fontSize: 16,

      color:
        '#111827',

      backgroundColor:
        '#F9FAFB',
    },


    usernameHelp: {
      color:
        '#6B7280',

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
        '#D1D5DB',

      borderRadius: 11,

      paddingVertical: 11,

      alignItems:
        'center',
    },


    cancelButtonText: {
      color:
        '#374151',

      fontWeight:
        '600',
    },


    saveButton: {
      flex: 1,

      backgroundColor:
        '#006633',

      borderRadius: 11,

      paddingVertical: 11,

      alignItems:
        'center',
    },


    saveButtonText: {
      color:
        '#FFFFFF',

      fontWeight:
        '700',
    },


    privateNotice: {
      color:
        '#6B7280',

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
        '#FFFFFF',

      borderRadius: 16,

      paddingVertical: 17,

      alignItems:
        'center',
    },


    statEmoji: {
      fontSize: 22,
    },


    statNumber: {
      color:
        '#006633',

      fontSize: 25,

      fontWeight:
        '700',

      marginTop: 4,
    },


    statLabel: {
      color:
        '#6B7280',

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
        '#111827',

      fontWeight:
        '700',

      fontSize: 15,
    },


    reminderDescription: {
      color:
        '#6B7280',

      fontSize: 12,

      lineHeight: 18,

      marginTop: 4,
    },


    timeButton: {
      borderWidth: 1,

      borderColor:
        '#E5E7EB',

      borderRadius: 12,

      paddingHorizontal: 13,

      paddingVertical: 10,

      flexDirection:
        'row',

      alignItems:
        'center',

      justifyContent:
        'space-between',
    },


    timeButtonText: {
      color:
        '#111827',

      fontWeight:
        '600',

      fontSize: 15,
    },


    timePickerContainer: {
      backgroundColor:
        '#FFFFFF',

      borderRadius: 12,

      overflow:
        'hidden',

      marginTop: 8,
    },


    saveReminderButton: {
      backgroundColor:
        '#006633',

      borderRadius: 11,

      paddingVertical: 11,

      alignItems:
        'center',

      marginTop: 10,
    },


    saveReminderButtonText: {
      color:
        '#FFFFFF',

      fontWeight:
        '700',
    },


    reminderExample: {
      color:
        '#6B7280',

      fontSize: 11,

      lineHeight: 17,

      marginTop: 12,
    },


    testReminderButton: {
      borderWidth: 1,

      borderColor:
        '#006633',

      borderRadius: 11,

      paddingVertical: 11,

      alignItems:
        'center',

      marginTop: 13,
    },


    testReminderText: {
      color:
        '#006633',

      fontWeight:
        '700',

      fontSize: 13,
    },


    menuCard: {
      backgroundColor:
        '#FFFFFF',

      borderRadius: 15,

      padding: 16,

      marginBottom: 9,

      flexDirection:
        'row',

      justifyContent:
        'space-between',

      alignItems:
        'center',
    },


    menuTitle: {
      color:
        '#111827',

      fontWeight:
        '700',

      fontSize: 15,
    },


    menuSubtitle: {
      color:
        '#6B7280',

      fontSize: 12,

      marginTop: 3,
    },


    chevron: {
      color:
        '#9CA3AF',

      fontSize: 28,

      marginLeft: 10,
    },


    privacyCard: {
      backgroundColor:
        '#E7F3EB',

      borderRadius: 17,

      padding: 17,

      marginBottom: 24,
    },


    privacyTitle: {
      color:
        '#006633',

      fontWeight:
        '700',

      marginBottom: 7,
    },


    privacyText: {
      color:
        '#374151',

      fontSize: 13,

      lineHeight: 19,
    },


    signOutButton: {
      borderWidth: 1,

      borderColor:
        '#DC2626',

      borderRadius: 14,

      paddingVertical: 14,

      alignItems:
        'center',
    },


    signOutText: {
      color:
        '#DC2626',

      fontWeight:
        '700',

      fontSize: 15,
    },


    versionText: {
      color:
        '#9CA3AF',

      fontSize: 11,

      textAlign:
        'center',

      marginTop: 20,
    },
  });