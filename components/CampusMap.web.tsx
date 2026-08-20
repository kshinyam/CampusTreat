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
  active_count: number | string;
};


type TreatMoment = {
  id: string;
  user_id: string;
  location_id: string;
  image_path: string;
  caption: string | null;
  created_at: string;
  username: string;
  signed_url: string | null;
};


export default function CampusMapWebScreen() {
  const [
    locations,
    setLocations,
  ] = useState<CampusLocation[]>([]);

  const [
    activity,
    setActivity,
  ] = useState<Record<string, number>>({});

  const [
    moments,
    setMoments,
  ] = useState<TreatMoment[]>([]);

  const [
    currentUserId,
    setCurrentUserId,
  ] = useState<string | null>(null);

  const [
    myLocationId,
    setMyLocationId,
  ] = useState<string | null>(null);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [
    checkingIn,
    setCheckingIn,
  ] = useState<string | null>(null);


  useFocusEffect(
    useCallback(() => {
      loadMapData();
    }, [])
  );


  async function loadMapData() {
    try {
      const {
        data: {
          user,
        },
        error: userError,
      } = await supabase.auth.getUser();


      if (userError) {
        throw userError;
      }


      if (!user) {
        router.replace('/login');
        return;
      }


      setCurrentUserId(user.id);


      const {
        data: locationData,
        error: locationError,
      } = await supabase
        .from('campus_locations')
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


      const loadedLocations =
        (locationData ?? []) as CampusLocation[];


      const {
        data: activityData,
        error: activityError,
      } = await supabase.rpc(
        'get_campus_activity'
      );


      if (activityError) {
        throw activityError;
      }


      const activityMap:
        Record<string, number> = {};


      (
        (activityData ?? []) as ActivityRow[]
      ).forEach((row) => {
        activityMap[
          row.location_id
        ] = Number(
          row.active_count
        );
      });


      const {
        data: myCheckin,
        error: checkinError,
      } = await supabase
        .from('campus_checkins')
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
          new Date().toISOString()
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


      const {
        data: rawMoments,
        error: momentError,
      } = await supabase
        .from('treat_moments')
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
            ascending: false,
          }
        )
        .limit(6);


      if (momentError) {
        throw momentError;
      }


      const momentRows =
        rawMoments ?? [];


      const userIds =
        Array.from(
          new Set(
            momentRows.map(
              (moment) =>
                moment.user_id
            )
          )
        );


      const usernameMap:
        Record<string, string> = {};


      if (userIds.length > 0) {
        const {
          data: profileData,
          error: profileError,
        } = await supabase
          .from('public_profiles')
          .select(
            `
            user_id,
            username
            `
          )
          .in(
            'user_id',
            userIds
          );


        if (profileError) {
          throw profileError;
        }


        (
          profileData ?? []
        ).forEach((profile) => {
          usernameMap[
            profile.user_id
          ] = profile.username;
        });
      }


      const formattedMoments =
        await Promise.all(
          momentRows.map(
            async (moment) => {
              const {
                data: signedData,
                error: signedError,
              } = await supabase
                .storage
                .from(
                  'treat-moments'
                )
                .createSignedUrl(
                  moment.image_path,
                  3600
                );


              if (signedError) {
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

      setMyLocationId(
        myCheckin
          ?.location_id ??
          null
      );

      setMoments(
        formattedMoments
      );
    } catch (error: any) {
      Alert.alert(
        'Could not load campus activity',
        error.message
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }


  async function refresh() {
    setRefreshing(true);

    await loadMapData();
  }


  async function checkIn(
    location: CampusLocation
  ) {
    try {
      setCheckingIn(
        location.id
      );


      const {
        error,
      } = await supabase.rpc(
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
    } catch (error: any) {
      Alert.alert(
        'Could not check in',
        error.message
      );
    } finally {
      setCheckingIn(null);
    }
  }


  async function endCheckIn() {
    try {
      setCheckingIn(
        'ending'
      );


      const {
        error,
      } = await supabase.rpc(
        'end_campus_checkin'
      );


      if (error) {
        throw error;
      }


      await loadMapData();
    } catch (error: any) {
      Alert.alert(
        'Could not end check-in',
        error.message
      );
    } finally {
      setCheckingIn(null);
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


  function getMomentCount(
    locationId: string
  ) {
    return moments.filter(
      (moment) =>
        moment.location_id ===
        locationId
    ).length;
  }


  function getTotalActive() {
    return Object
      .values(activity)
      .reduce(
        (
          total,
          value
        ) =>
          total + value,
        0
      );
  }


  function getLocationName(
    locationId: string
  ) {
    return (
      locations.find(
        (location) =>
          location.id ===
          locationId
      )
        ?.short_name ??
      'GMU'
    );
  }


  function getLocationCode(
    location: CampusLocation
  ) {
    const source =
      location.short_name ||
      location.name;

    const words =
      source
        .trim()
        .split(/\s+/);


    if (
      words.length > 1
    ) {
      return words
        .map(
          (word) =>
            word.charAt(0)
        )
        .join('')
        .slice(0, 3)
        .toUpperCase();
    }


    return source
      .slice(0, 3)
      .toUpperCase();
  }


  function formatMomentDate(
    value: string
  ) {
    return new Date(
      value
    ).toLocaleDateString(
      'en-US',
      {
        month: 'short',
        day: 'numeric',
      }
    );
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
          Loading GMU campus...
        </Text>
      </View>
    );
  }


  const totalActive =
    getTotalActive();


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
            See where students are
            getting things done,
            celebrate TREATs, and
            stay motivated together.
          </Text>
        </View>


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
            {totalActive}
          </Text>

          <Text
            style={
              styles.activeLabel
            }
          >
            {totalActive === 1
              ? 'student active'
              : 'students active'}
          </Text>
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
            Privacy-first campus activity
          </Text>

          <Text
            style={
              styles.privacyText
            }
          >
            Campus TREAT displays
            building-level aggregate
            activity instead of exact
            student GPS locations.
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
            Fairfax Campus
          </Text>

          <Text
            style={
              styles.sectionSubtitle
            }
          >
            Choose a study location
            to check in.
          </Text>
        </View>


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
              color="#006633"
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


      <View
        style={
          styles.locationGrid
        }
      >
        {locations.map(
          (location) => {
            const activeCount =
              getActiveCount(
                location.id
              );

            const momentCount =
              getMomentCount(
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
                        styles.checkedInPill
                      }
                    >
                      <Text
                        style={
                          styles.checkedInPillText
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
                        momentCount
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


                {checkedIn ? (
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
                        size="small"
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
                ) : (
                  <TouchableOpacity
                    style={
                      styles.checkInButton
                    }
                    onPress={() =>
                      checkIn(
                        location
                      )
                    }
                    disabled={
                      checkingIn !==
                      null
                    }
                  >
                    {checkingIn ===
                    location.id ? (
                      <ActivityIndicator
                        size="small"
                        color="#FFFFFF"
                      />
                    ) : (
                      <Text
                        style={
                          styles.checkInButtonText
                        }
                      >
                        Check In
                      </Text>
                    )}
                  </TouchableOpacity>
                )}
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
            + Share TREAT
          </Text>
        </TouchableOpacity>
      </View>


      {moments.length === 0 ? (
        <View
          style={
            styles.emptyMoments
          }
        >
          <View
            style={
              styles.emptyTreatMark
            }
          >
            <Text
              style={
                styles.emptyTreatMarkText
              }
            >
              T
            </Text>
          </View>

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
            (moment) => (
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
                      'TREAT earned!'}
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


                  {moment.user_id ===
                    currentUserId && (
                    <Text
                      style={
                        styles.yourMoment
                      }
                    >
                      Your TREAT
                    </Text>
                  )}
                </View>
              </View>
            )
          )}
        </View>
      )}


      <View
        style={
          styles.prototypeNotice
        }
      >
        <Text
          style={
            styles.prototypeNoticeLabel
          }
        >
          MOBILE EXPERIENCE
        </Text>

        <Text
          style={
            styles.prototypeNoticeTitle
          }
        >
          Full interactive campus map
          available on mobile
        </Text>

        <Text
          style={
            styles.prototypeNoticeText
          }
        >
          The browser prototype uses
          this activity dashboard for
          compatibility. The Android
          and iOS version displays the
          same live activity through
          an interactive campus map.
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
        '#F4F7F5',
    },

    content: {
      width: '100%',
      maxWidth: 1180,
      alignSelf: 'center',
      paddingHorizontal: 24,
      paddingTop: 48,
      paddingBottom: 80,
    },

    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor:
        '#F4F7F5',
    },

    loadingText: {
      marginTop: 12,
      color: '#6B7280',
    },

    hero: {
      backgroundColor:
        '#006633',
      borderRadius: 24,
      padding: 32,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
      marginBottom: 18,
    },

    heroText: {
      flex: 1,
      paddingRight: 30,
    },

    eyebrow: {
      color: '#BCE0C8',
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 1.5,
      marginBottom: 8,
    },

    title: {
      color: '#FFFFFF',
      fontSize: 34,
      fontWeight: '800',
    },

    subtitle: {
      color: '#D9EFE1',
      fontSize: 15,
      lineHeight: 23,
      marginTop: 10,
      maxWidth: 610,
    },

    activeSummary: {
      minWidth: 150,
      backgroundColor:
        '#FFFFFF',
      borderRadius: 18,
      padding: 20,
      alignItems: 'center',
    },

    activeNumber: {
      color: '#006633',
      fontSize: 38,
      fontWeight: '800',
    },

    activeLabel: {
      color: '#4B5563',
      fontSize: 12,
      fontWeight: '600',
      marginTop: 3,
    },

    privacyBanner: {
      backgroundColor:
        '#E4F2E9',
      borderRadius: 16,
      padding: 16,
      marginBottom: 30,
      flexDirection: 'row',
      alignItems: 'center',
    },

    privacyTag: {
      backgroundColor:
        '#006633',
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 7,
      marginRight: 13,
    },

    privacyTagText: {
      color: '#FFFFFF',
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 0.7,
    },

    privacyContent: {
      flex: 1,
    },

    privacyTitle: {
      color: '#006633',
      fontWeight: '700',
      fontSize: 14,
    },

    privacyText: {
      color: '#4B5563',
      fontSize: 13,
      lineHeight: 19,
      marginTop: 4,
    },

    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
      marginBottom: 15,
      marginTop: 12,
    },

    sectionTitle: {
      color: '#111827',
      fontSize: 22,
      fontWeight: '800',
    },

    sectionSubtitle: {
      color: '#6B7280',
      marginTop: 4,
      fontSize: 13,
    },

    refreshButton: {
      borderWidth: 1,
      borderColor:
        '#BCD6C5',
      backgroundColor:
        '#FFFFFF',
      borderRadius: 12,
      paddingHorizontal: 18,
      paddingVertical: 11,
      minWidth: 100,
      alignItems: 'center',
    },

    refreshText: {
      color: '#006633',
      fontWeight: '700',
    },

    locationGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 16,
      marginBottom: 32,
    },

    locationCard: {
      flexGrow: 1,
      flexBasis: 290,
      maxWidth: 370,
      minWidth: 270,
      backgroundColor:
        '#FFFFFF',
      borderRadius: 18,
      borderWidth: 1,
      borderColor:
        '#E5E7EB',
      padding: 20,
    },

    locationCardActive: {
      borderColor:
        '#006633',
      borderWidth: 2,
      backgroundColor:
        '#F3FAF5',
    },

    locationTop: {
      flexDirection: 'row',
      justifyContent:
        'space-between',
      alignItems: 'center',
      marginBottom: 13,
    },

    locationIcon: {
      minWidth: 54,
      height: 45,
      paddingHorizontal: 10,
      borderRadius: 12,
      backgroundColor:
        '#E7F3EB',
      alignItems: 'center',
      justifyContent: 'center',
    },

    locationIconActive: {
      backgroundColor:
        '#006633',
    },

    locationIconText: {
      color: '#006633',
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 0.5,
    },

    locationIconTextActive: {
      color: '#FFFFFF',
    },

    checkedInPill: {
      backgroundColor:
        '#006633',
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },

    checkedInPillText: {
      color: '#FFFFFF',
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 0.5,
    },

    locationName: {
      color: '#111827',
      fontSize: 18,
      fontWeight: '800',
    },

    locationCategory: {
      color: '#6B7280',
      marginTop: 3,
      fontSize: 12,
      textTransform:
        'capitalize',
    },

    locationStats: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor:
        '#F7F8FA',
      borderRadius: 12,
      paddingVertical: 12,
      marginTop: 17,
    },

    stat: {
      flex: 1,
      alignItems: 'center',
    },

    statNumber: {
      color: '#006633',
      fontSize: 22,
      fontWeight: '800',
    },

    statLabel: {
      color: '#6B7280',
      fontSize: 10,
      marginTop: 2,
    },

    statDivider: {
      height: 35,
      width: 1,
      backgroundColor:
        '#D1D5DB',
    },

    checkInButton: {
      backgroundColor:
        '#006633',
      borderRadius: 12,
      paddingVertical: 12,
      alignItems: 'center',
      marginTop: 16,
    },

    checkInButtonText: {
      color: '#FFFFFF',
      fontWeight: '700',
    },

    endButton: {
      borderColor:
        '#DC2626',
      borderWidth: 1,
      borderRadius: 12,
      paddingVertical: 12,
      alignItems: 'center',
      marginTop: 16,
    },

    endButtonText: {
      color: '#DC2626',
      fontWeight: '700',
    },

    shareButton: {
      backgroundColor:
        '#006633',
      borderRadius: 12,
      paddingHorizontal: 18,
      paddingVertical: 11,
    },

    shareButtonText: {
      color: '#FFFFFF',
      fontWeight: '700',
    },

    momentGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 16,
      marginBottom: 32,
    },

    momentCard: {
      flexGrow: 1,
      flexBasis: 290,
      maxWidth: 370,
      minWidth: 270,
      backgroundColor:
        '#FFFFFF',
      borderRadius: 18,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor:
        '#E5E7EB',
    },

    momentImage: {
      width: '100%',
      height: 190,
      backgroundColor:
        '#E5E7EB',
    },

    noImage: {
      height: 190,
      backgroundColor:
        '#E7F3EB',
      alignItems: 'center',
      justifyContent: 'center',
    },

    noImageText: {
      color: '#006633',
      fontSize: 18,
      fontWeight: '800',
      letterSpacing: 1.5,
    },

    momentBody: {
      padding: 16,
    },

    momentUsername: {
      color: '#111827',
      fontSize: 15,
      fontWeight: '800',
    },

    momentLocation: {
      color: '#006633',
      fontSize: 12,
      fontWeight: '600',
      marginTop: 4,
    },

    momentCaption: {
      color: '#374151',
      lineHeight: 19,
      fontSize: 13,
      marginTop: 9,
    },

    momentDate: {
      color: '#9CA3AF',
      fontSize: 11,
      marginTop: 8,
    },

    yourMoment: {
      alignSelf:
        'flex-start',
      color: '#006633',
      backgroundColor:
        '#E7F3EB',
      borderRadius: 999,
      paddingHorizontal: 9,
      paddingVertical: 4,
      fontSize: 10,
      fontWeight: '700',
      marginTop: 9,
    },

    emptyMoments: {
      backgroundColor:
        '#FFFFFF',
      borderRadius: 18,
      borderWidth: 1,
      borderColor:
        '#E5E7EB',
      padding: 35,
      alignItems: 'center',
      marginBottom: 32,
    },

    emptyTreatMark: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor:
        '#E7F3EB',
      alignItems: 'center',
      justifyContent: 'center',
    },

    emptyTreatMarkText: {
      color: '#006633',
      fontSize: 22,
      fontWeight: '800',
    },

    emptyTitle: {
      color: '#111827',
      fontSize: 18,
      fontWeight: '700',
      marginTop: 10,
    },

    emptyText: {
      color: '#6B7280',
      fontSize: 13,
      marginTop: 4,
    },

    prototypeNotice: {
      backgroundColor:
        '#FFF8E6',
      borderRadius: 16,
      padding: 18,
      borderWidth: 1,
      borderColor:
        '#F1D795',
    },

    prototypeNoticeLabel: {
      color: '#8A6500',
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 1,
      marginBottom: 5,
    },

    prototypeNoticeTitle: {
      color: '#785600',
      fontSize: 14,
      fontWeight: '700',
    },

    prototypeNoticeText: {
      color: '#6B5A2C',
      fontSize: 12,
      lineHeight: 19,
      marginTop: 5,
    },
  });