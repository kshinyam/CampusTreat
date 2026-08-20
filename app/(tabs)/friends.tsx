import {
  useCallback,
  useMemo,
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

import {
  supabase,
} from '../../lib/supabase';

import {
  useAppTheme,
} from '../../context/ThemeContext';

import type {
  AppTheme,
} from '../../lib/theme';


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


const SOCIAL_REACTIONS = [
  {
    key:
      'clap',

    label:
      'Clap',

    emoji:
      String.fromCodePoint(
        0x1f44f
      ),
  },

  {
    key:
      'fire',

    label:
      'Fire',

    emoji:
      String.fromCodePoint(
        0x1f525
      ),
  },

  {
    key:
      'strong',

    label:
      'Strong',

    emoji:
      String.fromCodePoint(
        0x1f4aa
      ),
  },

  {
    key:
      'focus',

    label:
      'Focus',

    emoji:
      String.fromCodePoint(
        0x1f3af
      ),
  },

  {
    key:
      'celebrate',

    label:
      'Celebrate',

    emoji:
      String.fromCodePoint(
        0x1f389
      ),
  },
] as const;


export default function FriendsScreen() {
  const {
    theme,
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
    currentUserId,
    setCurrentUserId,
  ] =
    useState<
      string | null
    >(null);


  const [
    relationships,
    setRelationships,
  ] =
    useState<
      Friendship[]
    >([]);


  const [
    profiles,
    setProfiles,
  ] =
    useState<
      Record<
        string,
        PublicProfile
      >
    >({});


  const [
    searchText,
    setSearchText,
  ] =
    useState('');


  const [
    searchResults,
    setSearchResults,
  ] =
    useState<
      PublicProfile[]
    >([]);


  const [
    loading,
    setLoading,
  ] =
    useState(true);


  const [
    searching,
    setSearching,
  ] =
    useState(false);


  const [
    actionId,
    setActionId,
  ] =
    useState<
      string | null
    >(null);


  useFocusEffect(
    useCallback(() => {
      loadFriends();
    }, [])
  );


  async function loadFriends() {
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
          .from(
            'friendships'
          )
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
              ascending:
                false,
            }
          );


      if (
        relationshipError
      ) {
        throw relationshipError;
      }


      const rows =
        (
          relationshipData ??
          []
        ) as Friendship[];


      setRelationships(
        rows
      );


      const otherIds =
        Array.from(
          new Set(
            rows.map(
              (
                relationship
              ) =>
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
        otherIds.length ===
        0
      ) {
        setProfiles(
          {}
        );


        return;
      }


      const {
        data:
          profileData,

        error:
          profileError,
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


      if (
        profileError
      ) {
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
        (
          profile
        ) => {
          map[
            profile.user_id
          ] =
            profile as PublicProfile;
        }
      );


      setProfiles(
        map
      );
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not load friends',

        error.message
      );
    } finally {
      setLoading(
        false
      );
    }
  }


  async function searchUsers() {
    const query =
      searchText.trim();


    if (
      !query
    ) {
      setSearchResults(
        []
      );


      return;
    }


    if (
      !currentUserId
    ) {
      return;
    }


    try {
      setSearching(
        true
      );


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
          .limit(
            20
          );


      if (
        error
      ) {
        throw error;
      }


      setSearchResults(
        (
          data ??
          []
        ) as PublicProfile[]
      );
    } catch (
      error: any
    ) {
      Alert.alert(
        'Search failed',

        error.message
      );
    } finally {
      setSearching(
        false
      );
    }
  }


  function getRelationship(
    otherUserId: string
  ) {
    return relationships
      .find(
        (
          relationship
        ) =>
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
    if (
      !currentUserId
    ) {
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
    profile:
      PublicProfile
  ) {
    if (
      !currentUserId
    ) {
      return;
    }


    const existing =
      getRelationship(
        profile.user_id
      );


    if (
      existing
    ) {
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
          .from(
            'friendships'
          )
          .insert({
            requester_id:
              currentUserId,

            addressee_id:
              profile.user_id,

            status:
              'pending',
          });


      if (
        error
      ) {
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
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not send request',

        error.message
      );
    } finally {
      setActionId(
        null
      );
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
          .from(
            'friendships'
          )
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


      if (
        error
      ) {
        throw error;
      }


      await loadFriends();
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not accept request',

        error.message
      );
    } finally {
      setActionId(
        null
      );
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
      type ===
      'remove'
        ? 'Remove Friend'
        : type ===
          'cancel'
          ? 'Cancel Request'
          : 'Decline Request';


    Alert.alert(
      actionText,

      type ===
      'remove'
        ? `Remove @${username} from your friends?`
        : type ===
          'cancel'
          ? `Cancel your request to @${username}?`
          : `Decline the request from @${username}?`,

      [
        {
          text:
            'Cancel',

          style:
            'cancel',
        },

        {
          text:
            type ===
            'remove'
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


                if (
                  error
                ) {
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
      (
        relationship
      ) =>
        relationship.status ===
          'pending' &&
        relationship
          .addressee_id ===
          currentUserId
    );


  const outgoing =
    relationships.filter(
      (
        relationship
      ) =>
        relationship.status ===
          'pending' &&
        relationship
          .requester_id ===
          currentUserId
    );


  const friends =
    relationships.filter(
      (
        relationship
      ) =>
        relationship.status ===
        'accepted'
    );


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
          Loading friends...
        </Text>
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
      keyboardShouldPersistTaps="handled"
    >
      <Text
        style={
          styles.title
        }
      >
        Friends
      </Text>


      <Text
        style={
          styles.subtitle
        }
      >
        Find other Patriots and
        support each other's goals.
      </Text>


      <View
        style={
          styles.searchCard
        }
      >
        <View
          style={
            styles.searchHeadingRow
          }
        >
          <View
            style={
              styles.searchBadge
            }
          >
            <Text
              style={
                styles.searchBadgeText
              }
            >
              FIND
            </Text>
          </View>

          <Text
            style={
              styles.searchTitle
            }
          >
            Find students
          </Text>
        </View>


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
            placeholderTextColor={
              theme.colors
                .textMuted
            }
            autoCapitalize="none"
            autoCorrect={
              false
            }
            value={
              searchText
            }
            onChangeText={
              setSearchText
            }
            onSubmitEditing={
              searchUsers
            }
            returnKeyType="search"
            selectionColor={
              theme.colors.primary
            }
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
                color={
                  theme.colors
                    .primaryText
                }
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
            (
              profile
            ) => {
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
                  'Friends';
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
                      {
                        profile.username
                          .charAt(
                            0
                          )
                          .toUpperCase()
                      }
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
                      {
                        profile.university ||
                        'George Mason University'
                      }
                    </Text>
                  </View>


                  {statusText ? (
                    <View
                      style={
                        styles.statusBadge
                      }
                    >
                      <Text
                        style={
                          styles.statusText
                        }
                      >
                        {
                          statusText
                        }
                      </Text>
                    </View>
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
                      {actionId ===
                      profile.user_id ? (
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
                            styles.addFriendText
                          }
                        >
                          + Add
                        </Text>
                      )}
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
          <View
            style={
              styles.sectionTitleRow
            }
          >
            <Text
              style={
                styles.sectionTitle
              }
            >
              Friend Requests
            </Text>

            <View
              style={
                styles.countBadge
              }
            >
              <Text
                style={
                  styles.countBadgeText
                }
              >
                {
                  incoming.length
                }
              </Text>
            </View>
          </View>


          {incoming.map(
            (
              relationship
            ) => {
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
                        wants to be friends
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
                      disabled={
                        actionId ===
                        relationship.id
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
                      {actionId ===
                      relationship.id ? (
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
                            styles.acceptText
                          }
                        >
                          Accept
                        </Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              );
            }
          )}
        </View>
      )}


      <View
        style={
          styles.section
        }
      >
        <View
          style={
            styles.sectionTitleRow
          }
        >
          <Text
            style={
              styles.sectionTitle
            }
          >
            Your Friends
          </Text>

          {friends.length >
            0 && (
            <View
              style={
                styles.countBadge
              }
            >
              <Text
                style={
                  styles.countBadgeText
                }
              >
                {
                  friends.length
                }
              </Text>
            </View>
          )}
        </View>


        {friends.length ===
        0 ? (
          <View
            style={
              styles.emptyCard
            }
          >
            <View
              style={
                styles.emptyBadge
              }
            >
              <Text
                style={
                  styles.emptyBadgeText
                }
              >
                FRIENDS
              </Text>
            </View>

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
            (
              relationship
            ) => {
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
                      Friends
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
          <View
            style={
              styles.sectionTitleRow
            }
          >
            <Text
              style={
                styles.sectionTitle
              }
            >
              Sent Requests
            </Text>

            <View
              style={
                styles.pendingCountBadge
              }
            >
              <Text
                style={
                  styles.pendingCountText
                }
              >
                {
                  outgoing.length
                }
              </Text>
            </View>
          </View>


          {outgoing.map(
            (
              relationship
            ) => {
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
            styles.rulesEyebrow
          }
        >
          SOCIAL
        </Text>

        <Text
          style={
            styles.rulesTitle
          }
        >
          Campus TREAT Social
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


        <View
          style={
            styles.reactionRow
          }
        >
          {SOCIAL_REACTIONS.map(
            (
              reaction
            ) => (
              <View
                key={
                  reaction.key
                }
                style={
                  styles.reactionChip
                }
                accessible
                accessibilityLabel={
                  reaction.label
                }
              >
                <Text
                  style={
                    styles.reactionText
                  }
                >
                  {
                    reaction.emoji
                  }
                </Text>
              </View>
            )
          )}
        </View>


        <Text
          style={
            styles.rulesText
          }
        >
          Friends can also send
          custom encouragements.
        </Text>
      </View>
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

      justifyContent:
        'center',

      alignItems:
        'center',

      backgroundColor:
        theme.colors
          .background,
    },


    loadingText: {
      marginTop: 12,

      color:
        theme.colors
          .textMuted,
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

      marginBottom: 24,

      fontSize: 15,

      lineHeight: 21,
    },


    searchCard: {
      backgroundColor:
        theme.colors.surface,

      borderRadius: 18,

      padding: 18,

      marginBottom: 26,

      borderWidth: 1,

      borderColor:
        theme.colors.border,
    },


    searchHeadingRow: {
      flexDirection:
        'row',

      alignItems:
        'center',

      marginBottom: 12,
    },


    searchBadge: {
      backgroundColor:
        theme.colors
          .primarySoft,

      borderRadius: 999,

      paddingHorizontal: 8,

      paddingVertical: 4,

      marginRight: 8,
    },


    searchBadgeText: {
      color:
        theme.colors
          .primarySoftText,

      fontSize: 9,

      fontWeight:
        '800',

      letterSpacing: 0.7,
    },


    searchTitle: {
      fontSize: 17,

      fontWeight:
        '700',

      color:
        theme.colors.text,
    },


    searchRow: {
      flexDirection:
        'row',
    },


    searchInput: {
      flex: 1,

      borderWidth: 1,

      borderColor:
        theme.colors
          .borderStrong,

      backgroundColor:
        theme.colors
          .inputBackground,

      borderRadius: 13,

      paddingHorizontal: 14,

      fontSize: 15,

      color:
        theme.colors.text,

      marginRight: 9,

      minHeight: 48,
    },


    searchButton: {
      backgroundColor:
        theme.colors.primary,

      borderRadius: 13,

      paddingHorizontal: 17,

      minHeight: 48,

      minWidth: 80,

      justifyContent:
        'center',

      alignItems:
        'center',
    },


    searchButtonText: {
      color:
        theme.colors
          .primaryText,

      fontWeight:
        '700',
    },


    section: {
      marginBottom: 27,
    },


    sectionTitleRow: {
      flexDirection:
        'row',

      alignItems:
        'center',

      marginBottom: 12,
    },


    sectionTitle: {
      fontSize: 20,

      fontWeight:
        '700',

      color:
        theme.colors.text,
    },


    countBadge: {
      minWidth: 25,

      height: 25,

      borderRadius: 13,

      backgroundColor:
        theme.colors
          .primarySoft,

      alignItems:
        'center',

      justifyContent:
        'center',

      marginLeft: 8,

      paddingHorizontal: 7,
    },


    countBadgeText: {
      color:
        theme.colors
          .primarySoftText,

      fontSize: 11,

      fontWeight:
        '800',
    },


    pendingCountBadge: {
      minWidth: 25,

      height: 25,

      borderRadius: 13,

      backgroundColor:
        theme.colors
          .warningSoft,

      alignItems:
        'center',

      justifyContent:
        'center',

      marginLeft: 8,

      paddingHorizontal: 7,
    },


    pendingCountText: {
      color:
        theme.colors.warning,

      fontSize: 11,

      fontWeight:
        '800',
    },


    personCard: {
      backgroundColor:
        theme.colors.surface,

      borderRadius: 16,

      padding: 14,

      marginBottom: 10,

      flexDirection:
        'row',

      alignItems:
        'center',

      borderWidth: 1,

      borderColor:
        theme.colors.border,
    },


    avatar: {
      width: 45,

      height: 45,

      borderRadius: 23,

      backgroundColor:
        theme.colors
          .primarySoft,

      alignItems:
        'center',

      justifyContent:
        'center',

      marginRight: 12,

      borderWidth: 1,

      borderColor:
        theme.colors
          .primarySoftText,
    },


    avatarText: {
      color:
        theme.colors
          .primarySoftText,

      fontWeight:
        '800',

      fontSize: 18,
    },


    personInfo: {
      flex: 1,
    },


    username: {
      fontSize: 16,

      fontWeight:
        '700',

      color:
        theme.colors.text,
    },


    university: {
      color:
        theme.colors
          .textMuted,

      fontSize: 13,

      marginTop: 3,
    },


    friendStatus: {
      color:
        theme.colors.primary,

      fontSize: 13,

      fontWeight:
        '600',

      marginTop: 3,
    },


    pendingText: {
      color:
        theme.colors.warning,

      fontSize: 13,

      fontWeight:
        '600',

      marginTop: 3,
    },


    statusBadge: {
      backgroundColor:
        theme.colors
          .primarySoft,

      borderRadius: 999,

      paddingHorizontal: 10,

      paddingVertical: 6,
    },


    statusText: {
      color:
        theme.colors
          .primarySoftText,

      fontSize: 11,

      fontWeight:
        '700',
    },


    addFriendButton: {
      backgroundColor:
        theme.colors.primary,

      borderRadius: 11,

      paddingHorizontal: 14,

      paddingVertical: 9,

      minWidth: 60,

      alignItems:
        'center',
    },


    addFriendText: {
      color:
        theme.colors
          .primaryText,

      fontWeight:
        '700',
    },


    removeText: {
      color:
        theme.colors.danger,

      fontSize: 13,

      fontWeight:
        '600',

      padding: 5,
    },


    requestCard: {
      backgroundColor:
        theme.colors.surface,

      borderRadius: 16,

      padding: 15,

      marginBottom: 10,

      borderWidth: 1,

      borderColor:
        theme.colors.border,
    },


    requestTop: {
      flexDirection:
        'row',

      alignItems:
        'center',
    },


    requestButtons: {
      flexDirection:
        'row',

      marginTop: 14,

      gap: 10,
    },


    declineButton: {
      flex: 1,

      borderWidth: 1,

      borderColor:
        theme.colors
          .borderStrong,

      borderRadius: 12,

      padding: 11,

      alignItems:
        'center',

      backgroundColor:
        theme.colors.surface,
    },


    declineText: {
      color:
        theme.colors
          .textSecondary,

      fontWeight:
        '600',
    },


    acceptButton: {
      flex: 1,

      backgroundColor:
        theme.colors.primary,

      borderRadius: 12,

      padding: 11,

      alignItems:
        'center',
    },


    acceptText: {
      color:
        theme.colors
          .primaryText,

      fontWeight:
        '700',
    },


    emptyCard: {
      backgroundColor:
        theme.colors.surface,

      borderRadius: 18,

      padding: 28,

      alignItems:
        'center',

      borderWidth: 1,

      borderColor:
        theme.colors.border,
    },


    emptyBadge: {
      backgroundColor:
        theme.colors
          .primarySoft,

      borderRadius: 999,

      paddingHorizontal: 12,

      paddingVertical: 7,
    },


    emptyBadgeText: {
      color:
        theme.colors
          .primarySoftText,

      fontSize: 9,

      fontWeight:
        '800',

      letterSpacing: 0.7,
    },


    emptyTitle: {
      fontSize: 18,

      fontWeight:
        '700',

      color:
        theme.colors.text,

      marginTop: 10,
    },


    emptyText: {
      color:
        theme.colors
          .textMuted,

      textAlign:
        'center',

      lineHeight: 20,

      marginTop: 5,
    },


    rulesCard: {
      backgroundColor:
        theme.colors
          .primarySoft,

      borderRadius: 18,

      padding: 19,

      borderWidth: 1,

      borderColor:
        theme.colors
          .primarySoftText,
    },


    rulesEyebrow: {
      color:
        theme.colors
          .primarySoftText,

      fontSize: 9,

      fontWeight:
        '800',

      letterSpacing: 1,

      marginBottom: 5,
    },


    rulesTitle: {
      color:
        theme.colors
          .primarySoftText,

      fontSize: 17,

      fontWeight:
        '700',

      marginBottom: 8,
    },


    rulesText: {
      color:
        theme.colors
          .textSecondary,

      lineHeight: 20,

      fontSize: 14,
    },


    reactionRow: {
      flexDirection:
        'row',

      flexWrap:
        'wrap',

      gap: 7,

      marginVertical: 13,
    },


    reactionChip: {
      minWidth: 46,

      minHeight: 42,

      backgroundColor:
        theme.colors.surface,

      borderRadius: 999,

      paddingHorizontal: 10,

      paddingVertical: 7,

      borderWidth: 1,

      borderColor:
        theme.colors.border,

      alignItems:
        'center',

      justifyContent:
        'center',
    },


    reactionText: {
      fontSize: 23,

      lineHeight: 28,

      textAlign:
        'center',
    },
  });
}