import {
  useCallback,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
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


const GMU_FAIRFAX_REGION: Region = {
  latitude: 38.8304,

  longitude: -77.3070,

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
    loading,
    setLoading,
  ] =
    useState(true);


  const [
    checkingIn,
    setCheckingIn,
  ] =
    useState(false);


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
        new Date().toISOString();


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


      setLocations(
        (locationData ??
          []) as CampusLocation[]
      );


      setActivity(
        newActivity
      );


      setMyLocationId(
        myCheckin?.location_id ??
          null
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


  async function checkIn(
    location: CampusLocation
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
                  setSelectedLocation(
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
        <View>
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


      {!selectedLocation && (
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
            Tap a building
          </Text>

          <Text
            style={
              styles.instructionText
            }
          >
            See campus activity
            or check in while
            you're studying.
          </Text>

          <Text
            style={
              styles.privacyText
            }
          >
            🔒 Only your selected
            building is shared —
            never your exact
            location.
          </Text>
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
                {selectedCount}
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

      shadowColor:
        '#000000',

      shadowOpacity: 0.2,

      shadowRadius: 4,

      shadowOffset: {
        width: 0,
        height: 2,
      },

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


    privacyText: {
      color: '#006633',

      fontSize: 13,

      lineHeight: 18,

      marginTop: 10,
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

      shadowColor:
        '#000000',

      shadowOpacity: 0.15,

      shadowRadius: 10,

      shadowOffset: {
        width: 0,
        height: 4,
      },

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

      padding: 14,
    },


    activityStat: {
      alignItems: 'center',

      minWidth: 70,
    },


    activityNumber: {
      fontSize: 25,

      fontWeight: '700',

      color: '#006633',
    },


    activityLabel: {
      color: '#6B7280',

      fontSize: 12,

      marginTop: 2,
    },


    activityDivider: {
      width: 1,
      height: 42,

      backgroundColor:
        '#E5E7EB',

      marginHorizontal: 14,
    },


    activityMessage: {
      flex: 1,
    },


    activityMessageText: {
      color: '#374151',

      lineHeight: 19,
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