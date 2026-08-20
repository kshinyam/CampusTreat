import {
  useCallback,
  useMemo,
  useRef,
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

import {
  supabase,
} from '../lib/supabase';

import {
  useAppTheme,
} from '../context/ThemeContext';

import type {
  AppTheme,
} from '../lib/theme';


type NotificationRow = {
  id: string;

  actor_id: string;

  kind: string;

  moment_id:
    | string
    | null;

  message: string;

  is_read: boolean;

  created_at: string;

  actor_username: string;
};


export default function NotificationsScreen() {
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
    notifications,
    setNotifications,
  ] =
    useState<
      NotificationRow[]
    >([]);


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


  const realtimeRefreshTimer =
    useRef<
      ReturnType<
        typeof setTimeout
      > | null
    >(null);


  useFocusEffect(
    useCallback(() => {
      let active =
        true;


      let notificationChannel:
        ReturnType<
          typeof supabase.channel
        > | null =
        null;


      loadNotifications();


      async function connectRealtime() {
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
            userError ||
            !user ||
            !active
          ) {
            return;
          }


          await supabase
            .realtime
            .setAuth();


          if (
            !active
          ) {
            return;
          }


          notificationChannel =
            supabase
              .channel(
                `user:${user.id}:notifications`,
                {
                  config: {
                    private:
                      true,
                  },
                }
              )
              .on(
                'broadcast',
                {
                  event:
                    'refresh',
                },
                () => {
                  scheduleRealtimeRefresh();
                }
              )
              .subscribe(
                (
                  status,
                  error
                ) => {
                  if (
                    status ===
                      'CHANNEL_ERROR' ||
                    status ===
                      'TIMED_OUT'
                  ) {
                    console.warn(
                      'Notification Realtime:',
                      status,
                      error
                    );
                  }
                }
              );
        } catch (
          error
        ) {
          console.warn(
            'Could not connect notification Realtime:',
            error
          );
        }
      }


      connectRealtime();


      return () => {
        active =
          false;


        if (
          realtimeRefreshTimer.current
        ) {
          clearTimeout(
            realtimeRefreshTimer.current
          );


          realtimeRefreshTimer.current =
            null;
        }


        if (
          notificationChannel
        ) {
          supabase
            .removeChannel(
              notificationChannel
            );
        }
      };
    }, [])
  );


  function scheduleRealtimeRefresh() {
    if (
      realtimeRefreshTimer.current
    ) {
      clearTimeout(
        realtimeRefreshTimer.current
      );
    }


    realtimeRefreshTimer.current =
      setTimeout(
        () => {
          loadNotifications();
        },
        250
      );
  }


  async function loadNotifications() {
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
        data:
          notificationData,

        error:
          notificationError,
      } =
        await supabase
          .from(
            'notifications'
          )
          .select(
            `
            id,
            actor_id,
            kind,
            moment_id,
            message,
            is_read,
            created_at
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
        notificationError
      ) {
        throw notificationError;
      }


      const rows =
        notificationData ??
        [];


      const actorIds =
        Array.from(
          new Set(
            rows.map(
              (
                notification
              ) =>
                notification.actor_id
            )
          )
        );


      const usernameMap:
        Record<
          string,
          string
        > = {};


      if (
        actorIds.length >
        0
      ) {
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
              username
              `
            )
            .in(
              'user_id',
              actorIds
            );


        if (
          profileError
        ) {
          throw profileError;
        }


        (
          profileData ??
          []
        ).forEach(
          (
            profile
          ) => {
            usernameMap[
              profile.user_id
            ] =
              profile.username;
          }
        );
      }


      const combined:
        NotificationRow[] =
        rows.map(
          (
            notification
          ) => ({
            ...notification,

            actor_username:
              usernameMap[
                notification.actor_id
              ] ??
              'Patriot',
          })
        );


      setNotifications(
        combined
      );
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not load notifications',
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


  async function refresh() {
    setRefreshing(
      true
    );


    await loadNotifications();
  }


  async function markRead(
    notificationId:
      string
  ) {
    const {
      error,
    } =
      await supabase
        .from(
          'notifications'
        )
        .update({
          is_read:
            true,
        })
        .eq(
          'id',
          notificationId
        );


    if (
      error
    ) {
      Alert.alert(
        'Could not update notification',
        error.message
      );


      return;
    }


    setNotifications(
      (
        current
      ) =>
        current.map(
          (
            notification
          ) =>
            notification.id ===
            notificationId
              ? {
                  ...notification,

                  is_read:
                    true,
                }
              : notification
        )
    );
  }


  async function markAllRead() {
    const {
      error,
    } =
      await supabase
        .from(
          'notifications'
        )
        .update({
          is_read:
            true,
        })
        .eq(
          'is_read',
          false
        );


    if (
      error
    ) {
      Alert.alert(
        'Could not update notifications',
        error.message
      );


      return;
    }


    setNotifications(
      (
        current
      ) =>
        current.map(
          (
            notification
          ) => ({
            ...notification,

            is_read:
              true,
          })
        )
    );
  }


  function formatTime(
    timestamp:
      string
  ) {
    const date =
      new Date(
        timestamp
      );


    const now =
      new Date();


    const differenceMs =
      now.getTime() -
      date.getTime();


    const differenceMinutes =
      Math.floor(
        differenceMs /
          60000
      );


    if (
      differenceMinutes <
      1
    ) {
      return 'Just now';
    }


    if (
      differenceMinutes <
      60
    ) {
      return `${differenceMinutes}m ago`;
    }


    const differenceHours =
      Math.floor(
        differenceMinutes /
          60
      );


    if (
      differenceHours <
      24
    ) {
      return `${differenceHours}h ago`;
    }


    return date
      .toLocaleDateString(
        'en-US',
        {
          month:
            'short',

          day:
            'numeric',
        }
      );
  }


  const unreadCount =
    notifications.filter(
      (
        notification
      ) =>
        !notification.is_read
    ).length;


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
          Loading notifications...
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
      refreshControl={
        <RefreshControl
          refreshing={
            refreshing
          }
          onRefresh={
            refresh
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
      <TouchableOpacity
        style={
          styles.backButton
        }
        onPress={() =>
          router.back()
        }
      >
        <Text
          style={
            styles.backText
          }
        >
          {'< Back'}
        </Text>
      </TouchableOpacity>


      <View
        style={
          styles.header
        }
      >
        <View
          style={
            styles.headerText
          }
        >
          <Text
            style={
              styles.eyebrow
            }
          >
            SOCIAL
          </Text>

          <Text
            style={
              styles.title
            }
          >
            Notifications
          </Text>

          <Text
            style={
              styles.subtitle
            }
          >
            {unreadCount ===
            0
              ? 'You are all caught up.'
              : `${unreadCount} unread ${
                  unreadCount ===
                  1
                    ? 'notification'
                    : 'notifications'
                }`}
          </Text>
        </View>


        {unreadCount >
          0 && (
          <TouchableOpacity
            style={
              styles.markAllButton
            }
            onPress={
              markAllRead
            }
          >
            <Text
              style={
                styles.markAllText
              }
            >
              Mark all read
            </Text>
          </TouchableOpacity>
        )}
      </View>


      {notifications.length ===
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
              CLEAR
            </Text>
          </View>


          <Text
            style={
              styles.emptyTitle
            }
          >
            No notifications yet
          </Text>


          <Text
            style={
              styles.emptyText
            }
          >
            When a friend sends you
            encouragement, it will
            appear here automatically.
          </Text>
        </View>
      ) : (
        notifications.map(
          (
            notification
          ) => (
            <TouchableOpacity
              key={
                notification.id
              }
              style={[
                styles.notificationCard,

                !notification.is_read &&
                  styles.unreadCard,
              ]}
              activeOpacity={
                0.8
              }
              onPress={() =>
                markRead(
                  notification.id
                )
              }
            >
              <View
                style={[
                  styles.notificationIcon,

                  !notification.is_read &&
                    styles.notificationIconUnread,
                ]}
              >
                <Text
                  style={
                    styles.notificationIconText
                  }
                >
                  {
                    notification
                      .actor_username
                      .charAt(
                        0
                      )
                      .toUpperCase()
                  }
                </Text>
              </View>


              <View
                style={
                  styles.notificationContent
                }
              >
                <View
                  style={
                    styles.notificationTop
                  }
                >
                  <Text
                    style={
                      styles.notificationTitle
                    }
                  >
                    @
                    {
                      notification.actor_username
                    }{' '}
                    encouraged you
                  </Text>


                  {!notification.is_read && (
                    <View
                      style={
                        styles.unreadDot
                      }
                    />
                  )}
                </View>


                <Text
                  style={
                    styles.notificationMessage
                  }
                >
                  "
                  {
                    notification.message
                  }
                  "
                </Text>


                <View
                  style={
                    styles.notificationFooter
                  }
                >
                  <Text
                    style={
                      styles.notificationTime
                    }
                  >
                    {
                      formatTime(
                        notification.created_at
                      )
                    }
                  </Text>


                  {!notification.is_read && (
                    <Text
                      style={
                        styles.unreadLabel
                      }
                    >
                      NEW
                    </Text>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          )
        )
      )}
    </ScrollView>
  );
}


function createStyles(
  theme:
    AppTheme
) {
  return StyleSheet.create({
    container: {
      flex:
        1,

      backgroundColor:
        theme.colors.background,
    },


    content: {
      width:
        '100%',

      maxWidth:
        760,

      alignSelf:
        'center',

      padding:
        20,

      paddingTop:
        60,

      paddingBottom:
        50,
    },


    loadingContainer: {
      flex:
        1,

      justifyContent:
        'center',

      alignItems:
        'center',

      backgroundColor:
        theme.colors.background,
    },


    loadingText: {
      marginTop:
        12,

      color:
        theme.colors.textMuted,
    },


    backButton: {
      alignSelf:
        'flex-start',
    },


    backText: {
      color:
        theme.colors.primary,

      fontSize:
        16,

      fontWeight:
        '600',

      marginBottom:
        20,
    },


    header: {
      flexDirection:
        'row',

      justifyContent:
        'space-between',

      alignItems:
        'flex-end',

      marginBottom:
        24,

      gap:
        14,
    },


    headerText: {
      flex:
        1,
    },


    eyebrow: {
      color:
        theme.colors.primary,

      fontSize:
        10,

      fontWeight:
        '800',

      letterSpacing:
        1.1,

      marginBottom:
        5,
    },


    title: {
      color:
        theme.colors.text,

      fontSize:
        29,

      fontWeight:
        '700',
    },


    subtitle: {
      color:
        theme.colors.textMuted,

      marginTop:
        5,
    },


    markAllButton: {
      backgroundColor:
        theme.colors.primarySoft,

      borderRadius:
        999,

      paddingHorizontal:
        11,

      paddingVertical:
        7,

      borderWidth:
        1,

      borderColor:
        theme.colors.primary,
    },


    markAllText: {
      color:
        theme.colors.primarySoftText,

      fontSize:
        12,

      fontWeight:
        '700',
    },


    notificationCard: {
      backgroundColor:
        theme.colors.surface,

      borderRadius:
        17,

      padding:
        16,

      flexDirection:
        'row',

      marginBottom:
        11,

      borderWidth:
        1,

      borderColor:
        theme.colors.border,
    },


    unreadCard: {
      backgroundColor:
        theme.colors.primarySoft,

      borderColor:
        theme.colors.primary,
    },


    notificationIcon: {
      width:
        46,

      height:
        46,

      borderRadius:
        23,

      backgroundColor:
        theme.colors.surfaceSecondary,

      justifyContent:
        'center',

      alignItems:
        'center',

      marginRight:
        12,

      borderWidth:
        1,

      borderColor:
        theme.colors.border,
    },


    notificationIconUnread: {
      backgroundColor:
        theme.colors.primary,

      borderColor:
        theme.colors.primary,
    },


    notificationIconText: {
      color:
        theme.colors.primarySoftText,

      fontSize:
        17,

      fontWeight:
        '800',
    },


    notificationContent: {
      flex:
        1,
    },


    notificationTop: {
      flexDirection:
        'row',

      alignItems:
        'center',
    },


    notificationTitle: {
      flex:
        1,

      color:
        theme.colors.text,

      fontSize:
        15,

      fontWeight:
        '700',
    },


    unreadDot: {
      width:
        9,

      height:
        9,

      borderRadius:
        5,

      backgroundColor:
        theme.colors.primary,

      marginLeft:
        8,
    },


    notificationMessage: {
      color:
        theme.colors.textSecondary,

      fontSize:
        14,

      lineHeight:
        20,

      marginTop:
        6,
    },


    notificationFooter: {
      flexDirection:
        'row',

      alignItems:
        'center',

      marginTop:
        8,
    },


    notificationTime: {
      color:
        theme.colors.textMuted,

      fontSize:
        12,
    },


    unreadLabel: {
      color:
        theme.colors.primarySoftText,

      fontSize:
        8,

      fontWeight:
        '800',

      letterSpacing:
        0.6,

      marginLeft:
        8,
    },


    emptyCard: {
      backgroundColor:
        theme.colors.surface,

      borderRadius:
        18,

      padding:
        30,

      alignItems:
        'center',

      borderWidth:
        1,

      borderColor:
        theme.colors.border,
    },


    emptyBadge: {
      backgroundColor:
        theme.colors.primarySoft,

      borderRadius:
        999,

      paddingHorizontal:
        12,

      paddingVertical:
        7,

      borderWidth:
        1,

      borderColor:
        theme.colors.primary,
    },


    emptyBadgeText: {
      color:
        theme.colors.primarySoftText,

      fontSize:
        9,

      fontWeight:
        '800',

      letterSpacing:
        0.8,
    },


    emptyTitle: {
      fontSize:
        19,

      fontWeight:
        '700',

      color:
        theme.colors.text,

      marginTop:
        12,
    },


    emptyText: {
      color:
        theme.colors.textMuted,

      textAlign:
        'center',

      lineHeight:
        20,

      marginTop:
        6,
    },
  });
}