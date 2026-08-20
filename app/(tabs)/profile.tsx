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
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  router,
  useFocusEffect,
} from 'expo-router';

import {
  supabase,
} from '../../lib/supabase';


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


      if (userError) {
        throw userError;
      }


      if (!user) {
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
            last_streak_date
            `
          )
          .eq(
            'id',
            user.id
          )
          .maybeSingle();


      if (error) {
        throw error;
      }


      /*
        If an authenticated user somehow
        has no profile, recreate it.

        This preserves the recovery
        behavior we added earlier.
      */

      if (!data) {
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
              last_streak_date
              `
            )
            .single();


        if (createError) {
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


        /*
          Create the corresponding
          public profile as well.
        */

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
    if (!profile) {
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
      newUsername.toLowerCase() ===
      (
        profile
          ?.username ??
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


      if (error) {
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
        (current) =>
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


                const {
                  error,
                } =
                  await supabase
                    .auth
                    .signOut();


                if (error) {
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