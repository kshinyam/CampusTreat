import {
  useCallback,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  Image,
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

import MapView, {
  Marker,
} from 'react-native-maps';

import type {
  Region,
} from 'react-native-maps';

import {
  supabase,
} from '../lib/supabase';


type CampusLocation = {
  id: string;

  campus_code: string;

  name: string;

  short_name: string;

  category: string;

  latitude: number;

  longitude: number;
};


type ActivityRow = {
  location_id: string;

  active_count:
    | number
    | string;
};


type ActiveCheckinPerson = {
  location_id: string;

  user_id: string;

  username: string;
};


type MomentLocation = {
  name: string;

  short_name: string;
};


type TreatMoment = {
  id: string;

  user_id: string;

  username: string;

  image_path: string;

  caption:
    | string
    | null;

  created_at: string;

  location_id: string;

  campus_locations:
    | MomentLocation
    | null;

  signed_url:
    | string
    | null;
};


type TreatReaction = {
  moment_id: string;

  user_id: string;

  reaction: string;
};


type Encouragement = {
  id: string;

  moment_id: string;

  sender_id: string;

  sender_username: string;

  message: string;

  created_at: string;
};


const REACTIONS = [
  '👏',
  '🔥',
  '💪',
  '🎯',
  '🎉',
] as const;


const GMU_FAIRFAX_REGION: Region = {
  latitude:
    38.8304,

  longitude:
    -77.307,

  latitudeDelta:
    0.012,

  longitudeDelta:
    0.012,
};


export default function CampusMapScreen() {
  const [
    locations,
    setLocations,
  ] =
    useState<
      CampusLocation[]
    >([]);


  const [
    activity,
    setActivity,
  ] =
    useState<
      Record<
        string,
        number
      >
    >({});


  const [
    activeCheckins,
    setActiveCheckins,
  ] =
    useState<
      ActiveCheckinPerson[]
    >([]);


  const [
    moments,
    setMoments,
  ] =
    useState<
      TreatMoment[]
    >([]);


  const [
    reactions,
    setReactions,
  ] =
    useState<
      TreatReaction[]
    >([]);


  const [
    encouragements,
    setEncouragements,
  ] =
    useState<
      Encouragement[]
    >([]);


  const [
    friendIds,
    setFriendIds,
  ] =
    useState<
      string[]
    >([]);


  const [
    encouragementDrafts,
    setEncouragementDrafts,
  ] =
    useState<
      Record<
        string,
        string
      >
    >({});


  const [
    currentUserId,
    setCurrentUserId,
  ] =
    useState<
      string | null
    >(null);


  const [
    selectedLocation,
    setSelectedLocation,
  ] =
    useState<
      CampusLocation | null
    >(null);


  const [
    myLocationId,
    setMyLocationId,
  ] =
    useState<
      string | null
    >(null);


  const [
    showMoments,
    setShowMoments,
  ] =
    useState(false);


  const [
    loading,
    setLoading,
  ] =
    useState(true);


  const [
    checkingIn,
    setCheckingIn,
  ] =
    useState(false);


  const [
    reactingKey,
    setReactingKey,
  ] =
    useState<
      string | null
    >(null);


  const [
    sendingEncouragement,
    setSendingEncouragement,
  ] =
    useState<
      string | null
    >(null);


  const [
    unreadCount,
    setUnreadCount,
  ] =
    useState(0);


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


      let campusChannel:
        ReturnType<
          typeof supabase.channel
        > | null =
        null;


      let notificationChannel:
        ReturnType<
          typeof supabase.channel
        > | null =
        null;


      loadMapData();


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


          /*
            Use the authenticated session
            for private Realtime channels.
          */

          await supabase
            .realtime
            .setAuth();


          if (!active) {
            return;
          }


          campusChannel =
            supabase
              .channel(
                'campus:GMU_FAIRFAX',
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
                      'Campus Realtime:',
                      status,
                      error
                    );
                  }
                }
              );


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
            'Could not connect Realtime:',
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
          campusChannel
        ) {
          supabase
            .removeChannel(
              campusChannel
            );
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
          loadMapData();
        },

        350
      );
  }


  async function loadMapData() {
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


      setCurrentUserId(
        user.id
      );


      /*
      ======================================================
      UNREAD NOTIFICATIONS
      ======================================================
      */

      const {
        count:
          unreadNotificationCount,

        error:
          notificationError,
      } =
        await supabase
          .from(
            'notifications'
          )
          .select(
            'id',
            {
              count:
                'exact',

              head:
                true,
            }
          )
          .eq(
            'is_read',
            false
          );


      if (
        notificationError
      ) {
        throw notificationError;
      }


      setUnreadCount(
        unreadNotificationCount ??
          0
      );


      /*
      ======================================================
      FRIENDS
      ======================================================
      */

      const {
        data:
          friendshipData,

        error:
          friendshipError,
      } =
        await supabase
          .from(
            'friendships'
          )
          .select(
            `
            requester_id,
            addressee_id
            `
          )
          .eq(
            'status',
            'accepted'
          );


      if (
        friendshipError
      ) {
        throw friendshipError;
      }


      const acceptedFriendIds =
        (
          friendshipData ??
          []
        ).map(
          (
            friendship
          ) =>
            friendship
              .requester_id ===
            user.id
              ? friendship
                  .addressee_id
              : friendship
                  .requester_id
        );


      setFriendIds(
        acceptedFriendIds
      );


      /*
      ======================================================
      CAMPUS LOCATIONS
      ======================================================
      */

      const {
        data:
          locationData,

        error:
          locationError,
      } =
        await supabase
          .from(
            'campus_locations'
          )
          .select(
            `
            id,
            campus_code,
            name,
            short_name,
            category,
            latitude,
            longitude
            `
          )
          .eq(
            'campus_code',
            'GMU_FAIRFAX'
          )
          .eq(
            'is_active',
            true
          )
          .order(
            'name',
            {
              ascending:
                true,
            }
          );


      if (
        locationError
      ) {
        throw locationError;
      }


      /*
      ======================================================
      CAMPUS ACTIVITY
      ======================================================
      */

      const {
        data:
          activityData,

        error:
          activityError,
      } =
        await supabase
          .rpc(
            'get_campus_activity'
          );


      if (
        activityError
      ) {
        throw activityError;
      }


      const newActivity:
        Record<
          string,
          number
        > = {};


      (
        (
          activityData ??
          []
        ) as ActivityRow[]
      ).forEach(
        (
          row
        ) => {
          newActivity[
            row.location_id
          ] =
            Number(
              row.active_count
            );
        }
      );


      /*
      ======================================================
      MY CHECK-IN
      ======================================================
      */

      const {
        data:
          activeCheckinData,

        error:
          activeCheckinError,
      } =
        await (
          supabase.rpc as
            any
        )(
          'get_campus_checkin_people'
        );


      if (
        activeCheckinError
      ) {
        throw activeCheckinError;
      }


      const now =
        new Date()
          .toISOString();


      const {
        data:
          myCheckin,

        error:
          checkinError,
      } =
        await supabase
          .from(
            'campus_checkins'
          )
          .select(
            `
            location_id,
            started_at,
            expires_at
            `
          )
          .is(
            'ended_at',
            null
          )
          .gt(
            'expires_at',
            now
          )
          .order(
            'started_at',
            {
              ascending:
                false,
            }
          )
          .limit(
            1
          )
          .maybeSingle();


      if (
        checkinError
      ) {
        throw checkinError;
      }


      /*
      ======================================================
      TREAT MOMENTS
      ======================================================
      */

      const {
        data:
          momentData,

        error:
          momentError,
      } =
        await supabase
          .from(
            'treat_moments'
          )
          .select(
            `
            id,
            user_id,
            image_path,
            caption,
            created_at,
            location_id,
            campus_locations (
              name,
              short_name
            )
            `
          )
          .order(
            'created_at',
            {
              ascending:
                false,
            }
          )
          .limit(
            10
          );


      if (
        momentError
      ) {
        throw momentError;
      }


      const rawMoments =
        momentData ??
        [];


      const momentIds =
        rawMoments.map(
          (
            moment
          ) =>
            moment.id
        );


      /*
      ======================================================
      REACTIONS
      ======================================================
      */

      let reactionData:
        TreatReaction[] =
        [];


      if (
        momentIds.length >
        0
      ) {
        const {
          data,

          error,
        } =
          await supabase
            .from(
              'treat_moment_reactions'
            )
            .select(
              `
              moment_id,
              user_id,
              reaction
              `
            )
            .in(
              'moment_id',
              momentIds
            );


        if (
          error
        ) {
          throw error;
        }


        reactionData =
          (
            data ??
            []
          ) as TreatReaction[];
      }


      /*
      ======================================================
      FRIEND ENCOURAGEMENTS
      ======================================================
      */

      let encouragementData:
        {
          id: string;

          moment_id: string;

          sender_id: string;

          message: string;

          created_at: string;
        }[] =
        [];


      if (
        momentIds.length >
        0
      ) {
        const {
          data,

          error,
        } =
          await supabase
            .from(
              'moment_encouragements'
            )
            .select(
              `
              id,
              moment_id,
              sender_id,
              message,
              created_at
              `
            )
            .in(
              'moment_id',
              momentIds
            )
            .order(
              'created_at',
              {
                ascending:
                  false,
              }
            );


        if (
          error
        ) {
          throw error;
        }


        encouragementData =
          data ??
          [];
      }


      /*
      ======================================================
      PUBLIC USERNAMES
      ======================================================
      */

      const socialUserIds =
        Array.from(
          new Set([
            ...rawMoments.map(
              (
                moment
              ) =>
                moment.user_id
            ),

            ...encouragementData.map(
              (
                encouragement
              ) =>
                encouragement.sender_id
            ),
          ])
        );


      const usernameMap:
        Record<
          string,
          string
        > = {};


      if (
        socialUserIds.length >
        0
      ) {
        const {
          data:
            publicProfiles,

          error:
            publicProfileError,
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
              socialUserIds
            );


        if (
          publicProfileError
        ) {
          throw publicProfileError;
        }


        (
          publicProfiles ??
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


      const formattedEncouragements:
        Encouragement[] =
        encouragementData.map(
          (
            encouragement
          ) => ({
            ...encouragement,

            sender_username:
              usernameMap[
                encouragement.sender_id
              ] ??
              'Patriot',
          })
        );


      /*
      ======================================================
      PRIVATE PHOTO SIGNED URLs
      ======================================================
      */

      const momentsWithUrls =
        await Promise.all(
          rawMoments.map(
            async (
              moment
            ) => {
              const {
                data:
                  signedData,

                error:
                  signedError,
              } =
                await supabase
                  .storage
                  .from(
                    'treat-moments'
                  )
                  .createSignedUrl(
                    moment.image_path,

                    3600
                  );


              if (
                signedError
              ) {
                console.warn(
                  'Could not sign Treat Moment image:',

                  signedError.message
                );
              }


              return {
                ...moment,

                username:
                  usernameMap[
                    moment.user_id
                  ] ??
                  'Patriot',

                signed_url:
                  signedData
                    ?.signedUrl ??
                  null,
              };
            }
          )
        );


      setLocations(
        (
          locationData ??
          []
        ) as CampusLocation[]
      );


      setActivity(
        newActivity
      );


      setActiveCheckins(
        (
          activeCheckinData ??
          []
        ) as ActiveCheckinPerson[]
      );


      setMyLocationId(
        myCheckin
          ?.location_id ??
          null
      );


      setMoments(
        momentsWithUrls as
          TreatMoment[]
      );


      setReactions(
        reactionData
      );


      setEncouragements(
        formattedEncouragements
      );
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not load GMU Map',

        error.message
      );
    } finally {
      setLoading(
        false
      );
    }
  }


  function getActiveCount(
    locationId: string
  ) {
    return (
      activity[
        locationId
      ] ??
      0
    );
  }


  function getPeopleAtLocation(
    locationId: string
  ) {
    return activeCheckins.filter(
      (checkin) =>
        checkin.location_id ===
        locationId
    );
  }


  function getTotalActive() {
    return Object
      .values(
        activity
      )
      .reduce(
        (
          total,
          count
        ) =>
          total +
          count,

        0
      );
  }


  function getMomentCount(
    locationId: string
  ) {
    return moments.filter(
      (
        moment
      ) =>
        moment.location_id ===
        locationId
    ).length;
  }


  function getReactionCount(
    momentId: string,

    reaction: string
  ) {
    return reactions.filter(
      (
        item
      ) =>
        item.moment_id ===
          momentId &&
        item.reaction ===
          reaction
    ).length;
  }


  function getMyReaction(
    momentId: string
  ) {
    return reactions.find(
      (
        reaction
      ) =>
        reaction.moment_id ===
          momentId &&
        reaction.user_id ===
          currentUserId
    )?.reaction;
  }


  function getMyEncouragement(
    momentId: string
  ) {
    return encouragements.find(
      (
        encouragement
      ) =>
        encouragement.moment_id ===
          momentId &&
        encouragement.sender_id ===
          currentUserId
    );
  }


  function getReceivedEncouragements(
    momentId: string
  ) {
    return encouragements.filter(
      (
        encouragement
      ) =>
        encouragement.moment_id ===
        momentId
    );
  }


  function formatMomentTime(
    timestamp: string
  ) {
    return new Date(
      timestamp
    ).toLocaleDateString(
      'en-US',
      {
        month:
          'short',

        day:
          'numeric',
      }
    );
  }


  async function reactToMoment(
    momentId: string,

    reaction: string
  ) {
    if (
      !currentUserId
    ) {
      return;
    }


    const key =
      `${momentId}-${reaction}`;


    try {
      setReactingKey(
        key
      );


      const existing =
        reactions.find(
          (
            item
          ) =>
            item.moment_id ===
              momentId &&
            item.user_id ===
              currentUserId
        );


      if (
        existing
          ?.reaction ===
        reaction
      ) {
        const {
          error,
        } =
          await supabase
            .from(
              'treat_moment_reactions'
            )
            .delete()
            .eq(
              'moment_id',
              momentId
            )
            .eq(
              'user_id',
              currentUserId
            );


        if (
          error
        ) {
          throw error;
        }


        setReactions(
          (
            current
          ) =>
            current.filter(
              (
                item
              ) =>
                !(
                  item.moment_id ===
                    momentId &&
                  item.user_id ===
                    currentUserId
                )
            )
        );


        return;
      }


      const {
        error,
      } =
        await supabase
          .from(
            'treat_moment_reactions'
          )
          .upsert(
            {
              moment_id:
                momentId,

              user_id:
                currentUserId,

              reaction,

              updated_at:
                new Date()
                  .toISOString(),
            },

            {
              onConflict:
                'moment_id,user_id',
            }
          );


      if (
        error
      ) {
        throw error;
      }


      setReactions(
        (
          current
        ) => {
          const filtered =
            current.filter(
              (
                item
              ) =>
                !(
                  item.moment_id ===
                    momentId &&
                  item.user_id ===
                    currentUserId
                )
            );


          return [
            ...filtered,

            {
              moment_id:
                momentId,

              user_id:
                currentUserId,

              reaction,
            },
          ];
        }
      );
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not react',

        error.message
      );
    } finally {
      setReactingKey(
        null
      );
    }
  }


  async function sendEncouragement(
    moment:
      TreatMoment
  ) {
    if (
      !currentUserId
    ) {
      return;
    }


    const message =
      (
        encouragementDrafts[
          moment.id
        ] ??
        ''
      ).trim();


    if (
      !message
    ) {
      Alert.alert(
        'Message required',

        'Write a short encouraging message first.'
      );

      return;
    }


    if (
      message.length >
      120
    ) {
      Alert.alert(
        'Message too long',

        'Encouragements can be up to 120 characters.'
      );

      return;
    }


    try {
      setSendingEncouragement(
        moment.id
      );


      const {
        error,
      } =
        await supabase
          .from(
            'moment_encouragements'
          )
          .insert({
            moment_id:
              moment.id,

            sender_id:
              currentUserId,

            message,
          });


      if (
        error
      ) {
        if (
          error.code ===
          '23505'
        ) {
          Alert.alert(
            'Already encouraged',

            'You already sent a custom encouragement for this TREAT Moment.'
          );

          return;
        }


        throw error;
      }


      setEncouragementDrafts(
        (
          current
        ) => ({
          ...current,

          [moment.id]:
            '',
        })
      );


      await loadMapData();


      Alert.alert(
        'Encouragement sent 💚',

        `Your message was sent to @${moment.username}.`
      );
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not send encouragement',

        error.message
      );
    } finally {
      setSendingEncouragement(
        null
      );
    }
  }


  async function checkIn(
    location:
      CampusLocation
  ) {
    try {
      setCheckingIn(
        true
      );


      const {
        error,
      } =
        await supabase
          .rpc(
            'set_campus_checkin',

            {
              p_location_id:
                location.id,
            }
          );


      if (
        error
      ) {
        throw error;
      }


      await loadMapData();


      setSelectedLocation(
        location
      );


      Alert.alert(
        'Checked in 📍',

        `You're now checked in at ${location.name}. Your public username is visible at this building, but your exact GPS location is not shared.`
      );
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not check in',

        error.message
      );
    } finally {
      setCheckingIn(
        false
      );
    }
  }


  async function endCheckIn() {
    try {
      setCheckingIn(
        true
      );


      const {
        error,
      } =
        await supabase
          .rpc(
            'end_campus_checkin'
          );


      if (
        error
      ) {
        throw error;
      }


      await loadMapData();


      Alert.alert(
        'Check-in ended',

        'You are no longer shown in campus activity totals.'
      );
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not end check-in',

        error.message
      );
    } finally {
      setCheckingIn(
        false
      );
    }
  }


  function openLocation(
    location:
      CampusLocation
  ) {
    setShowMoments(
      false
    );


    setSelectedLocation(
      location
    );
  }


  function openMoments() {
    setSelectedLocation(
      null
    );


    setShowMoments(
      true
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
          Loading GMU Map...
        </Text>
      </View>
    );
  }


  const totalActive =
    getTotalActive();


  const selectedCount =
    selectedLocation
      ? getActiveCount(
          selectedLocation.id
        )
      : 0;


  const selectedMoments =
    selectedLocation
      ? getMomentCount(
          selectedLocation.id
        )
      : 0;


  const selectedPeople =
    selectedLocation
      ? getPeopleAtLocation(
          selectedLocation.id
        )
      : [];


  const isCheckedInHere =
    selectedLocation
      ? myLocationId ===
        selectedLocation.id
      : false;


  return (
    <View
      style={
        styles.container
      }
    >
      <MapView
        style={
          styles.map
        }
        initialRegion={
          GMU_FAIRFAX_REGION
        }
        showsCompass
        showsBuildings
      >
        {locations.map(
          (
            location
          ) => {
            const count =
              getActiveCount(
                location.id
              );


            const isMyLocation =
              myLocationId ===
              location.id;


            return (
              <Marker
                key={
                  location.id
                }
                coordinate={{
                  latitude:
                    location.latitude,

                  longitude:
                    location.longitude,
                }}
                onPress={() =>
                  openLocation(
                    location
                  )
                }
              >
                <View
                  style={[
                    styles.marker,

                    isMyLocation &&
                      styles.myMarker,
                  ]}
                >
                  <Text
                    style={
                      styles.markerEmoji
                    }
                  >
                    {isMyLocation
                      ? '📍'
                      : '📚'}
                  </Text>

                  <View
                    style={
                      styles.markerCount
                    }
                  >
                    <Text
                      style={
                        styles.markerCountText
                      }
                    >
                      {count}
                    </Text>
                  </View>
                </View>
              </Marker>
            );
          }
        )}
      </MapView>


      <View
        style={
          styles.headerCard
        }
      >
        <View
          style={
            styles.headerText
          }
        >
          <Text
            style={
              styles.headerTitle
            }
          >
            GMU Fairfax
          </Text>

          <Text
            style={
              styles.headerSubtitle
            }
          >
            👥 {totalActive}{' '}
            {totalActive ===
            1
              ? 'student'
              : 'students'}{' '}
            active
          </Text>
        </View>


        <View
          style={
            styles.headerActions
          }
        >
          <TouchableOpacity
            style={
              styles.notificationButton
            }
            onPress={() =>
              router.push(
                '/notifications'
              )
            }
          >
            <Text
              style={
                styles.notificationButtonText
              }
            >
              🔔
            </Text>

            {unreadCount >
              0 && (
              <View
                style={
                  styles.notificationBadge
                }
              >
                <Text
                  style={
                    styles.notificationBadgeText
                  }
                >
                  {unreadCount >
                  9
                    ? '9+'
                    : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>


          <TouchableOpacity
            style={
              styles.refreshButton
            }
            onPress={
              loadMapData
            }
          >
            <Text
              style={
                styles.refreshText
              }
            >
              ↻
            </Text>
          </TouchableOpacity>
        </View>
      </View>


      {!selectedLocation &&
        !showMoments && (
          <View
            style={
              styles.instructionCard
            }
          >
            <Text
              style={
                styles.instructionTitle
              }
            >
              Campus activity
            </Text>

            <Text
              style={
                styles.instructionText
              }
            >
              Tap a building to
              check in or see what
              is happening around
              campus.
            </Text>


            <View
              style={
                styles.socialButtons
              }
            >
              <TouchableOpacity
                style={
                  styles.momentButton
                }
                onPress={
                  openMoments
                }
              >
                <Text
                  style={
                    styles.momentButtonText
                  }
                >
                  🎉 Treat Moments
                </Text>
              </TouchableOpacity>


              <TouchableOpacity
                style={
                  styles.shareButton
                }
                onPress={() =>
                  router.push(
                    '/treat-moment'
                  )
                }
              >
                <Text
                  style={
                    styles.shareButtonText
                  }
                >
                  + Share TREAT
                </Text>
              </TouchableOpacity>
            </View>


            <Text
              style={
                styles.privacyText
              }
            >
              🔒 Strangers can only
              react with positive
              emojis. Custom messages
              are friend-only.
            </Text>
          </View>
        )}


      {showMoments && (
        <View
          style={
            styles.momentsPanel
          }
        >
          <View
            style={
              styles.momentsHeader
            }
          >
            <View>
              <Text
                style={
                  styles.momentsTitle
                }
              >
                🎉 Treat Moments
              </Text>

              <Text
                style={
                  styles.momentsSubtitle
                }
              >
                Live celebrations
                around GMU
              </Text>
            </View>


            <TouchableOpacity
              onPress={() =>
                setShowMoments(
                  false
                )
              }
            >
              <Text
                style={
                  styles.closeButton
                }
              >
                ✕
              </Text>
            </TouchableOpacity>
          </View>


          {moments.length ===
          0 ? (
            <View
              style={
                styles.noMoments
              }
            >
              <Text
                style={
                  styles.noMomentsEmoji
                }
              >
                🎁
              </Text>

              <Text
                style={
                  styles.noMomentsTitle
                }
              >
                No Treat Moments yet
              </Text>

              <Text
                style={
                  styles.noMomentsText
                }
              >
                Be the first to
                celebrate something
                you earned.
              </Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={
                false
              }
              contentContainerStyle={
                styles.momentList
              }
            >
              {moments.map(
                (
                  moment
                ) => {
                  const myReaction =
                    getMyReaction(
                      moment.id
                    );


                  const isMyMoment =
                    moment.user_id ===
                    currentUserId;


                  const isFriendMoment =
                    friendIds.includes(
                      moment.user_id
                    );


                  const myEncouragement =
                    getMyEncouragement(
                      moment.id
                    );


                  const receivedEncouragements =
                    getReceivedEncouragements(
                      moment.id
                    );


                  const draft =
                    encouragementDrafts[
                      moment.id
                    ] ??
                    '';


                  return (
                    <View
                      key={
                        moment.id
                      }
                      style={
                        styles.momentCard
                      }
                    >
                      {moment.signed_url ? (
                        <Image
                          source={{
                            uri:
                              moment.signed_url,
                          }}
                          style={
                            styles.momentImage
                          }
                        />
                      ) : (
                        <View
                          style={
                            styles.imageUnavailable
                          }
                        >
                          <Text
                            style={
                              styles.imageUnavailableEmoji
                            }
                          >
                            📷
                          </Text>
                        </View>
                      )}


                      <View
                        style={
                          styles.momentInfo
                        }
                      >
                        <Text
                          style={
                            styles.momentUsername
                          }
                        >
                          @
                          {
                            moment.username
                          }
                        </Text>


                        <Text
                          style={
                            styles.momentLocation
                          }
                        >
                          📍{' '}
                          {moment
                            .campus_locations
                            ?.short_name ??
                            'GMU'}
                        </Text>


                        <Text
                          style={
                            styles.momentCaption
                          }
                        >
                          {moment.caption ||
                            'TREAT earned! 🎉'}
                        </Text>


                        <Text
                          style={
                            styles.momentDate
                          }
                        >
                          {
                            formatMomentTime(
                              moment.created_at
                            )
                          }
                        </Text>


                        <View
                          style={
                            styles.reactionRow
                          }
                        >
                          {REACTIONS.map(
                            (
                              reaction
                            ) => {
                              const count =
                                getReactionCount(
                                  moment.id,

                                  reaction
                                );


                              const selected =
                                myReaction ===
                                reaction;


                              return (
                                <TouchableOpacity
                                  key={
                                    reaction
                                  }
                                  style={[
                                    styles.reactionButton,

                                    selected &&
                                      styles.reactionButtonSelected,
                                  ]}
                                  onPress={() =>
                                    reactToMoment(
                                      moment.id,

                                      reaction
                                    )
                                  }
                                  disabled={
                                    reactingKey ===
                                    `${moment.id}-${reaction}`
                                  }
                                >
                                  <Text
                                    style={
                                      styles.reactionEmoji
                                    }
                                  >
                                    {
                                      reaction
                                    }
                                  </Text>

                                  {count >
                                    0 && (
                                    <Text
                                      style={[
                                        styles.reactionCount,

                                        selected &&
                                          styles.reactionCountSelected,
                                      ]}
                                    >
                                      {
                                        count
                                      }
                                    </Text>
                                  )}
                                </TouchableOpacity>
                              );
                            }
                          )}
                        </View>


                        {isMyMoment &&
                          receivedEncouragements.length >
                            0 && (
                            <View
                              style={
                                styles.receivedBox
                              }
                            >
                              <Text
                                style={
                                  styles.receivedTitle
                                }
                              >
                                💚 Friend
                                encouragement
                              </Text>

                              {receivedEncouragements
                                .slice(
                                  0,
                                  3
                                )
                                .map(
                                  (
                                    encouragement
                                  ) => (
                                    <View
                                      key={
                                        encouragement.id
                                      }
                                      style={
                                        styles.receivedMessage
                                      }
                                    >
                                      <Text
                                        style={
                                          styles.receivedUsername
                                        }
                                      >
                                        @
                                        {
                                          encouragement.sender_username
                                        }
                                      </Text>

                                      <Text
                                        style={
                                          styles.receivedText
                                        }
                                      >
                                        {
                                          encouragement.message
                                        }
                                      </Text>
                                    </View>
                                  )
                                )}
                            </View>
                          )}


                        {!isMyMoment &&
                          isFriendMoment &&
                          !myEncouragement && (
                            <View
                              style={
                                styles.encouragementBox
                              }
                            >
                              <Text
                                style={
                                  styles.encouragementTitle
                                }
                              >
                                💬 Encourage
                                your friend
                              </Text>

                              <TextInput
                                style={
                                  styles.encouragementInput
                                }
                                placeholder="You got this! 💪"
                                placeholderTextColor="#9CA3AF"
                                value={
                                  draft
                                }
                                onChangeText={(
                                  value
                                ) =>
                                  setEncouragementDrafts(
                                    (
                                      current
                                    ) => ({
                                      ...current,

                                      [moment.id]:
                                        value,
                                    })
                                  )
                                }
                                maxLength={
                                  120
                                }
                              />

                              <View
                                style={
                                  styles.encouragementFooter
                                }
                              >
                                <Text
                                  style={
                                    styles.characterCount
                                  }
                                >
                                  {
                                    draft.length
                                  }
                                  /120
                                </Text>

                                <TouchableOpacity
                                  style={
                                    styles.sendEncouragementButton
                                  }
                                  onPress={() =>
                                    sendEncouragement(
                                      moment
                                    )
                                  }
                                  disabled={
                                    sendingEncouragement ===
                                    moment.id
                                  }
                                >
                                  {sendingEncouragement ===
                                  moment.id ? (
                                    <ActivityIndicator
                                      size="small"
                                      color="#FFFFFF"
                                    />
                                  ) : (
                                    <Text
                                      style={
                                        styles.sendEncouragementText
                                      }
                                    >
                                      Send
                                    </Text>
                                  )}
                                </TouchableOpacity>
                              </View>
                            </View>
                          )}


                        {!isMyMoment &&
                          isFriendMoment &&
                          myEncouragement && (
                            <View
                              style={
                                styles.sentBox
                              }
                            >
                              <Text
                                style={
                                  styles.sentTitle
                                }
                              >
                                ✓ Encouragement
                                sent
                              </Text>

                              <Text
                                style={
                                  styles.sentText
                                }
                              >
                                "
                                {
                                  myEncouragement.message
                                }
                                "
                              </Text>
                            </View>
                          )}


                        {!isMyMoment &&
                          !isFriendMoment && (
                            <Text
                              style={
                                styles.strangerNotice
                              }
                            >
                              Preset reactions
                              only. Become
                              friends to send a
                              custom message.
                            </Text>
                          )}
                      </View>
                    </View>
                  );
                }
              )}
            </ScrollView>
          )}


          <TouchableOpacity
            style={
              styles.fullShareButton
            }
            onPress={() =>
              router.push(
                '/treat-moment'
              )
            }
          >
            <Text
              style={
                styles.fullShareButtonText
              }
            >
              + Share Your TREAT
            </Text>
          </TouchableOpacity>
        </View>
      )}


      {selectedLocation && (
        <View
          style={
            styles.locationCard
          }
        >
          <View
            style={
              styles.locationHeader
            }
          >
            <View
              style={
                styles.locationTextArea
              }
            >
              <Text
                style={
                  styles.locationName
                }
              >
                {
                  selectedLocation.name
                }
              </Text>

              <Text
                style={
                  styles.locationCategory
                }
              >
                {
                  selectedLocation.category
                }
              </Text>
            </View>


            <TouchableOpacity
              onPress={() =>
                setSelectedLocation(
                  null
                )
              }
            >
              <Text
                style={
                  styles.closeButton
                }
              >
                ✕
              </Text>
            </TouchableOpacity>
          </View>


          <View
            style={
              styles.activityRow
            }
          >
            <View
              style={
                styles.activityStat
              }
            >
              <Text
                style={
                  styles.activityNumber
                }
              >
                {
                  selectedCount
                }
              </Text>

              <Text
                style={
                  styles.activityLabel
                }
              >
                active now
              </Text>
            </View>


            <View
              style={
                styles.activityDivider
              }
            />


            <View
              style={
                styles.activityStat
              }
            >
              <Text
                style={
                  styles.activityNumber
                }
              >
                {
                  selectedMoments
                }
              </Text>

              <Text
                style={
                  styles.activityLabel
                }
              >
                recent TREATs
              </Text>
            </View>


            <View
              style={
                styles.activityDivider
              }
            />


            <View
              style={
                styles.activityMessage
              }
            >
              <Text
                style={
                  styles.activityMessageText
                }
              >
                {selectedCount ===
                0
                  ? 'Be the first Campus TREAT student here.'
                  : 'Students are getting things done here.'}
              </Text>
            </View>
          </View>


          <View
            style={
              styles.peopleSection
            }
          >
            <Text
              style={
                styles.peopleTitle
              }
            >
              Checked in now
            </Text>

            {selectedPeople.length ===
            0 ? (
              <Text
                style={
                  styles.peopleEmpty
                }
              >
                No one is checked in here right now.
              </Text>
            ) : (
              <View
                style={
                  styles.peoplePills
                }
              >
                {selectedPeople.map(
                  (
                    checkin
                  ) => (
                    <View
                      key={
                        checkin.user_id
                      }
                      style={
                        styles.personPill
                      }
                    >
                      <Text
                        style={
                          styles.personPillText
                        }
                      >
                        @{checkin.username}
                        {checkin.user_id ===
                        currentUserId
                          ? ' (you)'
                          : ''}
                      </Text>
                    </View>
                  )
                )}
              </View>
            )}
          </View>


          {isCheckedInHere ? (
            <>
              <View
                style={
                  styles.checkedInBadge
                }
              >
                <Text
                  style={
                    styles.checkedInText
                  }
                >
                  ✓ You're checked in
                  here
                </Text>
              </View>

              <TouchableOpacity
                style={
                  styles.endButton
                }
                onPress={
                  endCheckIn
                }
                disabled={
                  checkingIn
                }
              >
                {checkingIn ? (
                  <ActivityIndicator
                    color="#DC2626"
                  />
                ) : (
                  <Text
                    style={
                      styles.endButtonText
                    }
                  >
                    End Check-In
                  </Text>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={
                styles.checkInButton
              }
              onPress={() =>
                checkIn(
                  selectedLocation
                )
              }
              disabled={
                checkingIn
              }
            >
              {checkingIn ? (
                <ActivityIndicator
                  color="#FFFFFF"
                />
              ) : (
                <Text
                  style={
                    styles.checkInButtonText
                  }
                >
                  📍 Check In Here
                </Text>
              )}
            </TouchableOpacity>
          )}


          <Text
            style={
              styles.expirationText
            }
          >
            Your public username is visible
            at this building while checked in.
            Check-ins automatically expire
            after 2 hours.
          </Text>
        </View>
      )}
    </View>
  );
}


const styles =
  StyleSheet.create({
    container: {
      flex: 1,

      backgroundColor:
        '#F7F8FA',
    },


    map: {
      width: '100%',

      height: '100%',
    },


    loadingContainer: {
      flex: 1,

      justifyContent:
        'center',

      alignItems:
        'center',

      backgroundColor:
        '#F7F8FA',
    },


    loadingText: {
      marginTop: 12,

      color: '#6B7280',
    },


    headerCard: {
      position:
        'absolute',

      top: 55,

      left: 18,

      right: 18,

      backgroundColor:
        '#FFFFFF',

      borderRadius: 18,

      paddingVertical: 14,

      paddingHorizontal: 18,

      flexDirection: 'row',

      justifyContent:
        'space-between',

      alignItems: 'center',

      elevation: 5,
    },


    headerText: {
      flex: 1,
    },


    headerTitle: {
      fontSize: 20,

      fontWeight: '700',

      color: '#111827',
    },


    headerSubtitle: {
      color: '#6B7280',

      marginTop: 3,
    },


    headerActions: {
      flexDirection: 'row',

      alignItems:
        'center',

      gap: 8,
    },


    notificationButton: {
      width: 40,

      height: 40,

      borderRadius: 20,

      backgroundColor:
        '#F3F4F6',

      justifyContent:
        'center',

      alignItems:
        'center',

      position:
        'relative',
    },


    notificationButtonText: {
      fontSize: 18,
    },


    notificationBadge: {
      position:
        'absolute',

      right: -3,

      top: -4,

      minWidth: 18,

      height: 18,

      borderRadius: 9,

      backgroundColor:
        '#DC2626',

      paddingHorizontal: 4,

      justifyContent:
        'center',

      alignItems:
        'center',
    },


    notificationBadgeText: {
      color: '#FFFFFF',

      fontSize: 10,

      fontWeight: '700',
    },


    refreshButton: {
      width: 40,

      height: 40,

      borderRadius: 20,

      backgroundColor:
        '#E7F3EB',

      justifyContent:
        'center',

      alignItems:
        'center',
    },


    refreshText: {
      fontSize: 24,

      color: '#006633',

      fontWeight: '600',
    },


    marker: {
      minWidth: 48,

      height: 48,

      borderRadius: 24,

      backgroundColor:
        '#FFFFFF',

      borderWidth: 3,

      borderColor:
        '#006633',

      flexDirection: 'row',

      justifyContent:
        'center',

      alignItems: 'center',

      paddingHorizontal: 7,

      elevation: 5,
    },


    myMarker: {
      backgroundColor:
        '#E7F3EB',

      borderWidth: 4,
    },


    markerEmoji: {
      fontSize: 18,
    },


    markerCount: {
      backgroundColor:
        '#006633',

      minWidth: 19,

      height: 19,

      borderRadius: 10,

      justifyContent:
        'center',

      alignItems:
        'center',

      marginLeft: 2,

      paddingHorizontal: 4,
    },


    markerCountText: {
      color: '#FFFFFF',

      fontSize: 11,

      fontWeight: '700',
    },


    instructionCard: {
      position:
        'absolute',

      left: 18,

      right: 18,

      bottom: 20,

      backgroundColor:
        '#FFFFFF',

      borderRadius: 18,

      padding: 18,

      elevation: 5,
    },


    instructionTitle: {
      color: '#111827',

      fontSize: 18,

      fontWeight: '700',
    },


    instructionText: {
      color: '#6B7280',

      lineHeight: 20,

      marginTop: 5,
    },


    socialButtons: {
      flexDirection: 'row',

      gap: 10,

      marginTop: 14,
    },


    momentButton: {
      flex: 1,

      backgroundColor:
        '#E7F3EB',

      borderRadius: 13,

      paddingVertical: 12,

      alignItems:
        'center',
    },


    momentButtonText: {
      color: '#006633',

      fontWeight: '700',
    },


    shareButton: {
      flex: 1,

      backgroundColor:
        '#006633',

      borderRadius: 13,

      paddingVertical: 12,

      alignItems:
        'center',
    },


    shareButtonText: {
      color: '#FFFFFF',

      fontWeight: '700',
    },


    privacyText: {
      color: '#006633',

      fontSize: 12,

      lineHeight: 18,

      marginTop: 11,
    },


    momentsPanel: {
      position:
        'absolute',

      left: 12,

      right: 12,

      bottom: 16,

      backgroundColor:
        '#FFFFFF',

      borderRadius: 20,

      paddingTop: 18,

      paddingBottom: 16,

      maxHeight: '76%',

      elevation: 7,
    },


    momentsHeader: {
      flexDirection: 'row',

      justifyContent:
        'space-between',

      paddingHorizontal: 18,

      marginBottom: 13,
    },


    momentsTitle: {
      color: '#111827',

      fontSize: 19,

      fontWeight: '700',
    },


    momentsSubtitle: {
      color: '#6B7280',

      fontSize: 13,

      marginTop: 2,
    },


    momentList: {
      paddingHorizontal: 14,

      alignItems:
        'flex-start',
    },


    momentCard: {
      width: 300,

      backgroundColor:
        '#F7F8FA',

      borderRadius: 15,

      overflow: 'hidden',

      marginRight: 12,
    },


    momentImage: {
      width: '100%',

      height: 165,
    },


    imageUnavailable: {
      width: '100%',

      height: 165,

      backgroundColor:
        '#E5E7EB',

      alignItems:
        'center',

      justifyContent:
        'center',
    },


    imageUnavailableEmoji: {
      fontSize: 35,
    },


    momentInfo: {
      padding: 12,
    },


    momentUsername: {
      color: '#111827',

      fontWeight: '700',

      fontSize: 15,
    },


    momentLocation: {
      color: '#006633',

      fontWeight: '600',

      fontSize: 12,

      marginTop: 3,
    },


    momentCaption: {
      color: '#374151',

      fontSize: 13,

      lineHeight: 18,

      marginTop: 7,
    },


    momentDate: {
      color: '#9CA3AF',

      fontSize: 11,

      marginTop: 4,
    },


    reactionRow: {
      flexDirection: 'row',

      justifyContent:
        'space-between',

      marginTop: 11,
    },


    reactionButton: {
      minWidth: 43,

      height: 34,

      paddingHorizontal: 6,

      borderRadius: 17,

      backgroundColor:
        '#FFFFFF',

      flexDirection: 'row',

      alignItems:
        'center',

      justifyContent:
        'center',

      borderWidth: 1,

      borderColor:
        '#E5E7EB',
    },


    reactionButtonSelected: {
      backgroundColor:
        '#E7F3EB',

      borderColor:
        '#006633',
    },


    reactionEmoji: {
      fontSize: 16,
    },


    reactionCount: {
      fontSize: 10,

      marginLeft: 2,

      color: '#6B7280',

      fontWeight: '600',
    },


    reactionCountSelected: {
      color: '#006633',
    },


    encouragementBox: {
      marginTop: 12,

      paddingTop: 12,

      borderTopWidth: 1,

      borderTopColor:
        '#E5E7EB',
    },


    encouragementTitle: {
      color: '#006633',

      fontSize: 13,

      fontWeight: '700',

      marginBottom: 7,
    },


    encouragementInput: {
      backgroundColor:
        '#FFFFFF',

      borderWidth: 1,

      borderColor:
        '#D1D5DB',

      borderRadius: 11,

      paddingHorizontal: 11,

      paddingVertical: 9,

      color: '#111827',

      fontSize: 13,
    },


    encouragementFooter: {
      flexDirection: 'row',

      justifyContent:
        'space-between',

      alignItems:
        'center',

      marginTop: 7,
    },


    characterCount: {
      color: '#9CA3AF',

      fontSize: 11,
    },


    sendEncouragementButton: {
      backgroundColor:
        '#006633',

      borderRadius: 10,

      paddingHorizontal: 16,

      paddingVertical: 8,

      minWidth: 62,

      alignItems:
        'center',
    },


    sendEncouragementText: {
      color: '#FFFFFF',

      fontSize: 12,

      fontWeight: '700',
    },


    sentBox: {
      backgroundColor:
        '#E7F3EB',

      borderRadius: 11,

      padding: 10,

      marginTop: 12,
    },


    sentTitle: {
      color: '#006633',

      fontWeight: '700',

      fontSize: 12,
    },


    sentText: {
      color: '#374151',

      fontSize: 12,

      marginTop: 4,

      lineHeight: 17,
    },


    receivedBox: {
      backgroundColor:
        '#E7F3EB',

      borderRadius: 12,

      padding: 11,

      marginTop: 12,
    },


    receivedTitle: {
      color: '#006633',

      fontWeight: '700',

      fontSize: 13,

      marginBottom: 7,
    },


    receivedMessage: {
      backgroundColor:
        '#FFFFFF',

      borderRadius: 9,

      padding: 8,

      marginTop: 6,
    },


    receivedUsername: {
      color: '#006633',

      fontWeight: '700',

      fontSize: 11,
    },


    receivedText: {
      color: '#374151',

      fontSize: 12,

      lineHeight: 17,

      marginTop: 2,
    },


    strangerNotice: {
      color: '#9CA3AF',

      fontSize: 11,

      lineHeight: 16,

      textAlign: 'center',

      marginTop: 10,
    },


    fullShareButton: {
      backgroundColor:
        '#006633',

      borderRadius: 13,

      marginHorizontal: 18,

      marginTop: 14,

      paddingVertical: 13,

      alignItems:
        'center',
    },


    fullShareButtonText: {
      color: '#FFFFFF',

      fontWeight: '700',
    },


    noMoments: {
      alignItems:
        'center',

      paddingVertical: 20,
    },


    noMomentsEmoji: {
      fontSize: 34,
    },


    noMomentsTitle: {
      fontWeight: '700',

      color: '#111827',

      marginTop: 7,
    },


    noMomentsText: {
      color: '#6B7280',

      marginTop: 4,

      fontSize: 13,
    },


    locationCard: {
      position:
        'absolute',

      left: 18,

      right: 18,

      bottom: 20,

      backgroundColor:
        '#FFFFFF',

      borderRadius: 20,

      padding: 20,

      elevation: 6,
    },


    locationHeader: {
      flexDirection: 'row',

      justifyContent:
        'space-between',

      alignItems:
        'flex-start',
    },


    locationTextArea: {
      flex: 1,

      paddingRight: 10,
    },


    locationName: {
      fontSize: 20,

      fontWeight: '700',

      color: '#111827',
    },


    locationCategory: {
      color: '#6B7280',

      marginTop: 3,
    },


    closeButton: {
      fontSize: 20,

      color: '#6B7280',

      padding: 4,
    },


    activityRow: {
      flexDirection: 'row',

      alignItems:
        'center',

      marginTop: 18,

      marginBottom: 18,

      backgroundColor:
        '#F7F8FA',

      borderRadius: 14,

      padding: 12,
    },


    activityStat: {
      alignItems:
        'center',

      minWidth: 60,
    },


    activityNumber: {
      fontSize: 22,

      fontWeight: '700',

      color: '#006633',
    },


    activityLabel: {
      color: '#6B7280',

      fontSize: 10,

      marginTop: 2,

      textAlign:
        'center',
    },


    activityDivider: {
      width: 1,

      height: 42,

      backgroundColor:
        '#E5E7EB',

      marginHorizontal: 9,
    },


    activityMessage: {
      flex: 1,
    },


    activityMessageText: {
      color: '#374151',

      fontSize: 12,

      lineHeight: 17,
    },


    peopleSection: {
      backgroundColor:
        '#F7F8FA',

      borderRadius: 14,

      padding: 12,

      marginBottom: 14,
    },


    peopleTitle: {
      color: '#111827',

      fontSize: 13,

      fontWeight: '700',
    },


    peopleEmpty: {
      color: '#6B7280',

      fontSize: 12,

      marginTop: 7,
    },


    peoplePills: {
      flexDirection: 'row',

      flexWrap: 'wrap',

      gap: 7,

      marginTop: 8,
    },


    personPill: {
      backgroundColor:
        '#E7F3EB',

      borderRadius: 999,

      borderWidth: 1,

      borderColor: '#006633',

      paddingHorizontal: 9,

      paddingVertical: 5,
    },


    personPillText: {
      color: '#006633',

      fontSize: 11,

      fontWeight: '700',
    },


    checkInButton: {
      backgroundColor:
        '#006633',

      borderRadius: 14,

      paddingVertical: 15,

      alignItems:
        'center',
    },


    checkInButtonText: {
      color: '#FFFFFF',

      fontSize: 16,

      fontWeight: '700',
    },


    checkedInBadge: {
      backgroundColor:
        '#E7F3EB',

      borderRadius: 14,

      paddingVertical: 13,

      alignItems:
        'center',

      marginBottom: 10,
    },


    checkedInText: {
      color: '#006633',

      fontSize: 15,

      fontWeight: '700',
    },


    endButton: {
      borderWidth: 1,

      borderColor:
        '#DC2626',

      borderRadius: 14,

      paddingVertical: 13,

      alignItems:
        'center',
    },


    endButtonText: {
      color: '#DC2626',

      fontSize: 15,

      fontWeight: '700',
    },


    expirationText: {
      textAlign:
        'center',

      color: '#9CA3AF',

      fontSize: 12,

      marginTop: 10,
    },
  });