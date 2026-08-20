import {
  useEffect,
  useMemo,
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

import {
  useAppTheme,
} from '../context/ThemeContext';

import type {
  AppTheme,
} from '../lib/theme';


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
    useState<
      string | null
    >(null);


  const [
    selectedLocationId,
    setSelectedLocationId,
  ] =
    useState<
      string | null
    >(null);


  const [
    imageUri,
    setImageUri,
  ] =
    useState<
      string | null
    >(null);


  const [
    imageBase64,
    setImageBase64,
  ] =
    useState<
      string | null
    >(null);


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
      setLoading(
        true
      );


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


      /*
        Find goals that already
        have a TREAT Moment.
      */

      const {
        data:
          existingMoments,

        error:
          momentError,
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


      if (
        momentError
      ) {
        throw momentError;
      }


      const postedGoalIds =
        new Set(
          (
            existingMoments ??
            []
          ).map(
            (
              moment
            ) =>
              moment.goal_id
          )
        );


      /*
        Only earned TREATs can
        become TREAT Moments.
      */

      const {
        data:
          goalData,

        error:
          goalError,
      } =
        await supabase
          .from(
            'goals'
          )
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
              ascending:
                false,
            }
          );


      if (
        goalError
      ) {
        throw goalError;
      }


      const availableGoals =
        (
          goalData ??
          []
        ).filter(
          (
            goal
          ) =>
            !postedGoalIds
              .has(
                goal.id
              )
        ) as EarnedGoal[];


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
              ascending:
                true,
            }
          );


      if (
        locationError
      ) {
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
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not load TREAT Moment',

        error.message
      );
    } finally {
      setLoading(
        false
      );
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
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not choose photo',

        error.message
      );
    }
  }


  async function postMoment() {
    if (
      !selectedGoalId
    ) {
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
      setPosting(
        true
      );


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
        error:
          uploadError,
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


      if (
        uploadError
      ) {
        throw uploadError;
      }


      const {
        error:
          insertError,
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

      if (
        insertError
      ) {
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
        'TREAT Moment shared',

        'Your moment is now visible on the GMU map.',

        [
          {
            text:
              'View Map',

            onPress:
              () =>
                router.replace(
                  '/(tabs)/map'
                ),
          },
        ]
      );
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not share TREAT Moment',

        error.message
      );
    } finally {
      setPosting(
        false
      );
    }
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
        style={
          styles.scrollView
        }
        contentContainerStyle={
          styles.content
        }
        keyboardShouldPersistTaps="handled"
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


        <Text
          style={
            styles.eyebrow
          }
        >
          TREAT MOMENT
        </Text>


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


        {goals.length ===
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
                TREAT
              </Text>
            </View>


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
            <View
              style={
                styles.sectionHeading
              }
            >
              <View
                style={
                  styles.stepBadge
                }
              >
                <Text
                  style={
                    styles.stepBadgeText
                  }
                >
                  1
                </Text>
              </View>

              <Text
                style={
                  styles.sectionTitle
                }
              >
                Choose your TREAT
              </Text>
            </View>


            {goals.map(
              (
                goal
              ) => {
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
                    activeOpacity={
                      0.8
                    }
                  >
                    <View
                      style={[
                        styles.selectionRadio,

                        selected &&
                          styles.selectionRadioSelected,
                      ]}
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
                        TREAT: {
                          goal.treat
                        }
                      </Text>
                    </View>


                    {selected && (
                      <View
                        style={
                          styles.selectedBadge
                        }
                      >
                        <Text
                          style={
                            styles.selectedBadgeText
                          }
                        >
                          SELECTED
                        </Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              }
            )}


            <View
              style={
                styles.sectionHeading
              }
            >
              <View
                style={
                  styles.stepBadge
                }
              >
                <Text
                  style={
                    styles.stepBadgeText
                  }
                >
                  2
                </Text>
              </View>

              <Text
                style={
                  styles.sectionTitle
                }
              >
                Where was it?
              </Text>
            </View>


            {locations.map(
              (
                location
              ) => {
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
                    activeOpacity={
                      0.8
                    }
                  >
                    <View
                      style={[
                        styles.selectionRadio,

                        selected &&
                          styles.selectionRadioSelected,
                      ]}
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


                    {selected && (
                      <View
                        style={
                          styles.selectedBadge
                        }
                      >
                        <Text
                          style={
                            styles.selectedBadgeText
                          }
                        >
                          SELECTED
                        </Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              }
            )}


            <View
              style={
                styles.sectionHeading
              }
            >
              <View
                style={
                  styles.stepBadge
                }
              >
                <Text
                  style={
                    styles.stepBadgeText
                  }
                >
                  3
                </Text>
              </View>

              <Text
                style={
                  styles.sectionTitle
                }
              >
                Add a photo
              </Text>
            </View>


            {imageUri ? (
              <TouchableOpacity
                style={
                  styles.imageContainer
                }
                onPress={
                  pickPhoto
                }
                activeOpacity={
                  0.9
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
                  resizeMode="cover"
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
                <View
                  style={
                    styles.photoIcon
                  }
                >
                  <Text
                    style={
                      styles.photoIconText
                    }
                  >
                    +
                  </Text>
                </View>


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


            <View
              style={
                styles.sectionHeading
              }
            >
              <View
                style={
                  styles.stepBadge
                }
              >
                <Text
                  style={
                    styles.stepBadgeText
                  }
                >
                  4
                </Text>
              </View>

              <Text
                style={
                  styles.sectionTitle
                }
              >
                Add a caption
              </Text>
            </View>


            <TextInput
              style={
                styles.captionInput
              }
              placeholder="Finally finished my project!"
              placeholderTextColor={
                theme.colors.textMuted
              }
              value={
                caption
              }
              onChangeText={
                setCaption
              }
              multiline
              maxLength={
                180
              }
              selectionColor={
                theme.colors.primary
              }
            />


            <Text
              style={
                styles.characterCount
              }
            >
              {
                caption.length
              }/180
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
                  color={
                    theme.colors
                      .primaryText
                  }
                />
              ) : (
                <Text
                  style={
                    styles.postButtonText
                  }
                >
                  Share TREAT Moment
                </Text>
              )}
            </TouchableOpacity>


            <View
              style={
                styles.privacyCard
              }
            >
              <View
                style={
                  styles.privacyBadge
                }
              >
                <Text
                  style={
                    styles.privacyBadgeText
                  }
                >
                  PRIVATE
                </Text>
              </View>


              <Text
                style={
                  styles.privacyText
                }
              >
                Your photo will be
                shown to signed-in
                Campus TREAT users.
                Your exact GPS
                location is never
                attached.
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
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


    scrollView: {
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
        22,

      paddingTop:
        60,

      paddingBottom:
        60,
    },


    loadingContainer: {
      flex:
        1,

      alignItems:
        'center',

      justifyContent:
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


    eyebrow: {
      color:
        theme.colors.primary,

      fontSize:
        10,

      fontWeight:
        '800',

      letterSpacing:
        1.2,

      marginBottom:
        6,
    },


    title: {
      fontSize:
        29,

      fontWeight:
        '700',

      color:
        theme.colors.text,
    },


    subtitle: {
      color:
        theme.colors.textMuted,

      fontSize:
        15,

      lineHeight:
        22,

      marginTop:
        7,

      marginBottom:
        30,
    },


    sectionHeading: {
      flexDirection:
        'row',

      alignItems:
        'center',

      marginTop:
        14,

      marginBottom:
        12,
    },


    stepBadge: {
      width:
        27,

      height:
        27,

      borderRadius:
        14,

      backgroundColor:
        theme.colors.primary,

      alignItems:
        'center',

      justifyContent:
        'center',

      marginRight:
        9,
    },


    stepBadgeText: {
      color:
        theme.colors.primaryText,

      fontWeight:
        '800',

      fontSize:
        12,
    },


    sectionTitle: {
      fontSize:
        18,

      fontWeight:
        '700',

      color:
        theme.colors.text,
    },


    selectionCard: {
      backgroundColor:
        theme.colors.surface,

      borderWidth:
        2,

      borderColor:
        theme.colors.border,

      borderRadius:
        16,

      padding:
        15,

      marginBottom:
        10,

      flexDirection:
        'row',

      alignItems:
        'center',
    },


    selectionCardSelected: {
      borderColor:
        theme.colors.primary,

      backgroundColor:
        theme.colors.primarySoft,
    },


    selectionRadio: {
      width:
        23,

      height:
        23,

      borderRadius:
        12,

      borderWidth:
        2,

      borderColor:
        theme.colors.borderStrong,

      alignItems:
        'center',

      justifyContent:
        'center',

      marginRight:
        12,
    },


    selectionRadioSelected: {
      borderColor:
        theme.colors.primary,
    },


    selectionRadioInner: {
      width:
        11,

      height:
        11,

      borderRadius:
        6,

      backgroundColor:
        theme.colors.primary,
    },


    selectionText: {
      flex:
        1,
    },


    goalTitle: {
      color:
        theme.colors.text,

      fontSize:
        16,

      fontWeight:
        '700',
    },


    treatText: {
      color:
        theme.colors.primary,

      marginTop:
        4,

      fontSize:
        13,

      fontWeight:
        '600',
    },


    selectedBadge: {
      backgroundColor:
        theme.colors.primary,

      borderRadius:
        999,

      paddingHorizontal:
        8,

      paddingVertical:
        5,

      marginLeft:
        8,
    },


    selectedBadgeText: {
      color:
        theme.colors.primaryText,

      fontSize:
        8,

      fontWeight:
        '800',

      letterSpacing:
        0.5,
    },


    locationCard: {
      backgroundColor:
        theme.colors.surface,

      borderWidth:
        2,

      borderColor:
        theme.colors.border,

      borderRadius:
        16,

      padding:
        15,

      marginBottom:
        10,

      flexDirection:
        'row',

      alignItems:
        'center',
    },


    locationName: {
      color:
        theme.colors.text,

      fontSize:
        16,

      fontWeight:
        '600',
    },


    locationCategory: {
      color:
        theme.colors.textMuted,

      fontSize:
        13,

      marginTop:
        3,

      textTransform:
        'capitalize',
    },


    photoButton: {
      height:
        190,

      borderWidth:
        2,

      borderStyle:
        'dashed',

      borderColor:
        theme.colors.borderStrong,

      borderRadius:
        18,

      backgroundColor:
        theme.colors.surface,

      alignItems:
        'center',

      justifyContent:
        'center',

      marginBottom:
        24,
    },


    photoIcon: {
      width:
        48,

      height:
        48,

      borderRadius:
        24,

      backgroundColor:
        theme.colors.primarySoft,

      alignItems:
        'center',

      justifyContent:
        'center',

      borderWidth:
        1,

      borderColor:
        theme.colors.primary,
    },


    photoIconText: {
      color:
        theme.colors.primary,

      fontSize:
        27,

      lineHeight:
        30,

      fontWeight:
        '500',
    },


    photoTitle: {
      fontSize:
        17,

      fontWeight:
        '700',

      color:
        theme.colors.text,

      marginTop:
        10,
    },


    photoSubtitle: {
      color:
        theme.colors.textMuted,

      marginTop:
        4,
    },


    imageContainer: {
      height:
        230,

      borderRadius:
        18,

      overflow:
        'hidden',

      marginBottom:
        24,

      position:
        'relative',

      backgroundColor:
        theme.colors.mapContainer,

      borderWidth:
        1,

      borderColor:
        theme.colors.border,
    },


    image: {
      width:
        '100%',

      height:
        '100%',
    },


    changePhotoBadge: {
      position:
        'absolute',

      right:
        12,

      bottom:
        12,

      backgroundColor:
        'rgba(0, 0, 0, 0.78)',

      paddingHorizontal:
        13,

      paddingVertical:
        8,

      borderRadius:
        12,
    },


    changePhotoText: {
      color:
        '#FFFFFF',

      fontWeight:
        '600',
    },


    captionInput: {
      minHeight:
        110,

      backgroundColor:
        theme.colors.inputBackground,

      borderWidth:
        1,

      borderColor:
        theme.colors.borderStrong,

      borderRadius:
        15,

      padding:
        15,

      fontSize:
        16,

      color:
        theme.colors.text,

      textAlignVertical:
        'top',
    },


    characterCount: {
      textAlign:
        'right',

      color:
        theme.colors.textMuted,

      fontSize:
        12,

      marginTop:
        5,

      marginBottom:
        22,
    },


    postButton: {
      backgroundColor:
        theme.colors.primary,

      borderRadius:
        15,

      paddingVertical:
        16,

      alignItems:
        'center',
    },


    postButtonDisabled: {
      opacity:
        0.6,
    },


    postButtonText: {
      color:
        theme.colors.primaryText,

      fontSize:
        16,

      fontWeight:
        '700',
    },


    privacyCard: {
      backgroundColor:
        theme.colors.primarySoft,

      borderRadius:
        14,

      padding:
        14,

      marginTop:
        16,

      flexDirection:
        'row',

      alignItems:
        'center',

      borderWidth:
        1,

      borderColor:
        theme.colors.primarySoftText,
    },


    privacyBadge: {
      backgroundColor:
        theme.colors.primary,

      borderRadius:
        7,

      paddingHorizontal:
        8,

      paddingVertical:
        6,

      marginRight:
        11,
    },


    privacyBadgeText: {
      color:
        theme.colors.primaryText,

      fontSize:
        8,

      fontWeight:
        '800',

      letterSpacing:
        0.6,
    },


    privacyText: {
      flex:
        1,

      color:
        theme.colors.textSecondary,

      fontSize:
        12,

      lineHeight:
        18,
    },


    emptyCard: {
      backgroundColor:
        theme.colors.surface,

      borderRadius:
        18,

      padding:
        28,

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
        20,

      fontWeight:
        '700',

      color:
        theme.colors.text,

      marginTop:
        12,
    },


    emptyText: {
      textAlign:
        'center',

      color:
        theme.colors.textMuted,

      lineHeight:
        21,

      marginTop:
        7,
    },


    goalsButton: {
      backgroundColor:
        theme.colors.primary,

      borderRadius:
        13,

      paddingHorizontal:
        24,

      paddingVertical:
        13,

      marginTop:
        20,
    },


    goalsButtonText: {
      color:
        theme.colors.primaryText,

      fontWeight:
        '700',
    },
  });
}