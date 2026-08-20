import {
    useEffect,
    useState,
} from 'react';

import {
    ActivityIndicator,
    Alert,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

import {
    router,
} from 'expo-router';

import * as ImagePicker from 'expo-image-picker';

import {
    decode,
} from 'base64-arraybuffer';

import {
    supabase,
} from '../lib/supabase';


type EarnedGoal = {
  id: string;

  title: string;

  treat: string;

  treat_earned_at: string;
};


type CampusLocation = {
  id: string;

  name: string;

  short_name: string;

  category: string;
};


export default function TreatMomentScreen() {
  const [
    goals,
    setGoals,
  ] =
    useState<
      EarnedGoal[]
    >([]);


  const [
    locations,
    setLocations,
  ] =
    useState<
      CampusLocation[]
    >([]);


  const [
    selectedGoalId,
    setSelectedGoalId,
  ] =
    useState<string | null>(
      null
    );


  const [
    selectedLocationId,
    setSelectedLocationId,
  ] =
    useState<string | null>(
      null
    );


  const [
    imageUri,
    setImageUri,
  ] =
    useState<string | null>(
      null
    );


  const [
    imageBase64,
    setImageBase64,
  ] =
    useState<string | null>(
      null
    );


  const [
    caption,
    setCaption,
  ] =
    useState('');


  const [
    loading,
    setLoading,
  ] =
    useState(true);


  const [
    posting,
    setPosting,
  ] =
    useState(false);


  useEffect(() => {
    loadData();
  }, []);


  async function loadData() {
    try {
      setLoading(true);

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


      /*
        Find goals that already
        have a Treat Moment.
      */

      const {
        data: existingMoments,
        error: momentError,
      } =
        await supabase
          .from(
            'treat_moments'
          )
          .select(
            'goal_id'
          )
          .eq(
            'user_id',
            user.id
          );


      if (momentError) {
        throw momentError;
      }


      const postedGoalIds =
        new Set(
          (
            existingMoments ??
            []
          ).map(
            (moment) =>
              moment.goal_id
          )
        );


      /*
        Only earned TREATs can
        become Treat Moments.
      */

      const {
        data: goalData,
        error: goalError,
      } =
        await supabase
          .from('goals')
          .select(
            `
            id,
            title,
            treat,
            treat_earned_at
            `
          )
          .not(
            'treat_earned_at',
            'is',
            null
          )
          .order(
            'treat_earned_at',
            {
              ascending: false,
            }
          );


      if (goalError) {
        throw goalError;
      }


      const availableGoals =
        (
          goalData ??
          []
        ).filter(
          (goal) =>
            !postedGoalIds.has(
              goal.id
            )
        ) as EarnedGoal[];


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
            name,
            short_name,
            category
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


      setGoals(
        availableGoals
      );


      setLocations(
        (
          locationData ??
          []
        ) as CampusLocation[]
      );
    } catch (error: any) {
      Alert.alert(
        'Could not load TREAT Moment',
        error.message
      );
    } finally {
      setLoading(false);
    }
  }


  async function pickPhoto() {
    try {
      const permission =
        await ImagePicker
          .requestMediaLibraryPermissionsAsync();


      if (
        !permission.granted
      ) {
        Alert.alert(
          'Photo permission required',
          'Campus TREAT needs access to your photos so you can share a TREAT Moment.'
        );

        return;
      }


      const result =
        await ImagePicker
          .launchImageLibraryAsync({
            mediaTypes: [
              'images',
            ],

            allowsEditing:
              true,

            aspect: [
              4,
              3,
            ],

            quality:
              0.7,

            base64:
              true,
          });


      if (
        result.canceled
      ) {
        return;
      }


      const asset =
        result.assets[0];


      if (
        !asset.base64
      ) {
        Alert.alert(
          'Could not read photo',
          'Please choose another image.'
        );

        return;
      }


      /*
        Approximate decoded size.

        5 MB bucket limit.
      */

      const approximateBytes =
        (
          asset.base64.length *
          3
        ) / 4;


      const fiveMegabytes =
        5 *
        1024 *
        1024;


      if (
        approximateBytes >
        fiveMegabytes
      ) {
        Alert.alert(
          'Photo too large',
          'Please choose a smaller photo.'
        );

        return;
      }


      setImageUri(
        asset.uri
      );


      setImageBase64(
        asset.base64
      );
    } catch (error: any) {
      Alert.alert(
        'Could not choose photo',
        error.message
      );
    }
  }


  async function postMoment() {
    if (!selectedGoalId) {
      Alert.alert(
        'Choose a TREAT',
        'Select the completed goal you are celebrating.'
      );

      return;
    }


    if (
      !selectedLocationId
    ) {
      Alert.alert(
        'Choose a location',
        'Select where you enjoyed or celebrated your TREAT.'
      );

      return;
    }


    if (
      !imageBase64
    ) {
      Alert.alert(
        'Photo required',
        'Choose a photo for your TREAT Moment.'
      );

      return;
    }


    try {
      setPosting(true);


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


      const timestamp =
        Date.now();


      /*
        User ID is the first
        Storage folder.

        This matches our RLS
        Storage policy.
      */

      const imagePath =
        `${user.id}/${timestamp}-${selectedGoalId}.jpg`;


      const imageBuffer =
        decode(
          imageBase64
        );


      const {
        error: uploadError,
      } =
        await supabase
          .storage
          .from(
            'treat-moments'
          )
          .upload(
            imagePath,
            imageBuffer,
            {
              contentType:
                'image/jpeg',

              cacheControl:
                '3600',

              upsert:
                false,
            }
          );


      if (uploadError) {
        throw uploadError;
      }


      const {
        error: insertError,
      } =
        await supabase
          .from(
            'treat_moments'
          )
          .insert({
            user_id:
              user.id,

            goal_id:
              selectedGoalId,

            location_id:
              selectedLocationId,

            image_path:
              imagePath,

            caption:
              caption
                .trim() ||
              null,
          });


      /*
        If database creation
        failed, remove the photo
        so we don't leave an
        orphaned file.
      */

      if (insertError) {
        await supabase
          .storage
          .from(
            'treat-moments'
          )
          .remove([
            imagePath,
          ]);

        throw insertError;
      }


      Alert.alert(
        'TREAT Moment shared 🎉',
        'Your moment is now visible on the GMU map.',
        [
          {
            text: 'View Map',

            onPress: () =>
              router.replace(
                '/(tabs)/map'
              ),
          },
        ]
      );
    } catch (error: any) {
      Alert.alert(
        'Could not share TREAT Moment',
        error.message
      );
    } finally {
      setPosting(false);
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
          Loading your TREATs...
        </Text>
      </View>
    );
  }


  return (
    <KeyboardAvoidingView
      style={
        styles.container
      }
      behavior={
        Platform.OS ===
        'ios'
          ? 'padding'
          : undefined
      }
    >
      <ScrollView
        contentContainerStyle={
          styles.content
        }
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity
          onPress={() =>
            router.back()
          }
        >
          <Text
            style={
              styles.backText
            }
          >
            ← Back
          </Text>
        </TouchableOpacity>


        <Text
          style={
            styles.title
          }
        >
          Share a TREAT Moment
        </Text>


        <Text
          style={
            styles.subtitle
          }
        >
          Celebrate something you
          earned and share it with
          other Patriots.
        </Text>


        {goals.length === 0 ? (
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
              🎯
            </Text>

            <Text
              style={
                styles.emptyTitle
              }
            >
              No TREATs ready
            </Text>

            <Text
              style={
                styles.emptyText
              }
            >
              Complete every task
              in a goal first. Once
              the TREAT is unlocked,
              you can share it here.
            </Text>

            <TouchableOpacity
              style={
                styles.goalsButton
              }
              onPress={() =>
                router.replace(
                  '/(tabs)/goals'
                )
              }
            >
              <Text
                style={
                  styles.goalsButtonText
                }
              >
                View Goals
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <Text
              style={
                styles.sectionTitle
              }
            >
              1. Choose your TREAT
            </Text>


            {goals.map(
              (goal) => {
                const selected =
                  selectedGoalId ===
                  goal.id;


                return (
                  <TouchableOpacity
                    key={
                      goal.id
                    }
                    style={[
                      styles.selectionCard,

                      selected &&
                        styles.selectionCardSelected,
                    ]}
                    onPress={() =>
                      setSelectedGoalId(
                        goal.id
                      )
                    }
                  >
                    <View
                      style={
                        styles.selectionRadio
                      }
                    >
                      {selected && (
                        <View
                          style={
                            styles.selectionRadioInner
                          }
                        />
                      )}
                    </View>

                    <View
                      style={
                        styles.selectionText
                      }
                    >
                      <Text
                        style={
                          styles.goalTitle
                        }
                      >
                        {
                          goal.title
                        }
                      </Text>

                      <Text
                        style={
                          styles.treatText
                        }
                      >
                        🎁{' '}
                        {
                          goal.treat
                        }
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              }
            )}


            <Text
              style={
                styles.sectionTitle
              }
            >
              2. Where was it?
            </Text>


            {locations.map(
              (location) => {
                const selected =
                  selectedLocationId ===
                  location.id;


                return (
                  <TouchableOpacity
                    key={
                      location.id
                    }
                    style={[
                      styles.locationCard,

                      selected &&
                        styles.selectionCardSelected,
                    ]}
                    onPress={() =>
                      setSelectedLocationId(
                        location.id
                      )
                    }
                  >
                    <View
                      style={
                        styles.selectionRadio
                      }
                    >
                      {selected && (
                        <View
                          style={
                            styles.selectionRadioInner
                          }
                        />
                      )}
                    </View>

                    <View
                      style={
                        styles.selectionText
                      }
                    >
                      <Text
                        style={
                          styles.locationName
                        }
                      >
                        📍{' '}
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
                    </View>
                  </TouchableOpacity>
                );
              }
            )}


            <Text
              style={
                styles.sectionTitle
              }
            >
              3. Add a photo
            </Text>


            {imageUri ? (
              <TouchableOpacity
                style={
                  styles.imageContainer
                }
                onPress={
                  pickPhoto
                }
              >
                <Image
                  source={{
                    uri:
                      imageUri,
                  }}
                  style={
                    styles.image
                  }
                />

                <View
                  style={
                    styles.changePhotoBadge
                  }
                >
                  <Text
                    style={
                      styles.changePhotoText
                    }
                  >
                    Change Photo
                  </Text>
                </View>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={
                  styles.photoButton
                }
                onPress={
                  pickPhoto
                }
              >
                <Text
                  style={
                    styles.photoEmoji
                  }
                >
                  📸
                </Text>

                <Text
                  style={
                    styles.photoTitle
                  }
                >
                  Choose Photo
                </Text>

                <Text
                  style={
                    styles.photoSubtitle
                  }
                >
                  Pick a photo from
                  your library
                </Text>
              </TouchableOpacity>
            )}


            <Text
              style={
                styles.sectionTitle
              }
            >
              4. Add a caption
            </Text>


            <TextInput
              style={
                styles.captionInput
              }
              placeholder="Finally finished my project 🎉"
              placeholderTextColor="#9CA3AF"
              value={
                caption
              }
              onChangeText={
                setCaption
              }
              multiline
              maxLength={180}
            />


            <Text
              style={
                styles.characterCount
              }
            >
              {caption.length}/180
            </Text>


            <TouchableOpacity
              style={[
                styles.postButton,

                posting &&
                  styles.postButtonDisabled,
              ]}
              onPress={
                postMoment
              }
              disabled={
                posting
              }
            >
              {posting ? (
                <ActivityIndicator
                  color="#FFFFFF"
                />
              ) : (
                <Text
                  style={
                    styles.postButtonText
                  }
                >
                  🎉 Share TREAT Moment
                </Text>
              )}
            </TouchableOpacity>


            <Text
              style={
                styles.privacyText
              }
            >
              🔒 Your photo will be
              shown to signed-in
              Campus TREAT users.
              Your exact GPS
              location is never
              attached.
            </Text>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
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
      padding: 22,

      paddingTop: 60,

      paddingBottom: 60,
    },


    loadingContainer: {
      flex: 1,

      alignItems:
        'center',

      justifyContent:
        'center',

      backgroundColor:
        '#F7F8FA',
    },


    loadingText: {
      marginTop: 12,

      color: '#6B7280',
    },


    backText: {
      color: '#006633',

      fontSize: 16,

      fontWeight: '600',

      marginBottom: 20,
    },


    title: {
      fontSize: 29,

      fontWeight: '700',

      color: '#111827',
    },


    subtitle: {
      color: '#6B7280',

      fontSize: 15,

      lineHeight: 22,

      marginTop: 7,

      marginBottom: 30,
    },


    sectionTitle: {
      fontSize: 18,

      fontWeight: '700',

      color: '#111827',

      marginTop: 10,

      marginBottom: 12,
    },


    selectionCard: {
      backgroundColor:
        '#FFFFFF',

      borderWidth: 2,

      borderColor:
        '#E5E7EB',

      borderRadius: 16,

      padding: 15,

      marginBottom: 10,

      flexDirection: 'row',

      alignItems: 'center',
    },


    selectionCardSelected: {
      borderColor:
        '#006633',

      backgroundColor:
        '#F0F8F3',
    },


    selectionRadio: {
      width: 23,

      height: 23,

      borderRadius: 12,

      borderWidth: 2,

      borderColor:
        '#006633',

      alignItems: 'center',

      justifyContent:
        'center',

      marginRight: 12,
    },


    selectionRadioInner: {
      width: 11,

      height: 11,

      borderRadius: 6,

      backgroundColor:
        '#006633',
    },


    selectionText: {
      flex: 1,
    },


    goalTitle: {
      color: '#111827',

      fontSize: 16,

      fontWeight: '700',
    },


    treatText: {
      color: '#006633',

      marginTop: 4,
    },


    locationCard: {
      backgroundColor:
        '#FFFFFF',

      borderWidth: 2,

      borderColor:
        '#E5E7EB',

      borderRadius: 16,

      padding: 15,

      marginBottom: 10,

      flexDirection: 'row',

      alignItems: 'center',
    },


    locationName: {
      color: '#111827',

      fontSize: 16,

      fontWeight: '600',
    },


    locationCategory: {
      color: '#6B7280',

      fontSize: 13,

      marginTop: 3,
    },


    photoButton: {
      height: 190,

      borderWidth: 2,

      borderStyle: 'dashed',

      borderColor:
        '#9CA3AF',

      borderRadius: 18,

      backgroundColor:
        '#FFFFFF',

      alignItems:
        'center',

      justifyContent:
        'center',

      marginBottom: 24,
    },


    photoEmoji: {
      fontSize: 40,
    },


    photoTitle: {
      fontSize: 17,

      fontWeight: '700',

      color: '#111827',

      marginTop: 8,
    },


    photoSubtitle: {
      color: '#6B7280',

      marginTop: 4,
    },


    imageContainer: {
      height: 230,

      borderRadius: 18,

      overflow: 'hidden',

      marginBottom: 24,

      position:
        'relative',
    },


    image: {
      width: '100%',

      height: '100%',
    },


    changePhotoBadge: {
      position:
        'absolute',

      right: 12,

      bottom: 12,

      backgroundColor:
        'rgba(0, 0, 0, 0.72)',

      paddingHorizontal: 13,

      paddingVertical: 8,

      borderRadius: 12,
    },


    changePhotoText: {
      color: '#FFFFFF',

      fontWeight: '600',
    },


    captionInput: {
      minHeight: 110,

      backgroundColor:
        '#FFFFFF',

      borderWidth: 1,

      borderColor:
        '#E5E7EB',

      borderRadius: 15,

      padding: 15,

      fontSize: 16,

      color: '#111827',

      textAlignVertical:
        'top',
    },


    characterCount: {
      textAlign: 'right',

      color: '#9CA3AF',

      fontSize: 12,

      marginTop: 5,

      marginBottom: 22,
    },


    postButton: {
      backgroundColor:
        '#006633',

      borderRadius: 15,

      paddingVertical: 16,

      alignItems: 'center',
    },


    postButtonDisabled: {
      opacity: 0.6,
    },


    postButtonText: {
      color: '#FFFFFF',

      fontSize: 16,

      fontWeight: '700',
    },


    privacyText: {
      textAlign: 'center',

      color: '#6B7280',

      fontSize: 12,

      lineHeight: 18,

      marginTop: 16,

      paddingHorizontal: 10,
    },


    emptyCard: {
      backgroundColor:
        '#FFFFFF',

      borderRadius: 18,

      padding: 28,

      alignItems: 'center',
    },


    emptyEmoji: {
      fontSize: 45,
    },


    emptyTitle: {
      fontSize: 20,

      fontWeight: '700',

      color: '#111827',

      marginTop: 12,
    },


    emptyText: {
      textAlign: 'center',

      color: '#6B7280',

      lineHeight: 21,

      marginTop: 7,
    },


    goalsButton: {
      backgroundColor:
        '#006633',

      borderRadius: 13,

      paddingHorizontal: 24,

      paddingVertical: 13,

      marginTop: 20,
    },


    goalsButtonText: {
      color: '#FFFFFF',

      fontWeight: '700',
    },
  });