import {
  useCallback,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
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

import { supabase } from '../../lib/supabase';

type PublicProfile = {
  user_id: string;
  username: string;
  university: string;
};

type Friendship = {
  id: string;

  requester_id: string;

  addressee_id: string;

  status:
    | 'pending'
    | 'accepted';

  created_at: string;

  updated_at: string;
};

export default function FriendsScreen() {
  const [
    currentUserId,
    setCurrentUserId,
  ] = useState<string | null>(
    null
  );

  const [
    relationships,
    setRelationships,
  ] = useState<Friendship[]>(
    []
  );

  const [
    profiles,
    setProfiles,
  ] = useState<
    Record<
      string,
      PublicProfile
    >
  >({});

  const [
    searchText,
    setSearchText,
  ] = useState('');

  const [
    searchResults,
    setSearchResults,
  ] = useState<
    PublicProfile[]
  >([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    searching,
    setSearching,
  ] = useState(false);

  const [
    actionId,
    setActionId,
  ] = useState<string | null>(
    null
  );

  useFocusEffect(
    useCallback(() => {
      loadFriends();
    }, [])
  );

  async function loadFriends() {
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

      setCurrentUserId(
        user.id
      );

      const {
        data:
          relationshipData,
        error:
          relationshipError,
      } =
        await supabase
          .from('friendships')
          .select(
            `
            id,
            requester_id,
            addressee_id,
            status,
            created_at,
            updated_at
            `
          )
          .order(
            'created_at',
            {
              ascending: false,
            }
          );

      if (relationshipError) {
        throw relationshipError;
      }

      const rows =
        (relationshipData ??
          []) as Friendship[];

      setRelationships(
        rows
      );

      const otherIds =
        Array.from(
          new Set(
            rows.map(
              (relationship) =>
                relationship
                  .requester_id ===
                user.id
                  ? relationship
                      .addressee_id
                  : relationship
                      .requester_id
            )
          )
        );

      if (
        otherIds.length === 0
      ) {
        setProfiles({});
        return;
      }

      const {
        data: profileData,
        error: profileError,
      } =
        await supabase
          .from(
            'public_profiles'
          )
          .select(
            `
            user_id,
            username,
            university
            `
          )
          .in(
            'user_id',
            otherIds
          );

      if (profileError) {
        throw profileError;
      }

      const map:
        Record<
          string,
          PublicProfile
        > = {};

      (
        profileData ??
        []
      ).forEach(
        (profile: any) => {
          map[
            profile.user_id
          ] = profile;
        }
      );

      setProfiles(map);
    } catch (error: any) {
      Alert.alert(
        'Could not load friends',
        error.message
      );
    } finally {
      setLoading(false);
    }
  }

  async function searchUsers() {
    const query =
      searchText.trim();

    if (!query) {
      setSearchResults([]);
      return;
    }

    if (!currentUserId) {
      return;
    }

    try {
      setSearching(true);

      const {
        data,
        error,
      } =
        await supabase
          .from(
            'public_profiles'
          )
          .select(
            `
            user_id,
            username,
            university
            `
          )
          .ilike(
            'username',
            `%${query}%`
          )
          .neq(
            'user_id',
            currentUserId
          )
          .limit(20);

      if (error) {
        throw error;
      }

      setSearchResults(
        (data ??
          []) as PublicProfile[]
      );
    } catch (error: any) {
      Alert.alert(
        'Search failed',
        error.message
      );
    } finally {
      setSearching(false);
    }
  }

  function getRelationship(
    otherUserId: string
  ) {
    return relationships.find(
      (relationship) =>
        relationship
          .requester_id ===
          otherUserId ||
        relationship
          .addressee_id ===
          otherUserId
    );
  }

  function getOtherUserId(
    relationship:
      Friendship
  ) {
    if (!currentUserId) {
      return '';
    }

    return relationship
      .requester_id ===
      currentUserId
      ? relationship
          .addressee_id
      : relationship
          .requester_id;
  }

  function getProfileForRelationship(
    relationship:
      Friendship
  ) {
    return profiles[
      getOtherUserId(
        relationship
      )
    ];
  }

  async function sendRequest(
    profile: PublicProfile
  ) {
    if (!currentUserId) {
      return;
    }

    const existing =
      getRelationship(
        profile.user_id
      );

    if (existing) {
      if (
        existing.status ===
        'accepted'
      ) {
        Alert.alert(
          'Already friends',
          `You and @${profile.username} are already friends.`
        );

        return;
      }

      if (
        existing.requester_id ===
        currentUserId
      ) {
        Alert.alert(
          'Request already sent',
          `Your request to @${profile.username} is still pending.`
        );
      } else {
        Alert.alert(
          'Request waiting',
          `@${profile.username} already sent you a friend request. Check Incoming Requests below.`
        );
      }

      return;
    }

    try {
      setActionId(
        profile.user_id
      );

      const {
        error,
      } =
        await supabase
          .from('friendships')
          .insert({
            requester_id:
              currentUserId,

            addressee_id:
              profile.user_id,

            status: 'pending',
          });

      if (error) {
        if (
          error.code ===
          '23505'
        ) {
          Alert.alert(
            'Request already exists',
            'There is already a friend request or friendship between these accounts.'
          );

          await loadFriends();

          return;
        }

        throw error;
      }

      Alert.alert(
        'Friend request sent',
        `Your request was sent to @${profile.username}.`
      );

      await loadFriends();

      await searchUsers();
    } catch (error: any) {
      Alert.alert(
        'Could not send request',
        error.message
      );
    } finally {
      setActionId(null);
    }
  }

  async function acceptRequest(
    relationship:
      Friendship
  ) {
    try {
      setActionId(
        relationship.id
      );

      const {
        error,
      } =
        await supabase
          .from('friendships')
          .update({
            status:
              'accepted',

            updated_at:
              new Date()
                .toISOString(),
          })
          .eq(
            'id',
            relationship.id
          );

      if (error) {
        throw error;
      }

      await loadFriends();
    } catch (error: any) {
      Alert.alert(
        'Could not accept request',
        error.message
      );
    } finally {
      setActionId(null);
    }
  }

  async function deleteRelationship(
    relationship:
      Friendship,
    type:
      | 'decline'
      | 'cancel'
      | 'remove'
  ) {
    const profile =
      getProfileForRelationship(
        relationship
      );

    const username =
      profile?.username ??
      'this user';

    const actionText =
      type === 'remove'
        ? 'Remove Friend'
        : type === 'cancel'
          ? 'Cancel Request'
          : 'Decline Request';

    Alert.alert(
      actionText,
      type === 'remove'
        ? `Remove @${username} from your friends?`
        : type === 'cancel'
          ? `Cancel your request to @${username}?`
          : `Decline the request from @${username}?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },

        {
          text:
            type === 'remove'
              ? 'Remove'
              : type ===
                  'decline'
                ? 'Decline'
                : 'Cancel Request',

          style:
            'destructive',

          onPress:
            async () => {
              try {
                setActionId(
                  relationship.id
                );

                const {
                  error,
                } =
                  await supabase
                    .from(
                      'friendships'
                    )
                    .delete()
                    .eq(
                      'id',
                      relationship.id
                    );

                if (error) {
                  throw error;
                }

                await loadFriends();
              } catch (
                error: any
              ) {
                Alert.alert(
                  'Could not update friendship',
                  error.message
                );
              } finally {
                setActionId(
                  null
                );
              }
            },
        },
      ]
    );
  }

  const incoming =
    relationships.filter(
      (relationship) =>
        relationship.status ===
          'pending' &&
        relationship
          .addressee_id ===
          currentUserId
    );

  const outgoing =
    relationships.filter(
      (relationship) =>
        relationship.status ===
          'pending' &&
        relationship
          .requester_id ===
          currentUserId
    );

  const friends =
    relationships.filter(
      (relationship) =>
        relationship.status ===
        'accepted'
    );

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
          Loading friends...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={
        styles.content
      }
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>
        Friends
      </Text>

      <Text
        style={styles.subtitle}
      >
        Find other Patriots and
        support each other's goals.
      </Text>

      <View
        style={
          styles.searchCard
        }
      >
        <Text
          style={
            styles.searchTitle
          }
        >
          Find students
        </Text>

        <View
          style={
            styles.searchRow
          }
        >
          <TextInput
            style={
              styles.searchInput
            }
            placeholder="Search username"
            placeholderTextColor="#9CA3AF"
            autoCapitalize="none"
            autoCorrect={false}
            value={searchText}
            onChangeText={
              setSearchText
            }
            onSubmitEditing={
              searchUsers
            }
            returnKeyType="search"
          />

          <TouchableOpacity
            style={
              styles.searchButton
            }
            onPress={
              searchUsers
            }
            disabled={
              searching
            }
          >
            {searching ? (
              <ActivityIndicator
                color="#FFFFFF"
              />
            ) : (
              <Text
                style={
                  styles.searchButtonText
                }
              >
                Search
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {searchResults.length >
        0 && (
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
            Search Results
          </Text>

          {searchResults.map(
            (profile) => {
              const relationship =
                getRelationship(
                  profile.user_id
                );

              let statusText:
                string | null =
                null;

              if (
                relationship
                  ?.status ===
                'accepted'
              ) {
                statusText =
                  '✓ Friends';
              } else if (
                relationship &&
                relationship
                  .requester_id ===
                  currentUserId
              ) {
                statusText =
                  'Request sent';
              } else if (
                relationship
              ) {
                statusText =
                  'Request received';
              }

              return (
                <View
                  key={
                    profile.user_id
                  }
                  style={
                    styles.personCard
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
                      {profile.username
                        .charAt(0)
                        .toUpperCase()}
                    </Text>
                  </View>

                  <View
                    style={
                      styles.personInfo
                    }
                  >
                    <Text
                      style={
                        styles.username
                      }
                    >
                      @
                      {
                        profile.username
                      }
                    </Text>

                    <Text
                      style={
                        styles.university
                      }
                    >
                      🎓 GMU
                    </Text>
                  </View>

                  {statusText ? (
                    <Text
                      style={
                        styles.statusText
                      }
                    >
                      {
                        statusText
                      }
                    </Text>
                  ) : (
                    <TouchableOpacity
                      style={
                        styles.addFriendButton
                      }
                      onPress={() =>
                        sendRequest(
                          profile
                        )
                      }
                      disabled={
                        actionId ===
                        profile.user_id
                      }
                    >
                      <Text
                        style={
                          styles.addFriendText
                        }
                      >
                        + Add
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            }
          )}
        </View>
      )}

      {incoming.length >
        0 && (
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
            Friend Requests
          </Text>

          {incoming.map(
            (relationship) => {
              const profile =
                getProfileForRelationship(
                  relationship
                );

              return (
                <View
                  key={
                    relationship.id
                  }
                  style={
                    styles.requestCard
                  }
                >
                  <View
                    style={
                      styles.requestTop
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
                        {profile
                          ?.username
                          ?.charAt(
                            0
                          )
                          .toUpperCase() ??
                          '?'}
                      </Text>
                    </View>

                    <View
                      style={
                        styles.personInfo
                      }
                    >
                      <Text
                        style={
                          styles.username
                        }
                      >
                        @
                        {profile
                          ?.username ??
                          'Patriot'}
                      </Text>

                      <Text
                        style={
                          styles.university
                        }
                      >
                        wants to be
                        friends
                      </Text>
                    </View>
                  </View>

                  <View
                    style={
                      styles.requestButtons
                    }
                  >
                    <TouchableOpacity
                      style={
                        styles.declineButton
                      }
                      onPress={() =>
                        deleteRelationship(
                          relationship,
                          'decline'
                        )
                      }
                    >
                      <Text
                        style={
                          styles.declineText
                        }
                      >
                        Decline
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={
                        styles.acceptButton
                      }
                      onPress={() =>
                        acceptRequest(
                          relationship
                        )
                      }
                      disabled={
                        actionId ===
                        relationship.id
                      }
                    >
                      <Text
                        style={
                          styles.acceptText
                        }
                      >
                        Accept
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            }
          )}
        </View>
      )}

      <View
        style={styles.section}
      >
        <Text
          style={
            styles.sectionTitle
          }
        >
          Your Friends
        </Text>

        {friends.length === 0 ? (
          <View
            style={
              styles.emptyCard
            }
          >
            <Text
              style={
                styles.emptyEmoji
              }
            >
              👥
            </Text>

            <Text
              style={
                styles.emptyTitle
              }
            >
              No friends yet
            </Text>

            <Text
              style={
                styles.emptyText
              }
            >
              Search for another
              Campus TREAT student
              above.
            </Text>
          </View>
        ) : (
          friends.map(
            (relationship) => {
              const profile =
                getProfileForRelationship(
                  relationship
                );

              return (
                <View
                  key={
                    relationship.id
                  }
                  style={
                    styles.personCard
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
                      {profile
                        ?.username
                        ?.charAt(
                          0
                        )
                        .toUpperCase() ??
                        '?'}
                    </Text>
                  </View>

                  <View
                    style={
                      styles.personInfo
                    }
                  >
                    <Text
                      style={
                        styles.username
                      }
                    >
                      @
                      {profile
                        ?.username ??
                        'Patriot'}
                    </Text>

                    <Text
                      style={
                        styles.friendStatus
                      }
                    >
                      ✓ Friends
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() =>
                      deleteRelationship(
                        relationship,
                        'remove'
                      )
                    }
                  >
                    <Text
                      style={
                        styles.removeText
                      }
                    >
                      Remove
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            }
          )
        )}
      </View>

      {outgoing.length >
        0 && (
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
            Sent Requests
          </Text>

          {outgoing.map(
            (relationship) => {
              const profile =
                getProfileForRelationship(
                  relationship
                );

              return (
                <View
                  key={
                    relationship.id
                  }
                  style={
                    styles.personCard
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
                      {profile
                        ?.username
                        ?.charAt(
                          0
                        )
                        .toUpperCase() ??
                        '?'}
                    </Text>
                  </View>

                  <View
                    style={
                      styles.personInfo
                    }
                  >
                    <Text
                      style={
                        styles.username
                      }
                    >
                      @
                      {profile
                        ?.username ??
                        'Patriot'}
                    </Text>

                    <Text
                      style={
                        styles.pendingText
                      }
                    >
                      Pending
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() =>
                      deleteRelationship(
                        relationship,
                        'cancel'
                      )
                    }
                  >
                    <Text
                      style={
                        styles.removeText
                      }
                    >
                      Cancel
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            }
          )}
        </View>
      )}

      <View
        style={
          styles.rulesCard
        }
      >
        <Text
          style={
            styles.rulesTitle
          }
        >
          💚 Campus TREAT Social
        </Text>

        <Text
          style={
            styles.rulesText
          }
        >
          Everyone can encourage
          TREAT Moments using preset
          positive reactions.
        </Text>

        <Text
          style={
            styles.reactionPreview
          }
        >
          👏 🔥 💪 🎯 🎉
        </Text>

        <Text
          style={
            styles.rulesText
          }
        >
          Friend-only custom
          encouragement is coming
          next.
        </Text>
      </View>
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
      justifyContent:
        'center',
      alignItems: 'center',
      backgroundColor:
        '#F7F8FA',
    },

    loadingText: {
      marginTop: 12,
      color: '#6B7280',
    },

    title: {
      fontSize: 30,
      fontWeight: '700',
      color: '#111827',
    },

    subtitle: {
      color: '#6B7280',
      marginTop: 5,
      marginBottom: 24,
      fontSize: 15,
      lineHeight: 21,
    },

    searchCard: {
      backgroundColor:
        '#FFFFFF',
      borderRadius: 18,
      padding: 18,
      marginBottom: 26,
    },

    searchTitle: {
      fontSize: 17,
      fontWeight: '700',
      color: '#111827',
      marginBottom: 12,
    },

    searchRow: {
      flexDirection: 'row',
    },

    searchInput: {
      flex: 1,
      borderWidth: 1,
      borderColor:
        '#E5E7EB',
      backgroundColor:
        '#F9FAFB',
      borderRadius: 13,
      paddingHorizontal: 14,
      fontSize: 15,
      color: '#111827',
      marginRight: 9,
    },

    searchButton: {
      backgroundColor:
        '#006633',
      borderRadius: 13,
      paddingHorizontal: 17,
      minHeight: 48,
      justifyContent:
        'center',
      alignItems: 'center',
    },

    searchButtonText: {
      color: '#FFFFFF',
      fontWeight: '700',
    },

    section: {
      marginBottom: 27,
    },

    sectionTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: '#111827',
      marginBottom: 12,
    },

    personCard: {
      backgroundColor:
        '#FFFFFF',
      borderRadius: 16,
      padding: 14,
      marginBottom: 10,
      flexDirection: 'row',
      alignItems: 'center',
    },

    avatar: {
      width: 45,
      height: 45,
      borderRadius: 23,
      backgroundColor:
        '#E7F3EB',
      alignItems: 'center',
      justifyContent:
        'center',
      marginRight: 12,
    },

    avatarText: {
      color: '#006633',
      fontWeight: '700',
      fontSize: 18,
    },

    personInfo: {
      flex: 1,
    },

    username: {
      fontSize: 16,
      fontWeight: '700',
      color: '#111827',
    },

    university: {
      color: '#6B7280',
      fontSize: 13,
      marginTop: 3,
    },

    friendStatus: {
      color: '#006633',
      fontSize: 13,
      marginTop: 3,
    },

    pendingText: {
      color: '#D97706',
      fontSize: 13,
      marginTop: 3,
    },

    statusText: {
      color: '#006633',
      fontSize: 12,
      fontWeight: '600',
    },

    addFriendButton: {
      backgroundColor:
        '#006633',
      borderRadius: 11,
      paddingHorizontal: 14,
      paddingVertical: 9,
    },

    addFriendText: {
      color: '#FFFFFF',
      fontWeight: '700',
    },

    removeText: {
      color: '#DC2626',
      fontSize: 13,
      fontWeight: '600',
      padding: 5,
    },

    requestCard: {
      backgroundColor:
        '#FFFFFF',
      borderRadius: 16,
      padding: 15,
      marginBottom: 10,
    },

    requestTop: {
      flexDirection: 'row',
      alignItems: 'center',
    },

    requestButtons: {
      flexDirection: 'row',
      marginTop: 14,
      gap: 10,
    },

    declineButton: {
      flex: 1,
      borderWidth: 1,
      borderColor:
        '#D1D5DB',
      borderRadius: 12,
      padding: 11,
      alignItems: 'center',
    },

    declineText: {
      color: '#374151',
      fontWeight: '600',
    },

    acceptButton: {
      flex: 1,
      backgroundColor:
        '#006633',
      borderRadius: 12,
      padding: 11,
      alignItems: 'center',
    },

    acceptText: {
      color: '#FFFFFF',
      fontWeight: '700',
    },

    emptyCard: {
      backgroundColor:
        '#FFFFFF',
      borderRadius: 18,
      padding: 28,
      alignItems: 'center',
    },

    emptyEmoji: {
      fontSize: 38,
    },

    emptyTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: '#111827',
      marginTop: 9,
    },

    emptyText: {
      color: '#6B7280',
      textAlign: 'center',
      lineHeight: 20,
      marginTop: 5,
    },

    rulesCard: {
      backgroundColor:
        '#E7F3EB',
      borderRadius: 18,
      padding: 19,
    },

    rulesTitle: {
      color: '#006633',
      fontSize: 17,
      fontWeight: '700',
      marginBottom: 8,
    },

    rulesText: {
      color: '#374151',
      lineHeight: 20,
      fontSize: 14,
    },

    reactionPreview: {
      fontSize: 25,
      marginVertical: 12,
      letterSpacing: 4,
    },
  });