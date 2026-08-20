import {
  useCallback,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  Image,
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

import MapView, {
  Marker,
  Region,
} from 'react-native-maps';

import { supabase } from '../../lib/supabase';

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

type MomentLocation = {
  name: string;
  short_name: string;
};

type TreatMoment = {
  id: string;
  user_id: string;
  username: string;
  image_path: string;
  caption: string | null;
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

const REACTIONS = [
  '👏',
  '🔥',
  '💪',
  '🎯',
  '🎉',
] as const;

const GMU_FAIRFAX_REGION: Region = {
  latitude: 38.8304,
  longitude: -77.307,
  latitudeDelta: 0.012,
  longitudeDelta: 0.012,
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
      Record<string, number>
    >({});

  const [
    moments,
    setMoments,
  ] =
    useState<TreatMoment[]>(
      []
    );

  const [
    reactions,
    setReactions,
  ] =
    useState<
      TreatReaction[]
    >([]);

  const [
    currentUserId,
    setCurrentUserId,
  ] = useState<string | null>(
    null
  );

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
    useState<string | null>(
      null
    );

  const [
    showMoments,
    setShowMoments,
  ] =
    useState(false);

  const [loading, setLoading] =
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
    useState<string | null>(
      null
    );

  useFocusEffect(
    useCallback(() => {
      loadMapData();
    }, [])
  );

  async function loadMapData() {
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
        data: locationData,
        error: locationError,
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
              ascending: true,
            }
          );

      if (locationError) {
        throw locationError;
      }

      const {
        data: activityData,
        error: activityError,
      } =
        await supabase.rpc(
          'get_campus_activity'
        );

      if (activityError) {
        throw activityError;
      }

      const now =
        new Date()
          .toISOString();

      const {
        data: myCheckin,
        error: checkinError,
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
              ascending: false,
            }
          )
          .limit(1)
          .maybeSingle();

      if (checkinError) {
        throw checkinError;
      }

      const newActivity:
        Record<
          string,
          number
        > = {};

      (
        (activityData ??
          []) as ActivityRow[]
      ).forEach(
        (row) => {
          newActivity[
            row.location_id
          ] =
            Number(
              row.active_count
            );
        }
      );

      const {
        data: momentData,
        error: momentError,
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
              ascending: false,
            }
          )
          .limit(10);

      if (momentError) {
        throw momentError;
      }

      const rawMoments =
        momentData ?? [];

      const authorIds =
        Array.from(
          new Set(
            rawMoments.map(
              (moment: any) =>
                moment.user_id
            )
          )
        );

      const momentIds =
        rawMoments.map(
          (moment: any) =>
            moment.id
        );

      let publicProfiles:
        any[] = [];

      if (
        authorIds.length > 0
      ) {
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
              username
              `
            )
            .in(
              'user_id',
              authorIds
            );

        if (error) {
          throw error;
        }

        publicProfiles =
          data ?? [];
      }

      const usernameMap:
        Record<
          string,
          string
        > = {};

      publicProfiles.forEach(
        (profile) => {
          usernameMap[
            profile.user_id
          ] =
            profile.username;
        }
      );

      let reactionData:
        TreatReaction[] = [];

      if (
        momentIds.length > 0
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

        if (error) {
          throw error;
        }

        reactionData =
          (data ??
            []) as TreatReaction[];
      }

      const momentsWithUrls =
        await Promise.all(
          rawMoments.map(
            async (
              moment: any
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
        (locationData ??
          []) as CampusLocation[]
      );

      setActivity(
        newActivity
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
    } catch (error: any) {
      Alert.alert(
        'Could not load GMU Map',
        error.message
      );
    } finally {
      setLoading(false);
    }
  }

  function getActiveCount(
    locationId: string
  ) {
    return (
      activity[
        locationId
      ] ?? 0
    );
  }

  function getTotalActive() {
    return Object.values(
      activity
    ).reduce(
      (
        total,
        count
      ) =>
        total + count,
      0
    );
  }

  function getMomentCount(
    locationId: string
  ) {
    return moments.filter(
      (moment) =>
        moment.location_id ===
        locationId
    ).length;
  }

  function getReactionCount(
    momentId: string,
    reaction: string
  ) {
    return reactions.filter(
      (item) =>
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
      (reaction) =>
        reaction.moment_id ===
          momentId &&
        reaction.user_id ===
          currentUserId
    )?.reaction;
  }

  function formatMomentTime(
    timestamp: string
  ) {
    return new Date(
      timestamp
    ).toLocaleDateString(
      'en-US',
      {
        month: 'short',
        day: 'numeric',
      }
    );
  }

  async function reactToMoment(
    momentId: string,
    reaction: string
  ) {
    if (!currentUserId) {
      return;
    }

    const key =
      `${momentId}-${reaction}`;

    try {
      setReactingKey(key);

      const existing =
        reactions.find(
          (item) =>
            item.moment_id ===
              momentId &&
            item.user_id ===
              currentUserId
        );

      /*
        Pressing your selected
        reaction again removes it.
      */

      if (
        existing?.reaction ===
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

        if (error) {
          throw error;
        }

        setReactions(
          (current) =>
            current.filter(
              (item) =>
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

      /*
        One reaction per student
        per Treat Moment.

        Selecting a new emoji
        changes the old reaction.
      */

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

      if (error) {
        throw error;
      }

      setReactions(
        (current) => {
          const filtered =
            current.filter(
              (item) =>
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
    } catch (error: any) {
      Alert.alert(
        'Could not react',
        error.message
      );
    } finally {
      setReactingKey(null);
    }
  }

  async function checkIn(
    location:
      CampusLocation
  ) {
    try {
      setCheckingIn(true);

      const {
        error,
      } =
        await supabase.rpc(
          'set_campus_checkin',
          {
            p_location_id:
              location.id,
          }
        );

      if (error) {
        throw error;
      }

      await loadMapData();

      setSelectedLocation(
        location
      );

      Alert.alert(
        'Checked in 📍',
        `You're now checked in at ${location.name}. Your exact location is not shared.`
      );
    } catch (error: any) {
      Alert.alert(
        'Could not check in',
        error.message
      );
    } finally {
      setCheckingIn(false);
    }
  }

  async function endCheckIn() {
    try {
      setCheckingIn(true);

      const {
        error,
      } =
        await supabase.rpc(
          'end_campus_checkin'
        );

      if (error) {
        throw error;
      }

      await loadMapData();

      Alert.alert(
        'Check-in ended',
        'You are no longer shown in campus activity totals.'
      );
    } catch (error: any) {
      Alert.alert(
        'Could not end check-in',
        error.message
      );
    } finally {
      setCheckingIn(false);
    }
  }

  function openLocation(
    location:
      CampusLocation
  ) {
    setShowMoments(false);

    setSelectedLocation(
      location
    );
  }

  function openMoments() {
    setSelectedLocation(null);

    setShowMoments(true);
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

  const isCheckedInHere =
    selectedLocation
      ? myLocationId ===
        selectedLocation.id
      : false;

  return (
    <View
      style={styles.container}
    >
      <MapView
        style={styles.map}
        initialRegion={
          GMU_FAIRFAX_REGION
        }
        showsCompass
        showsBuildings
      >
        {locations.map(
          (location) => {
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
            {totalActive === 1
              ? 'student'
              : 'students'}{' '}
            active
          </Text>
        </View>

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
              🔒 Building-level
              check-ins only. Exact
              locations are never
              displayed.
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
                Celebrate other
                Patriots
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
                No Treat Moments
                yet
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
                (moment) => {
                  const myReaction =
                    getMyReaction(
                      moment.id
                    );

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
                          numberOfLines={
                            1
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
                          numberOfLines={
                            2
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

                              const key =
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
                                    key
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
                  ✓ You're checked
                  in here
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
            Check-ins automatically
            expire after 2 hours.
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
      alignItems: 'center',
      backgroundColor:
        '#F7F8FA',
    },

    loadingText: {
      color: '#6B7280',
      marginTop: 12,
    },

    headerCard: {
      position: 'absolute',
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
      shadowColor:
        '#000000',
      shadowOpacity: 0.12,
      shadowRadius: 8,
      shadowOffset: {
        width: 0,
        height: 3,
      },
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

    refreshButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor:
        '#E7F3EB',
      justifyContent:
        'center',
      alignItems: 'center',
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
      alignItems: 'center',
      marginLeft: 2,
      paddingHorizontal: 4,
    },

    markerCountText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '700',
    },

    instructionCard: {
      position: 'absolute',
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
      alignItems: 'center',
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
      alignItems: 'center',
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
      position: 'absolute',
      left: 12,
      right: 12,
      bottom: 16,
      backgroundColor:
        '#FFFFFF',
      borderRadius: 20,
      paddingTop: 18,
      paddingBottom: 16,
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
    },

    momentCard: {
      width: 275,
      backgroundColor:
        '#F7F8FA',
      borderRadius: 15,
      overflow: 'hidden',
      marginRight: 12,
    },

    momentImage: {
      width: '100%',
      height: 155,
    },

    imageUnavailable: {
      width: '100%',
      height: 155,
      backgroundColor:
        '#E5E7EB',
      alignItems: 'center',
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
      minHeight: 36,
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
      alignItems: 'center',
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

    fullShareButton: {
      backgroundColor:
        '#006633',
      borderRadius: 13,
      marginHorizontal: 18,
      marginTop: 14,
      paddingVertical: 13,
      alignItems: 'center',
    },

    fullShareButtonText: {
      color: '#FFFFFF',
      fontWeight: '700',
    },

    noMoments: {
      alignItems: 'center',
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
      position: 'absolute',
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
      alignItems: 'center',
      marginTop: 18,
      marginBottom: 18,
      backgroundColor:
        '#F7F8FA',
      borderRadius: 14,
      padding: 12,
    },

    activityStat: {
      alignItems: 'center',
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
      textAlign: 'center',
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

    checkInButton: {
      backgroundColor:
        '#006633',
      borderRadius: 14,
      paddingVertical: 15,
      alignItems: 'center',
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
      alignItems: 'center',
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
      alignItems: 'center',
    },

    endButtonText: {
      color: '#DC2626',
      fontSize: 15,
      fontWeight: '700',
    },

    expirationText: {
      textAlign: 'center',
      color: '#9CA3AF',
      fontSize: 12,
      marginTop: 10,
    },
  });