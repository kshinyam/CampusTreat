import {
  createElement,
  useCallback,
  useEffect,
  useMemo,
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

import 'leaflet/dist/leaflet.css';
import './CampusMap.web.css';

import {
  supabase,
} from '../lib/supabase';

import {
  useAppTheme,
} from '../context/ThemeContext';

import type {
  AppTheme,
} from '../lib/theme';


type LeafletModule =
  typeof import('leaflet');


type LeafletMap =
  import('leaflet').Map;


type LeafletLayerGroup =
  import('leaflet').LayerGroup;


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


type TreatMoment = {
  id: string;

  user_id: string;

  location_id: string;

  image_path: string;

  caption:
    | string
    | null;

  created_at: string;

  username: string;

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


const GMU_CENTER = {
  latitude:
    38.8304,

  longitude:
    -77.307,
};


const CELEBRATION_EMOJI =
  String.fromCodePoint(
    0x1f389
  );


const LOCATION_EMOJI =
  String.fromCodePoint(
    0x1f4cd
  );


const GREEN_HEART_EMOJI =
  String.fromCodePoint(
    0x1f49a
  );


const MESSAGE_EMOJI =
  String.fromCodePoint(
    0x1f4ac
  );


const REACTIONS = [
  String.fromCodePoint(
    0x1f44f
  ),

  String.fromCodePoint(
    0x1f525
  ),

  String.fromCodePoint(
    0x1f4aa
  ),

  String.fromCodePoint(
    0x1f3af
  ),

  CELEBRATION_EMOJI,
] as const;


const REACTION_OPTIONS = [
  {
    reaction:
      REACTIONS[0],

    label:
      'Clap',
  },

  {
    reaction:
      REACTIONS[1],

    label:
      'Fire',
  },

  {
    reaction:
      REACTIONS[2],

    label:
      'Strong',
  },

  {
    reaction:
      REACTIONS[3],

    label:
      'Focus',
  },

  {
    reaction:
      REACTIONS[4],

    label:
      'Celebrate',
  },
] as const;


export default function CampusMapWebScreen() {
  const {
    theme,
    isDark,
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
    myLocationId,
    setMyLocationId,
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
    checkingIn,
    setCheckingIn,
  ] =
    useState<
      string | null
    >(null);


  const [
    reactingKey,
    setReactingKey,
  ] =
    useState<
      string | null
    >(null);


  const [
    deletingMomentId,
    setDeletingMomentId,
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


  const [
    mapReady,
    setMapReady,
  ] =
    useState(false);


  const mapContainerRef =
    useRef<any>(
      null
    );


  const leafletModuleRef =
    useRef<
      LeafletModule | null
    >(null);


  const leafletMapRef =
    useRef<
      LeafletMap | null
    >(null);


  const markerLayerRef =
    useRef<
      LeafletLayerGroup | null
    >(null);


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


          await supabase
            .realtime
            .setAuth();


          if (
            !active
          ) {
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


      void connectRealtime();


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
          void supabase
            .removeChannel(
              campusChannel
            );
        }


        if (
          notificationChannel
        ) {
          void supabase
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
          void loadMapData();
        },

        350
      );
  }


  useEffect(() => {
    if (
      loading ||
      typeof window ===
        'undefined' ||
      !mapContainerRef.current ||
      leafletMapRef.current
    ) {
      return;
    }


    let cancelled =
      false;


    async function createMap() {
      try {
        const L =
          await import(
            'leaflet'
          );


        if (
          cancelled ||
          !mapContainerRef.current ||
          leafletMapRef.current
        ) {
          return;
        }


        leafletModuleRef.current =
          L;


        const map =
          L.map(
            mapContainerRef.current,

            {
              zoomControl:
                true,

              attributionControl:
                true,

              minZoom:
                14,

              maxZoom:
                19,
            }
          );


        map.setView(
          [
            GMU_CENTER.latitude,
            GMU_CENTER.longitude,
          ],

          16
        );


        L.tileLayer(
          'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',

          {
            maxZoom:
              19,

            attribution:
              '© OpenStreetMap contributors',
          }
        ).addTo(
          map
        );


        const markerLayer =
          L.layerGroup()
            .addTo(
              map
            );


        leafletMapRef.current =
          map;


        markerLayerRef.current =
          markerLayer;


        setMapReady(
          true
        );


        window.setTimeout(
          () => {
            map.invalidateSize();
          },

          0
        );
      } catch (
        error
      ) {
        console.error(
          'Could not initialize Leaflet map:',

          error
        );
      }
    }


    void createMap();


    return () => {
      cancelled =
        true;


      if (
        leafletMapRef.current
      ) {
        leafletMapRef.current
          .remove();


        leafletMapRef.current =
          null;
      }


      markerLayerRef.current =
        null;


      leafletModuleRef.current =
        null;


      setMapReady(
        false
      );
    };
  }, [
    loading,
  ]);


  useEffect(() => {
    if (
      !mapReady ||
      !leafletModuleRef.current ||
      !leafletMapRef.current ||
      !markerLayerRef.current
    ) {
      return;
    }


    const L =
      leafletModuleRef.current;


    const map =
      leafletMapRef.current;


    const markerLayer =
      markerLayerRef.current;


    markerLayer.clearLayers();


    locations.forEach(
      (
        location
      ) => {
        const count =
          getActiveCount(
            location.id
          );


        const checkedIn =
          myLocationId ===
          location.id;


        const markerClasses = [
          'campus-map-marker',

          isDark
            ? 'campus-map-marker--dark'
            : '',

          checkedIn
            ? 'campus-map-marker--checked'
            : '',
        ]
          .filter(
            Boolean
          )
          .join(
            ' '
          );


        const markerHtml =
          `
          <div class="${markerClasses}">
            <div class="campus-map-marker__top">
              <span class="campus-map-marker__code">
                ${escapeHtml(
                  getLocationCode(
                    location
                  )
                )}
              </span>

              <span class="campus-map-marker__count">
                ${count}
              </span>
            </div>

            <span class="campus-map-marker__label">
              ${escapeHtml(
                location.short_name
              )}
            </span>
          </div>
          `;


        const icon =
          L.divIcon({
            className:
              'campus-map-marker-wrapper',

            html:
              markerHtml,

            iconSize: [
              88,
              52,
            ],

            iconAnchor: [
              44,
              52,
            ],
          });


        const marker =
          L.marker(
            [
              location.latitude,
              location.longitude,
            ],

            {
              icon,

              keyboard:
                true,

              title:
                `${location.name}: ${count} active`,
            }
          );


        marker.on(
          'click',

          () => {
            setSelectedLocation(
              location
            );


            map.flyTo(
              [
                location.latitude,
                location.longitude,
              ],

              18,

              {
                duration:
                  0.6,
              }
            );
          }
        );


        marker.addTo(
          markerLayer
        );
      }
    );
  }, [
    mapReady,
    locations,
    activity,
    myLocationId,
    isDark,
  ]);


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


      const loadedLocations =
        (
          locationData ??
          []
        ) as CampusLocation[];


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


      const activityMap:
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
          activityMap[
            row.location_id
          ] =
            Number(
              row.active_count
            );
        }
      );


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

            new Date()
              .toISOString()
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


      const {
        data:
          rawMoments,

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
            location_id,
            image_path,
            caption,
            created_at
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


      const momentRows =
        rawMoments ??
        [];


      const momentIds =
        momentRows.map(
          (
            moment
          ) =>
            moment.id
        );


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


      const socialUserIds =
        Array.from(
          new Set([
            ...momentRows.map(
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
              socialUserIds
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
              profile.username ??
              'Patriot';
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


      const formattedMoments =
        await Promise.all(
          momentRows.map(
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
                  'Could not load TREAT image:',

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
        loadedLocations
      );


      setActivity(
        activityMap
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
        formattedMoments
      );


      setReactions(
        reactionData
      );


      setEncouragements(
        formattedEncouragements
      );


      setFriendIds(
        acceptedFriendIds
      );


      setUnreadCount(
        unreadNotificationCount ??
        0
      );


      if (
        myCheckin
          ?.location_id
      ) {
        const checkedLocation =
          loadedLocations
            .find(
              (
                location
              ) =>
                location.id ===
                myCheckin
                  .location_id
            );


        if (
          checkedLocation
        ) {
          setSelectedLocation(
            (
              current
            ) =>
              current ??
              checkedLocation
          );
        }
      }
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not load campus activity',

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


    await loadMapData();
  }


  function getReactionCount(
    momentId:
      string,

    reaction:
      string
  ) {
    return reactions
      .filter(
        (
          item
        ) =>
          item.moment_id ===
            momentId &&
          item.reaction ===
            reaction
      )
      .length;
  }


  function getMyReaction(
    momentId:
      string
  ) {
    return reactions
      .find(
        (
          reaction
        ) =>
          reaction.moment_id ===
            momentId &&
          reaction.user_id ===
            currentUserId
      )
      ?.reaction;
  }


  function getMyEncouragement(
    momentId:
      string
  ) {
    return encouragements
      .find(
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
    momentId:
      string
  ) {
    return encouragements
      .filter(
        (
          encouragement
        ) =>
          encouragement.moment_id ===
          momentId
      );
  }


  async function reactToMoment(
    momentId:
      string,

    reaction:
      string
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
        'Encouragement sent',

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


  async function performDeleteMoment(
    moment:
      TreatMoment
  ) {
    if (
      !currentUserId ||
      moment.user_id !==
        currentUserId
    ) {
      return;
    }


    try {
      setDeletingMomentId(
        moment.id
      );


      const {
        data:
          deletedRows,

        error:
          deleteError,
      } =
        await supabase
          .from(
            'treat_moments'
          )
          .delete()
          .eq(
            'id',
            moment.id
          )
          .eq(
            'user_id',
            currentUserId
          )
          .select(
            'id'
          );


      if (
        deleteError
      ) {
        throw deleteError;
      }


      if (
        !deletedRows ||
        deletedRows.length ===
          0
      ) {
        throw new Error(
          'The post was not deleted. Check the owner DELETE policy for treat_moments in Supabase.'
        );
      }


      setMoments(
        (
          current
        ) =>
          current.filter(
            (
              currentMoment
            ) =>
              currentMoment.id !==
              moment.id
          )
      );


      setReactions(
        (
          current
        ) =>
          current.filter(
            (
              reaction
            ) =>
              reaction.moment_id !==
              moment.id
          )
      );


      setEncouragements(
        (
          current
        ) =>
          current.filter(
            (
              encouragement
            ) =>
              encouragement.moment_id !==
              moment.id
          )
      );


      if (
        moment.image_path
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
            .remove([
              moment.image_path,
            ]);


        if (
          storageError
        ) {
          console.warn(
            'The TREAT Moment was deleted, but the image could not be removed:',
            storageError.message
          );
        }
      }
    } catch (
      error: any
    ) {
      window.alert(
        `Could not delete TREAT Moment\n\n${error.message}`
      );
    } finally {
      setDeletingMomentId(
        null
      );
    }
  }


  function deleteMoment(
    moment:
      TreatMoment
  ) {
    if (
      !currentUserId ||
      moment.user_id !==
        currentUserId
    ) {
      return;
    }


    const confirmed =
      window.confirm(
        'Delete this TREAT Moment? This cannot be undone.'
      );


    if (
      !confirmed
    ) {
      return;
    }


    void performDeleteMoment(
      moment
    );
  }


  async function checkIn(
    location:
      CampusLocation
  ) {
    try {
      setCheckingIn(
        location.id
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


      setSelectedLocation(
        location
      );


      await loadMapData();


      focusLocation(
        location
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
        null
      );
    }
  }


  async function endCheckIn() {
    try {
      setCheckingIn(
        'ending'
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
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not end check-in',

        error.message
      );
    } finally {
      setCheckingIn(
        null
      );
    }
  }


  function focusLocation(
    location:
      CampusLocation
  ) {
    setSelectedLocation(
      location
    );


    leafletMapRef.current
      ?.flyTo(
        [
          location.latitude,
          location.longitude,
        ],

        18,

        {
          duration:
            0.6,
        }
      );
  }


  function centerCampus() {
    leafletMapRef.current
      ?.flyTo(
        [
          GMU_CENTER.latitude,
          GMU_CENTER.longitude,
        ],

        16,

        {
          duration:
            0.6,
        }
      );


    setSelectedLocation(
      null
    );
  }


  function getActiveCount(
    locationId:
      string
  ) {
    return (
      activity[
        locationId
      ] ??
      0
    );
  }


  function getMomentCount(
    locationId:
      string
  ) {
    return moments
      .filter(
        (
          moment
        ) =>
          moment.location_id ===
          locationId
      )
      .length;
  }


  function getPeopleAtLocation(
    locationId:
      string
  ) {
    return activeCheckins
      .filter(
        (
          checkin
        ) =>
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
          value
        ) =>
          total +
          value,

        0
      );
  }


  function getLocationName(
    locationId:
      string
  ) {
    return (
      locations.find(
        (
          location
        ) =>
          location.id ===
          locationId
      )
        ?.short_name ??
      'GMU'
    );
  }


  function getLocationCode(
    location:
      CampusLocation
  ) {
    const source =
      location.short_name ||
      location.name;


    const words =
      source
        .trim()
        .split(
          /\s+/
        );


    if (
      words.length >
      1
    ) {
      return words
        .map(
          (
            word
          ) =>
            word.charAt(
              0
            )
        )
        .join(
          ''
        )
        .slice(
          0,
          3
        )
        .toUpperCase();
    }


    return source
      .slice(
        0,
        3
      )
      .toUpperCase();
  }


  function escapeHtml(
    value:
      string
  ) {
    return value
      .replace(
        /&/g,

        '&amp;'
      )
      .replace(
        /</g,

        '&lt;'
      )
      .replace(
        />/g,

        '&gt;'
      )
      .replace(
        /"/g,

        '&quot;'
      )
      .replace(
        /'/g,

        '&#039;'
      );
  }


  function formatMomentDate(
    value:
      string
  ) {
    return new Date(
      value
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
          Loading GMU campus...
        </Text>
      </View>
    );
  }


  const totalActive =
    getTotalActive();


  const selectedActive =
    selectedLocation
      ? getActiveCount(
          selectedLocation.id
        )
      : 0;


  const selectedTreats =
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


  const selectedIsMine =
    selectedLocation
      ? myLocationId ===
        selectedLocation.id
      : false;


  const mapClassName =
    isDark
      ? 'campus-leaflet-map campus-leaflet-map--dark'
      : 'campus-leaflet-map campus-leaflet-map--light';


  return (
    <ScrollView
      style={
        styles.container
      }
      contentContainerStyle={
        styles.content
      }
    >
      <View
        style={
          styles.hero
        }
      >
        <View
          style={
            styles.heroText
          }
        >
          <Text
            style={
              styles.eyebrow
            }
          >
            CAMPUS TREAT
          </Text>

          <Text
            style={
              styles.title
            }
          >
            GMU Campus Activity
          </Text>

          <Text
            style={
              styles.subtitle
            }
          >
            Find productive areas
            around campus, check in,
            and see where students
            are getting things done.
          </Text>
        </View>


        <View
          style={
            styles.heroSide
          }
        >
          <View
            style={
              styles.activeSummary
            }
          >
            <Text
              style={
                styles.activeNumber
              }
            >
              {
                totalActive
              }
            </Text>

            <Text
              style={
                styles.activeLabel
              }
            >
              {totalActive ===
              1
                ? 'student active'
                : 'students active'}
            </Text>
          </View>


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
              Notifications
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
                  99
                    ? '99+'
                    : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>


      <View
        style={
          styles.privacyBanner
        }
      >
        <View
          style={
            styles.privacyTag
          }
        >
          <Text
            style={
              styles.privacyTagText
            }
          >
            PRIVATE
          </Text>
        </View>


        <View
          style={
            styles.privacyContent
          }
        >
          <Text
            style={
              styles.privacyTitle
            }
          >
            Building-level campus check-ins
          </Text>

          <Text
            style={
              styles.privacyText
            }
          >
            Check-ins show public usernames
            at a campus building. Exact GPS
            locations are never shared.
          </Text>
        </View>
      </View>


      <View
        style={
          styles.sectionHeader
        }
      >
        <View>
          <Text
            style={
              styles.sectionTitle
            }
          >
            Live GMU Map
          </Text>

          <Text
            style={
              styles.sectionSubtitle
            }
          >
            Select a marker to see
            activity or check in.
          </Text>
        </View>


        <View
          style={
            styles.mapActions
          }
        >
          <TouchableOpacity
            style={
              styles.secondaryButton
            }
            onPress={
              centerCampus
            }
          >
            <Text
              style={
                styles.secondaryButtonText
              }
            >
              Center Campus
            </Text>
          </TouchableOpacity>


          <TouchableOpacity
            style={
              styles.refreshButton
            }
            onPress={
              refresh
            }
            disabled={
              refreshing
            }
          >
            {refreshing ? (
              <ActivityIndicator
                size="small"
                color={
                  theme.colors.primary
                }
              />
            ) : (
              <Text
                style={
                  styles.refreshText
                }
              >
                Refresh
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>


      <View
        style={
          styles.mapCard
        }
      >
        {createElement(
          'div',

          {
            ref:
              mapContainerRef,

            className:
              mapClassName,

            role:
              'application',

            'aria-label':
              'Interactive George Mason University Fairfax campus activity map',
          }
        )}
      </View>


      <Text
        style={
          styles.mapNote
        }
      >
        Building markers represent
        approximate building centers.
        Activity is shown only as
        aggregate building-level counts.
      </Text>


      {selectedLocation && (
        <View
          style={
            styles.selectedCard
          }
        >
          <View
            style={
              styles.selectedHeader
            }
          >
            <View
              style={
                styles.locationCode
              }
            >
              <Text
                style={
                  styles.locationCodeText
                }
              >
                {
                  getLocationCode(
                    selectedLocation
                  )
                }
              </Text>
            </View>


            <View
              style={
                styles.selectedInfo
              }
            >
              <Text
                style={
                  styles.selectedName
                }
              >
                {
                  selectedLocation.name
                }
              </Text>

              <Text
                style={
                  styles.selectedCategory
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
                  styles.closeText
                }
              >
                Close
              </Text>
            </TouchableOpacity>
          </View>


          <View
            style={
              styles.selectedStats
            }
          >
            <View
              style={
                styles.selectedStat
              }
            >
              <Text
                style={
                  styles.selectedStatNumber
                }
              >
                {
                  selectedActive
                }
              </Text>

              <Text
                style={
                  styles.selectedStatLabel
                }
              >
                students active
              </Text>
            </View>


            <View
              style={
                styles.statDivider
              }
            />


            <View
              style={
                styles.selectedStat
              }
            >
              <Text
                style={
                  styles.selectedStatNumber
                }
              >
                {
                  selectedTreats
                }
              </Text>

              <Text
                style={
                  styles.selectedStatLabel
                }
              >
                recent TREATs
              </Text>
            </View>
          </View>


          <View
            style={
              styles.peopleCard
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


          {selectedIsMine ? (
            <View
              style={
                styles.checkedRow
              }
            >
              <View
                style={
                  styles.checkedStatus
                }
              >
                <Text
                  style={
                    styles.checkedStatusText
                  }
                >
                  You are checked in here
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
                  checkingIn !==
                  null
                }
              >
                {checkingIn ===
                'ending' ? (
                  <ActivityIndicator
                    color={
                      theme.colors.danger
                    }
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
            </View>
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
                checkingIn !==
                null
              }
            >
              {checkingIn ===
              selectedLocation.id ? (
                <ActivityIndicator
                  color={
                    theme.colors
                      .primaryText
                  }
                />
              ) : (
                <Text
                  style={
                    styles.checkInButtonText
                  }
                >
                  Check In Here
                </Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      )}


      <View
        style={
          styles.sectionHeader
        }
      >
        <View>
          <Text
            style={
              styles.sectionTitle
            }
          >
            Fairfax Campus
          </Text>

          <Text
            style={
              styles.sectionSubtitle
            }
          >
            Browse Campus TREAT
            locations.
          </Text>
        </View>
      </View>


      <View
        style={
          styles.locationGrid
        }
      >
        {locations.map(
          (
            location
          ) => {
            const activeCount =
              getActiveCount(
                location.id
              );


            const treatCount =
              getMomentCount(
                location.id
              );


            const peopleHere =
              getPeopleAtLocation(
                location.id
              );


            const checkedIn =
              myLocationId ===
              location.id;


            return (
              <View
                key={
                  location.id
                }
                style={[
                  styles.locationCard,

                  checkedIn &&
                    styles.locationCardActive,
                ]}
              >
                <View
                  style={
                    styles.locationTop
                  }
                >
                  <View
                    style={[
                      styles.locationIcon,

                      checkedIn &&
                        styles.locationIconActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.locationIconText,

                        checkedIn &&
                          styles.locationIconTextActive,
                      ]}
                    >
                      {
                        getLocationCode(
                          location
                        )
                      }
                    </Text>
                  </View>


                  {checkedIn && (
                    <View
                      style={
                        styles.checkedPill
                      }
                    >
                      <Text
                        style={
                          styles.checkedPillText
                        }
                      >
                        CHECKED IN
                      </Text>
                    </View>
                  )}
                </View>


                <Text
                  style={
                    styles.locationName
                  }
                >
                  {
                    location.name
                  }
                </Text>


                <Text
                  style={
                    styles.locationCategory
                  }
                >
                  {
                    location.category
                  }
                </Text>


                <View
                  style={
                    styles.locationStats
                  }
                >
                  <View
                    style={
                      styles.stat
                    }
                  >
                    <Text
                      style={
                        styles.statNumber
                      }
                    >
                      {
                        activeCount
                      }
                    </Text>

                    <Text
                      style={
                        styles.statLabel
                      }
                    >
                      active now
                    </Text>
                  </View>


                  <View
                    style={
                      styles.statDivider
                    }
                  />


                  <View
                    style={
                      styles.stat
                    }
                  >
                    <Text
                      style={
                        styles.statNumber
                      }
                    >
                      {
                        treatCount
                      }
                    </Text>

                    <Text
                      style={
                        styles.statLabel
                      }
                    >
                      recent TREATs
                    </Text>
                  </View>
                </View>


                <View
                  style={
                    styles.locationPeople
                  }
                >
                  <Text
                    style={
                      styles.locationPeopleTitle
                    }
                  >
                    Who is here
                  </Text>

                  {peopleHere.length ===
                  0 ? (
                    <Text
                      style={
                        styles.locationPeopleEmpty
                      }
                    >
                      No one checked in
                    </Text>
                  ) : (
                    <View
                      style={
                        styles.peoplePills
                      }
                    >
                      {peopleHere.map(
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


                <TouchableOpacity
                  style={
                    styles.viewMapButton
                  }
                  onPress={() =>
                    focusLocation(
                      location
                    )
                  }
                >
                  <Text
                    style={
                      styles.viewMapText
                    }
                  >
                    View on Map
                  </Text>
                </TouchableOpacity>
              </View>
            );
          }
        )}
      </View>


      <View
        style={
          styles.sectionHeader
        }
      >
        <View>
          <Text
            style={
              styles.sectionTitle
            }
          >
            Recent TREAT Moments
          </Text>

          <Text
            style={
              styles.sectionSubtitle
            }
          >
            Students celebrating
            goals they completed.
          </Text>
        </View>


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
            {
              CELEBRATION_EMOJI
            }{' '}
            Share TREAT
          </Text>
        </TouchableOpacity>
      </View>


      {moments.length ===
      0 ? (
        <View
          style={
            styles.emptyMoments
          }
        >
          <Text
            style={
              styles.emptyMark
            }
          >
            {
              CELEBRATION_EMOJI
            }
          </Text>

          <Text
            style={
              styles.emptyTitle
            }
          >
            No TREAT Moments yet
          </Text>

          <Text
            style={
              styles.emptyText
            }
          >
            Complete a goal and
            celebrate your reward.
          </Text>
        </View>
      ) : (
        <View
          style={
            styles.momentGrid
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
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={
                        styles.noImage
                      }
                    >
                      <Text
                        style={
                          styles.noImageText
                        }
                      >
                        TREAT
                      </Text>
                    </View>
                  )}


                  <View
                    style={
                      styles.momentBody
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
                      {
                        LOCATION_EMOJI
                      }{' '}
                      {
                        getLocationName(
                          moment.location_id
                        )
                      }
                    </Text>

                    <Text
                      style={
                        styles.momentCaption
                      }
                    >
                      {moment.caption ||
                        `TREAT earned! ${CELEBRATION_EMOJI}`}
                    </Text>

                    <Text
                      style={
                        styles.momentDate
                      }
                    >
                      {
                        formatMomentDate(
                          moment.created_at
                        )
                      }
                    </Text>


                    <View
                      style={
                        styles.reactionSection
                      }
                    >
                      <Text
                        style={
                          styles.reactionTitle
                        }
                      >
                        React
                      </Text>

                      <Text
                        style={
                          styles.reactionHint
                        }
                      >
                        Choose one positive
                        reaction.
                      </Text>

                      <View
                        style={
                          styles.reactionRow
                        }
                      >
                        {REACTION_OPTIONS.map(
                          (
                            option
                          ) => {
                            const reaction =
                              option.reaction;


                            const count =
                              getReactionCount(
                                moment.id,

                                reaction
                              );


                            const selected =
                              myReaction ===
                              reaction;


                            const actionKey =
                              `${moment.id}-${reaction}`;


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
                                    actionKey
                                }
                              >
                                {reactingKey ===
                                actionKey ? (
                                  <ActivityIndicator
                                    size="small"
                                    color={
                                      selected
                                        ? theme.colors.primaryText
                                        : theme.colors.primary
                                    }
                                  />
                                ) : (
                                  <>
                                    <Text
                                      style={
                                        styles.reactionEmoji
                                      }
                                    >
                                      {
                                        reaction
                                      }
                                    </Text>

                                    <Text
                                      style={[
                                        styles.reactionLabel,

                                        selected &&
                                          styles.reactionLabelSelected,
                                      ]}
                                    >
                                      {
                                        option.label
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
                                  </>
                                )}
                              </TouchableOpacity>
                            );
                          }
                        )}
                      </View>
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
                          {
                            GREEN_HEART_EMOJI
                          } Friend encouragement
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
                          {
                            MESSAGE_EMOJI
                          } Encourage your friend
                        </Text>

                        <TextInput
                          style={
                            styles.encouragementInput
                          }
                          placeholder="You got this!"
                          placeholderTextColor={
                            theme.colors.textMuted
                          }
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
                          selectionColor={
                            theme.colors.primary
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
                            style={[
                              styles.sendEncouragementButton,

                              !draft.trim() &&
                                styles.sendEncouragementButtonDisabled,
                            ]}
                            onPress={() =>
                              sendEncouragement(
                                moment
                              )
                            }
                            disabled={
                              sendingEncouragement ===
                                moment.id ||
                              !draft.trim()
                            }
                          >
                            {sendingEncouragement ===
                            moment.id ? (
                              <ActivityIndicator
                                size="small"
                                color={
                                  theme.colors.primaryText
                                }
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
                          Encouragement sent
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
                        Preset reactions only.
                        Become friends to send
                        a custom message.
                      </Text>
                    )}


                    {isMyMoment && (
                      <View
                        style={
                          styles.ownerActions
                        }
                      >
                        <Text
                          style={
                            styles.yourMoment
                          }
                        >
                          Your TREAT
                        </Text>

                        <TouchableOpacity
                          style={[
                            styles.deleteMomentButton,

                            deletingMomentId ===
                              moment.id &&
                              styles.deleteMomentButtonDisabled,
                          ]}
                          onPress={() =>
                            deleteMoment(
                              moment
                            )
                          }
                          disabled={
                            deletingMomentId ===
                            moment.id
                          }
                        >
                          {deletingMomentId ===
                          moment.id ? (
                            <ActivityIndicator
                              size="small"
                              color={
                                theme.colors.danger
                              }
                            />
                          ) : (
                            <Text
                              style={
                                styles.deleteMomentText
                              }
                            >
                              Delete Post
                            </Text>
                          )}
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </View>
              );
            }
          )}
        </View>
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
        1180,

      alignSelf:
        'center',

      paddingHorizontal:
        24,

      paddingTop:
        48,

      paddingBottom:
        80,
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


    hero: {
      backgroundColor:
        theme.colors.hero,

      borderRadius:
        24,

      padding:
        32,

      flexDirection:
        'row',

      alignItems:
        'center',

      justifyContent:
        'space-between',

      flexWrap:
        'wrap',

      gap:
        18,

      marginBottom:
        18,

      borderWidth:
        theme.mode ===
        'dark'
          ? 1
          : 0,

      borderColor:
        theme.colors.border,
    },


    heroText: {
      flex:
        1,

      paddingRight:
        30,
    },


    eyebrow: {
      color:
        theme.colors.heroSubtext,

      fontSize:
        12,

      fontWeight:
        '800',

      letterSpacing:
        1.5,

      marginBottom:
        8,
    },


    title: {
      color:
        theme.colors.heroText,

      fontSize:
        34,

      fontWeight:
        '800',
    },


    subtitle: {
      color:
        theme.colors.heroSubtext,

      fontSize:
        15,

      lineHeight:
        23,

      marginTop:
        10,

      maxWidth:
        610,
    },


    heroSide: {
      minWidth:
        170,

      gap:
        10,
    },


    activeSummary: {
      minWidth:
        150,

      backgroundColor:
        theme.colors.surface,

      borderRadius:
        18,

      padding:
        20,

      alignItems:
        'center',

      borderWidth:
        1,

      borderColor:
        theme.colors.border,
    },


    activeNumber: {
      color:
        theme.colors.primary,

      fontSize:
        38,

      fontWeight:
        '800',
    },


    activeLabel: {
      color:
        theme.colors.textSecondary,

      fontSize:
        12,

      fontWeight:
        '600',

      marginTop:
        3,
    },


    notificationButton: {
      minHeight:
        44,

      backgroundColor:
        theme.colors.surface,

      borderWidth:
        1,

      borderColor:
        theme.colors.border,

      borderRadius:
        14,

      paddingHorizontal:
        14,

      flexDirection:
        'row',

      alignItems:
        'center',

      justifyContent:
        'center',

      gap:
        8,
    },


    notificationButtonText: {
      color:
        theme.colors.text,

      fontSize:
        12,

      fontWeight:
        '700',
    },


    notificationBadge: {
      minWidth:
        22,

      height:
        22,

      borderRadius:
        11,

      paddingHorizontal:
        6,

      backgroundColor:
        theme.colors.danger,

      alignItems:
        'center',

      justifyContent:
        'center',
    },


    notificationBadgeText: {
      color:
        '#FFFFFF',

      fontSize:
        10,

      fontWeight:
        '800',
    },


    privacyBanner: {
      backgroundColor:
        theme.colors.primarySoft,

      borderRadius:
        16,

      padding:
        16,

      marginBottom:
        30,

      flexDirection:
        'row',

      alignItems:
        'center',

      borderWidth:
        1,

      borderColor:
        theme.colors.primarySoftText,
    },


    privacyTag: {
      backgroundColor:
        theme.colors.primary,

      borderRadius:
        8,

      paddingHorizontal:
        10,

      paddingVertical:
        7,

      marginRight:
        13,
    },


    privacyTagText: {
      color:
        theme.colors.primaryText,

      fontSize:
        9,

      fontWeight:
        '800',

      letterSpacing:
        0.7,
    },


    privacyContent: {
      flex:
        1,
    },


    privacyTitle: {
      color:
        theme.colors.primarySoftText,

      fontWeight:
        '700',

      fontSize:
        14,
    },


    privacyText: {
      color:
        theme.colors.textSecondary,

      fontSize:
        13,

      lineHeight:
        19,

      marginTop:
        4,
    },


    sectionHeader: {
      flexDirection:
        'row',

      alignItems:
        'center',

      justifyContent:
        'space-between',

      marginBottom:
        15,

      marginTop:
        12,
    },


    sectionTitle: {
      color:
        theme.colors.text,

      fontSize:
        22,

      fontWeight:
        '800',
    },


    sectionSubtitle: {
      color:
        theme.colors.textMuted,

      marginTop:
        4,

      fontSize:
        13,
    },


    mapActions: {
      flexDirection:
        'row',

      gap:
        8,
    },


    secondaryButton: {
      borderWidth:
        1,

      borderColor:
        theme.colors.borderStrong,

      backgroundColor:
        theme.colors.surface,

      borderRadius:
        12,

      paddingHorizontal:
        16,

      paddingVertical:
        10,
    },


    secondaryButtonText: {
      color:
        theme.colors.textSecondary,

      fontWeight:
        '700',
    },


    refreshButton: {
      borderWidth:
        1,

      borderColor:
        theme.colors.primary,

      backgroundColor:
        theme.colors.surface,

      borderRadius:
        12,

      paddingHorizontal:
        18,

      paddingVertical:
        10,

      minWidth:
        90,

      alignItems:
        'center',
    },


    refreshText: {
      color:
        theme.colors.primary,

      fontWeight:
        '700',
    },


    mapCard: {
      backgroundColor:
        theme.colors.surface,

      borderRadius:
        20,

      padding:
        8,

      borderWidth:
        1,

      borderColor:
        theme.colors.border,
    },


    mapNote: {
      color:
        theme.colors.textMuted,

      fontSize:
        11,

      lineHeight:
        17,

      marginTop:
        8,

      marginBottom:
        16,
    },


    selectedCard: {
      backgroundColor:
        theme.colors.surface,

      borderRadius:
        18,

      borderWidth:
        2,

      borderColor:
        theme.colors.primary,

      padding:
        20,

      marginBottom:
        26,
    },


    selectedHeader: {
      flexDirection:
        'row',

      alignItems:
        'center',
    },


    locationCode: {
      minWidth:
        54,

      height:
        48,

      borderRadius:
        12,

      backgroundColor:
        theme.colors.primary,

      alignItems:
        'center',

      justifyContent:
        'center',

      paddingHorizontal:
        9,

      marginRight:
        13,
    },


    locationCodeText: {
      color:
        theme.colors.primaryText,

      fontWeight:
        '800',

      fontSize:
        12,
    },


    selectedInfo: {
      flex:
        1,
    },


    selectedName: {
      color:
        theme.colors.text,

      fontSize:
        20,

      fontWeight:
        '800',
    },


    selectedCategory: {
      color:
        theme.colors.textMuted,

      marginTop:
        3,

      fontSize:
        12,

      textTransform:
        'capitalize',
    },


    closeText: {
      color:
        theme.colors.textMuted,

      fontSize:
        12,

      fontWeight:
        '700',

      padding:
        6,
    },


    selectedStats: {
      flexDirection:
        'row',

      backgroundColor:
        theme.colors.surfaceSecondary,

      borderRadius:
        13,

      paddingVertical:
        13,

      marginTop:
        17,

      borderWidth:
        1,

      borderColor:
        theme.colors.border,
    },


    selectedStat: {
      flex:
        1,

      alignItems:
        'center',
    },


    selectedStatNumber: {
      color:
        theme.colors.primary,

      fontSize:
        24,

      fontWeight:
        '800',
    },


    selectedStatLabel: {
      color:
        theme.colors.textMuted,

      fontSize:
        11,

      marginTop:
        2,
    },


    checkedRow: {
      flexDirection:
        'row',

      gap:
        10,

      marginTop:
        14,
    },


    checkedStatus: {
      flex:
        1,

      backgroundColor:
        theme.colors.primarySoft,

      borderRadius:
        12,

      paddingVertical:
        12,

      alignItems:
        'center',
    },


    checkedStatusText: {
      color:
        theme.colors.primarySoftText,

      fontWeight:
        '700',
    },


    checkInButton: {
      backgroundColor:
        theme.colors.primary,

      borderRadius:
        12,

      paddingVertical:
        13,

      alignItems:
        'center',

      marginTop:
        14,
    },


    checkInButtonText: {
      color:
        theme.colors.primaryText,

      fontWeight:
        '700',
    },


    endButton: {
      flex:
        1,

      borderWidth:
        1,

      borderColor:
        theme.colors.danger,

      borderRadius:
        12,

      paddingVertical:
        12,

      alignItems:
        'center',
    },


    endButtonText: {
      color:
        theme.colors.danger,

      fontWeight:
        '700',
    },


    peopleCard: {
      backgroundColor:
        theme.colors.surfaceSecondary,

      borderRadius:
        13,

      borderWidth:
        1,

      borderColor:
        theme.colors.border,

      padding:
        13,

      marginTop:
        14,
    },


    peopleTitle: {
      color:
        theme.colors.text,

      fontSize:
        13,

      fontWeight:
        '800',
    },


    peopleEmpty: {
      color:
        theme.colors.textMuted,

      fontSize:
        12,

      marginTop:
        7,
    },


    peoplePills: {
      flexDirection:
        'row',

      flexWrap:
        'wrap',

      gap:
        7,

      marginTop:
        8,
    },


    personPill: {
      backgroundColor:
        theme.colors.primarySoft,

      borderRadius:
        999,

      borderWidth:
        1,

      borderColor:
        theme.colors.primary,

      paddingHorizontal:
        9,

      paddingVertical:
        5,
    },


    personPillText: {
      color:
        theme.colors.primarySoftText,

      fontSize:
        11,

      fontWeight:
        '700',
    },


    locationPeople: {
      marginTop:
        14,
    },


    locationPeopleTitle: {
      color:
        theme.colors.text,

      fontSize:
        12,

      fontWeight:
        '800',
    },


    locationPeopleEmpty: {
      color:
        theme.colors.textMuted,

      fontSize:
        11,

      marginTop:
        5,
    },


    locationGrid: {
      flexDirection:
        'row',

      flexWrap:
        'wrap',

      gap:
        16,

      marginBottom:
        32,
    },


    locationCard: {
      flexGrow:
        1,

      flexBasis:
        290,

      maxWidth:
        370,

      minWidth:
        270,

      backgroundColor:
        theme.colors.surface,

      borderRadius:
        18,

      borderWidth:
        1,

      borderColor:
        theme.colors.border,

      padding:
        20,
    },


    locationCardActive: {
      borderColor:
        theme.colors.primary,

      borderWidth:
        2,

      backgroundColor:
        theme.colors.primarySoft,
    },


    locationTop: {
      flexDirection:
        'row',

      justifyContent:
        'space-between',

      alignItems:
        'center',

      marginBottom:
        13,
    },


    locationIcon: {
      minWidth:
        54,

      height:
        45,

      paddingHorizontal:
        10,

      borderRadius:
        12,

      backgroundColor:
        theme.colors.primarySoft,

      alignItems:
        'center',

      justifyContent:
        'center',
    },


    locationIconActive: {
      backgroundColor:
        theme.colors.primary,
    },


    locationIconText: {
      color:
        theme.colors.primarySoftText,

      fontSize:
        12,

      fontWeight:
        '800',

      letterSpacing:
        0.5,
    },


    locationIconTextActive: {
      color:
        theme.colors.primaryText,
    },


    checkedPill: {
      backgroundColor:
        theme.colors.primary,

      borderRadius:
        999,

      paddingHorizontal:
        10,

      paddingVertical:
        5,
    },


    checkedPillText: {
      color:
        theme.colors.primaryText,

      fontSize:
        9,

      fontWeight:
        '800',

      letterSpacing:
        0.5,
    },


    locationName: {
      color:
        theme.colors.text,

      fontSize:
        18,

      fontWeight:
        '800',
    },


    locationCategory: {
      color:
        theme.colors.textMuted,

      marginTop:
        3,

      fontSize:
        12,

      textTransform:
        'capitalize',
    },


    locationStats: {
      flexDirection:
        'row',

      alignItems:
        'center',

      backgroundColor:
        theme.colors.surfaceSecondary,

      borderRadius:
        12,

      paddingVertical:
        12,

      marginTop:
        17,

      borderWidth:
        1,

      borderColor:
        theme.colors.border,
    },


    stat: {
      flex:
        1,

      alignItems:
        'center',
    },


    statNumber: {
      color:
        theme.colors.primary,

      fontSize:
        22,

      fontWeight:
        '800',
    },


    statLabel: {
      color:
        theme.colors.textMuted,

      fontSize:
        10,

      marginTop:
        2,
    },


    statDivider: {
      height:
        35,

      width:
        1,

      backgroundColor:
        theme.colors.borderStrong,
    },


    viewMapButton: {
      borderWidth:
        1,

      borderColor:
        theme.colors.primary,

      borderRadius:
        12,

      paddingVertical:
        11,

      alignItems:
        'center',

      marginTop:
        15,
    },


    viewMapText: {
      color:
        theme.colors.primary,

      fontWeight:
        '700',
    },


    shareButton: {
      backgroundColor:
        theme.colors.primary,

      borderRadius:
        12,

      paddingHorizontal:
        18,

      paddingVertical:
        11,
    },


    shareButtonText: {
      color:
        theme.colors.primaryText,

      fontWeight:
        '700',
    },


    momentGrid: {
      flexDirection:
        'row',

      flexWrap:
        'wrap',

      gap:
        16,

      marginBottom:
        32,
    },


    momentCard: {
      flexGrow:
        1,

      flexBasis:
        290,

      maxWidth:
        370,

      minWidth:
        270,

      backgroundColor:
        theme.colors.surface,

      borderRadius:
        18,

      overflow:
        'hidden',

      borderWidth:
        1,

      borderColor:
        theme.colors.border,
    },


    momentImage: {
      width:
        '100%',

      height:
        190,

      backgroundColor:
        theme.colors.mapContainer,
    },


    noImage: {
      height:
        190,

      backgroundColor:
        theme.colors.primarySoft,

      alignItems:
        'center',

      justifyContent:
        'center',
    },


    noImageText: {
      color:
        theme.colors.primarySoftText,

      fontSize:
        18,

      fontWeight:
        '800',

      letterSpacing:
        1.5,
    },


    momentBody: {
      padding:
        16,
    },


    momentUsername: {
      color:
        theme.colors.text,

      fontSize:
        15,

      fontWeight:
        '800',
    },


    momentLocation: {
      color:
        theme.colors.primary,

      fontSize:
        12,

      fontWeight:
        '600',

      marginTop:
        4,
    },


    momentCaption: {
      color:
        theme.colors.textSecondary,

      lineHeight:
        19,

      fontSize:
        13,

      marginTop:
        9,
    },


    momentDate: {
      color:
        theme.colors.textMuted,

      fontSize:
        11,

      marginTop:
        8,
    },


    reactionSection: {
      marginTop:
        14,

      paddingTop:
        12,

      borderTopWidth:
        1,

      borderTopColor:
        theme.colors.border,
    },


    reactionTitle: {
      color:
        theme.colors.text,

      fontSize:
        13,

      fontWeight:
        '800',
    },


    reactionHint: {
      color:
        theme.colors.textMuted,

      fontSize:
        11,

      marginTop:
        2,
    },


    reactionRow: {
      flexDirection:
        'row',

      flexWrap:
        'wrap',

      gap:
        7,

      marginTop:
        10,
    },


    reactionButton: {
      minWidth:
        48,

      minHeight:
        38,

      flexDirection:
        'row',

      alignItems:
        'center',

      justifyContent:
        'center',

      gap:
        5,

      paddingHorizontal:
        10,

      paddingVertical:
        7,

      borderRadius:
        999,

      backgroundColor:
        theme.colors.surfaceSecondary,

      borderWidth:
        1,

      borderColor:
        theme.colors.borderStrong,
    },


    reactionButtonSelected: {
      backgroundColor:
        theme.colors.primary,

      borderColor:
        theme.colors.primary,
    },


    reactionEmoji: {
      fontSize:
        17,
    },


    reactionLabel: {
      color:
        theme.colors.textSecondary,

      fontSize:
        11,

      fontWeight:
        '700',
    },


    reactionLabelSelected: {
      color:
        theme.colors.primaryText,
    },


    reactionCount: {
      color:
        theme.colors.textSecondary,

      fontSize:
        11,

      fontWeight:
        '700',
    },


    reactionCountSelected: {
      color:
        theme.colors.primaryText,
    },


    encouragementBox: {
      marginTop:
        14,

      backgroundColor:
        theme.colors.surfaceSecondary,

      borderRadius:
        13,

      borderWidth:
        1,

      borderColor:
        theme.colors.border,

      padding:
        12,
    },


    encouragementTitle: {
      color:
        theme.colors.text,

      fontSize:
        12,

      fontWeight:
        '700',

      marginBottom:
        9,
    },


    encouragementInput: {
      minHeight:
        42,

      borderWidth:
        1,

      borderColor:
        theme.colors.borderStrong,

      borderRadius:
        10,

      paddingHorizontal:
        11,

      paddingVertical:
        9,

      backgroundColor:
        theme.colors.inputBackground,

      color:
        theme.colors.text,

      fontSize:
        13,
    },


    encouragementFooter: {
      flexDirection:
        'row',

      alignItems:
        'center',

      justifyContent:
        'space-between',

      marginTop:
        8,
    },


    characterCount: {
      color:
        theme.colors.textMuted,

      fontSize:
        10,
    },


    sendEncouragementButton: {
      minWidth:
        76,

      minHeight:
        34,

      borderRadius:
        9,

      paddingHorizontal:
        14,

      backgroundColor:
        theme.colors.primary,

      alignItems:
        'center',

      justifyContent:
        'center',
    },


    sendEncouragementButtonDisabled: {
      opacity:
        0.5,
    },


    sendEncouragementText: {
      color:
        theme.colors.primaryText,

      fontSize:
        11,

      fontWeight:
        '700',
    },


    sentBox: {
      marginTop:
        14,

      backgroundColor:
        theme.colors.successSoft,

      borderRadius:
        12,

      padding:
        11,

      borderWidth:
        1,

      borderColor:
        theme.colors.success,
    },


    sentTitle: {
      color:
        theme.colors.success,

      fontSize:
        11,

      fontWeight:
        '800',
    },


    sentText: {
      color:
        theme.colors.textSecondary,

      fontSize:
        12,

      lineHeight:
        18,

      marginTop:
        4,
    },


    receivedBox: {
      marginTop:
        14,

      backgroundColor:
        theme.colors.successSoft,

      borderRadius:
        12,

      padding:
        11,

      borderWidth:
        1,

      borderColor:
        theme.colors.success,
    },


    receivedTitle: {
      color:
        theme.colors.success,

      fontSize:
        11,

      fontWeight:
        '800',

      marginBottom:
        7,
    },


    receivedMessage: {
      paddingTop:
        7,

      paddingBottom:
        7,

      borderTopWidth:
        1,

      borderTopColor:
        theme.colors.border,
    },


    receivedUsername: {
      color:
        theme.colors.text,

      fontSize:
        11,

      fontWeight:
        '700',
    },


    receivedText: {
      color:
        theme.colors.textSecondary,

      fontSize:
        12,

      lineHeight:
        18,

      marginTop:
        2,
    },


    strangerNotice: {
      color:
        theme.colors.textMuted,

      fontSize:
        11,

      lineHeight:
        17,

      marginTop:
        12,
    },


    ownerActions: {
      flexDirection:
        'row',

      alignItems:
        'center',

      justifyContent:
        'space-between',

      gap:
        10,

      marginTop:
        12,
    },


    yourMoment: {
      alignSelf:
        'flex-start',

      color:
        theme.colors.primarySoftText,

      backgroundColor:
        theme.colors.primarySoft,

      borderRadius:
        999,

      paddingHorizontal:
        9,

      paddingVertical:
        5,

      fontSize:
        10,

      fontWeight:
        '700',
    },


    deleteMomentButton: {
      minHeight:
        32,

      paddingHorizontal:
        12,

      paddingVertical:
        6,

      borderRadius:
        999,

      borderWidth:
        1,

      borderColor:
        theme.colors.danger,

      backgroundColor:
        theme.colors.surface,

      alignItems:
        'center',

      justifyContent:
        'center',
    },


    deleteMomentButtonDisabled: {
      opacity:
        0.55,
    },


    deleteMomentText: {
      color:
        theme.colors.danger,

      fontSize:
        11,

      fontWeight:
        '800',
    },


    emptyMoments: {
      backgroundColor:
        theme.colors.surface,

      borderRadius:
        18,

      borderWidth:
        1,

      borderColor:
        theme.colors.border,

      padding:
        35,

      alignItems:
        'center',

      marginBottom:
        32,
    },


    emptyMark: {
      width:
        52,

      height:
        52,

      borderRadius:
        26,

      backgroundColor:
        theme.colors.primarySoft,

      fontSize:
        24,

      textAlign:
        'center',

      lineHeight:
        52,
    },


    emptyTitle: {
      color:
        theme.colors.text,

      fontSize:
        18,

      fontWeight:
        '700',

      marginTop:
        10,
    },


    emptyText: {
      color:
        theme.colors.textMuted,

      fontSize:
        13,

      marginTop:
        4,
    },
  });
}
