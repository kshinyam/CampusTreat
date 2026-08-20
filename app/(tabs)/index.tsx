import {
  useCallback,
  useMemo,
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
} from '../../lib/supabase';

import {
  useAppTheme,
} from '../../context/ThemeContext';

import type {
  AppTheme,
} from '../../lib/theme';


type DashboardTask = {
  id: string;

  title: string;

  goalTitle: string;

  deadline: string;
};


type GoalRow = {
  id: string;

  title: string;

  deadline: string;

  treat: string;

  treat_earned_at:
    | string
    | null;
};


export default function TodayScreen() {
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
    currentStreak,
    setCurrentStreak,
  ] =
    useState(0);


  const [
    longestStreak,
    setLongestStreak,
  ] =
    useState(0);


  const [
    treatsEarned,
    setTreatsEarned,
  ] =
    useState(0);


  const [
    completedToday,
    setCompletedToday,
  ] =
    useState(0);


  const [
    nextTasks,
    setNextTasks,
  ] =
    useState<
      DashboardTask[]
    >([]);


  const [
    nextTreat,
    setNextTreat,
  ] =
    useState<
      string | null
    >(null);


  const [
    nextTreatGoal,
    setNextTreatGoal,
  ] =
    useState<
      string | null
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


  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [])
  );


  function formatDeadline(
    value: string
  ) {
    const parts =
      value.split(
        '-'
      );


    const year =
      Number(
        parts[0]
      );


    const month =
      Number(
        parts[1]
      ) - 1;


    const day =
      Number(
        parts[2]
      );


    return new Date(
      year,
      month,
      day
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


  function isToday(
    timestamp:
      | string
      | null
  ) {
    if (
      !timestamp
    ) {
      return false;
    }


    const date =
      new Date(
        timestamp
      );


    const today =
      new Date();


    return (
      date.getFullYear() ===
        today.getFullYear() &&

      date.getMonth() ===
        today.getMonth() &&

      date.getDate() ===
        today.getDate()
    );
  }


  async function loadDashboard() {
    try {
      const {
        data: {
          user,
        },
      } =
        await supabase
          .auth
          .getUser();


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
          profile,

        error:
          profileError,
      } =
        await supabase
          .from(
            'profiles'
          )
          .select(
            `
            current_streak,
            longest_streak,
            treats_earned
            `
          )
          .eq(
            'id',
            user.id
          )
          .single();


      if (
        profileError
      ) {
        throw profileError;
      }


      setCurrentStreak(
        profile
          .current_streak ??
        0
      );


      setLongestStreak(
        profile
          .longest_streak ??
        0
      );


      setTreatsEarned(
        profile
          .treats_earned ??
        0
      );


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
            deadline,
            treat,
            treat_earned_at
            `
          )
          .order(
            'deadline',

            {
              ascending:
                true,
            }
          );


      if (
        goalError
      ) {
        throw goalError;
      }


      const goals =
        (
          goalData ??
          []
        ) as GoalRow[];


      const {
        data:
          taskData,

        error:
          taskError,
      } =
        await supabase
          .from(
            'tasks'
          )
          .select(
            `
            id,
            goal_id,
            title,
            completed,
            completed_at
            `
          );


      if (
        taskError
      ) {
        throw taskError;
      }


      const todayCount =
        (
          taskData ??
          []
        )
          .filter(
            (
              task
            ) =>
              task.completed &&
              isToday(
                task
                  .completed_at
              )
          )
          .length;


      setCompletedToday(
        todayCount
      );


      const goalMap =
        new Map<
          string,
          GoalRow
        >();


      goals.forEach(
        (
          goal
        ) => {
          goalMap.set(
            goal.id,
            goal
          );
        }
      );


      const incompleteTasks =
        (
          taskData ??
          []
        )
          .filter(
            (
              task
            ) =>
              !task.completed
          )
          .map(
            (
              task
            ) => {
              const goal =
                goalMap.get(
                  task.goal_id
                );


              return {
                id:
                  task.id,

                title:
                  task.title,

                goalTitle:
                  goal?.title ??
                  'Goal',

                deadline:
                  goal?.deadline ??
                  '',
              };
            }
          )
          .sort(
            (
              a,
              b
            ) =>
              a.deadline
                .localeCompare(
                  b.deadline
                )
          )
          .slice(
            0,
            3
          );


      setNextTasks(
        incompleteTasks
      );


      const nextActiveGoal =
        goals.find(
          (
            goal
          ) =>
            !goal
              .treat_earned_at
        );


      if (
        nextActiveGoal
      ) {
        setNextTreat(
          nextActiveGoal
            .treat
        );


        setNextTreatGoal(
          nextActiveGoal
            .title
        );
      } else {
        setNextTreat(
          null
        );


        setNextTreatGoal(
          null
        );
      }
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not load Today',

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


    await loadDashboard();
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
          Loading your day...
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
      <Text
        style={
          styles.greeting
        }
      >
        Good to see you
      </Text>


      <Text
        style={
          styles.title
        }
      >
        Campus TREAT
      </Text>


      <View
        style={
          styles.streakCard
        }
      >
        <View
          style={
            styles.streakHeader
          }
        >
          <View
            style={
              styles.streakTag
            }
          >
            <Text
              style={
                styles.streakTagText
              }
            >
              STREAK
            </Text>
          </View>

          <Text
            style={
              styles.cardLabel
            }
          >
            Current streak
          </Text>
        </View>


        <Text
          style={
            styles.streak
          }
        >
          {currentStreak}{' '}
          {currentStreak ===
          1
            ? 'day'
            : 'days'}
        </Text>


        <Text
          style={
            styles.streakDescription
          }
        >
          Best streak:{' '}
          {longestStreak}{' '}
          {longestStreak ===
          1
            ? 'day'
            : 'days'}
        </Text>
      </View>


      <View
        style={
          styles.summaryRow
        }
      >
        <View
          style={
            styles.summaryCard
          }
        >
          <Text
            style={
              styles.summaryTag
            }
          >
            TODAY
          </Text>

          <Text
            style={
              styles.summaryNumber
            }
          >
            {
              completedToday
            }
          </Text>

          <Text
            style={
              styles.summaryLabel
            }
          >
            Tasks done today
          </Text>
        </View>


        <View
          style={
            styles.summaryCard
          }
        >
          <Text
            style={
              styles.summaryTag
            }
          >
            TREAT
          </Text>

          <Text
            style={
              styles.summaryNumber
            }
          >
            {
              treatsEarned
            }
          </Text>

          <Text
            style={
              styles.summaryLabel
            }
          >
            TREATs earned
          </Text>
        </View>
      </View>


      <Text
        style={
          styles.sectionTitle
        }
      >
        Next up
      </Text>


      <View
        style={
          styles.tasksCard
        }
      >
        {nextTasks.length ===
        0 ? (
          <View
            style={
              styles.emptyArea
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
                DONE
              </Text>
            </View>

            <Text
              style={
                styles.emptyTitle
              }
            >
              You're caught up
            </Text>

            <Text
              style={
                styles.cardDescription
              }
            >
              Add another goal when
              you're ready.
            </Text>
          </View>
        ) : (
          nextTasks.map(
            (
              task,
              index
            ) => (
              <View
                key={
                  task.id
                }
                style={[
                  styles.taskRow,

                  index ===
                    nextTasks.length -
                      1 &&
                    styles.taskRowLast,
                ]}
              >
                <View
                  style={
                    styles.taskCircle
                  }
                />

                <View
                  style={
                    styles.taskTextArea
                  }
                >
                  <Text
                    style={
                      styles.taskTitle
                    }
                  >
                    {
                      task.title
                    }
                  </Text>

                  <Text
                    style={
                      styles.taskGoal
                    }
                  >
                    {
                      task.goalTitle
                    }

                    {task.deadline
                      ? ` - Due ${formatDeadline(
                          task.deadline
                        )}`
                      : ''}
                  </Text>
                </View>
              </View>
            )
          )
        )}
      </View>


      <Text
        style={
          styles.sectionTitle
        }
      >
        Next TREAT
      </Text>


      <View
        style={
          styles.treatCard
        }
      >
        <View
          style={
            styles.treatBadge
          }
        >
          <Text
            style={
              styles.treatBadgeText
            }
          >
            TREAT
          </Text>
        </View>


        <View
          style={
            styles.treatText
          }
        >
          {nextTreat ? (
            <>
              <Text
                style={
                  styles.treatTitle
                }
              >
                {
                  nextTreat
                }
              </Text>

              <Text
                style={
                  styles.treatDescription
                }
              >
                Complete{' '}
                {
                  nextTreatGoal
                }{' '}
                to unlock it.
              </Text>
            </>
          ) : (
            <>
              <Text
                style={
                  styles.treatTitle
                }
              >
                No active TREAT
              </Text>

              <Text
                style={
                  styles.treatDescription
                }
              >
                Create a new goal and
                choose something worth
                working toward.
              </Text>
            </>
          )}
        </View>
      </View>


      <TouchableOpacity
        style={
          styles.primaryButton
        }
        onPress={() =>
          router.push(
            '/(tabs)/goals'
          )
        }
      >
        <Text
          style={
            styles.primaryButtonText
          }
        >
          {nextTasks.length >
          0
            ? 'Work on Next Task'
            : 'View Goals'}
        </Text>
      </TouchableOpacity>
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
        theme.colors
          .background,
    },


    content: {
      padding:
        20,

      paddingTop:
        70,

      paddingBottom:
        40,
    },


    loadingContainer: {
      flex:
        1,

      justifyContent:
        'center',

      alignItems:
        'center',

      backgroundColor:
        theme.colors
          .background,
    },


    loadingText: {
      color:
        theme.colors
          .textMuted,

      marginTop:
        12,
    },


    greeting: {
      fontSize:
        16,

      color:
        theme.colors
          .textMuted,

      marginBottom:
        4,
    },


    title: {
      fontSize:
        30,

      fontWeight:
        '700',

      color:
        theme.colors.text,

      marginBottom:
        24,
    },


    streakCard: {
      backgroundColor:
        theme.colors.hero,

      borderRadius:
        18,

      padding:
        20,

      marginBottom:
        16,

      borderWidth:
        1,

      borderColor:
        theme.mode ===
        'dark'
          ? theme.colors
              .border
          : theme.colors
              .hero,
    },


    streakHeader: {
      flexDirection:
        'row',

      alignItems:
        'center',

      gap:
        9,
    },


    streakTag: {
      backgroundColor:
        theme.mode ===
        'dark'
          ? theme.colors
              .primarySoft
          : 'rgba(255,255,255,0.16)',

      borderRadius:
        999,

      paddingHorizontal:
        8,

      paddingVertical:
        4,
    },


    streakTagText: {
      color:
        theme.mode ===
        'dark'
          ? theme.colors
              .primarySoftText
          : '#FFFFFF',

      fontSize:
        9,

      fontWeight:
        '800',

      letterSpacing:
        0.7,
    },


    cardLabel: {
      color:
        theme.colors
          .heroSubtext,

      fontSize:
        14,
    },


    streak: {
      fontSize:
        30,

      fontWeight:
        '800',

      color:
        theme.colors
          .heroText,

      marginVertical:
        7,
    },


    streakDescription: {
      color:
        theme.colors
          .heroSubtext,

      fontSize:
        15,

      lineHeight:
        21,

      fontWeight:
        '500',
    },


    cardDescription: {
      color:
        theme.colors
          .textMuted,

      fontSize:
        15,

      lineHeight:
        21,
    },


    summaryRow: {
      flexDirection:
        'row',

      gap:
        12,

      marginBottom:
        28,
    },


    summaryCard: {
      flex:
        1,

      backgroundColor:
        theme.colors
          .surface,

      borderRadius:
        18,

      padding:
        18,

      borderWidth:
        1,

      borderColor:
        theme.colors
          .border,
    },


    summaryTag: {
      color:
        theme.colors
          .primarySoftText,

      backgroundColor:
        theme.colors
          .primarySoft,

      alignSelf:
        'flex-start',

      paddingHorizontal:
        7,

      paddingVertical:
        3,

      borderRadius:
        999,

      fontSize:
        8,

      fontWeight:
        '800',

      letterSpacing:
        0.6,

      marginBottom:
        8,
    },


    summaryNumber: {
      fontSize:
        25,

      fontWeight:
        '800',

      color:
        theme.colors.text,
    },


    summaryLabel: {
      color:
        theme.colors
          .textMuted,

      fontSize:
        13,

      marginTop:
        6,
    },


    sectionTitle: {
      fontSize:
        20,

      fontWeight:
        '700',

      color:
        theme.colors.text,

      marginBottom:
        12,
    },


    tasksCard: {
      backgroundColor:
        theme.colors
          .surface,

      borderRadius:
        18,

      paddingHorizontal:
        18,

      marginBottom:
        28,

      borderWidth:
        1,

      borderColor:
        theme.colors
          .border,
    },


    taskRow: {
      flexDirection:
        'row',

      alignItems:
        'center',

      paddingVertical:
        16,

      borderBottomWidth:
        1,

      borderBottomColor:
        theme.colors
          .border,
    },


    taskRowLast: {
      borderBottomWidth:
        0,
    },


    taskCircle: {
      width:
        22,

      height:
        22,

      borderRadius:
        11,

      borderWidth:
        2,

      borderColor:
        theme.colors.primary,

      marginRight:
        13,

      backgroundColor:
        theme.colors
          .surface,
    },


    taskTextArea: {
      flex:
        1,
    },


    taskTitle: {
      color:
        theme.colors.text,

      fontSize:
        16,

      fontWeight:
        '600',
    },


    taskGoal: {
      color:
        theme.colors
          .textMuted,

      fontSize:
        13,

      marginTop:
        4,
    },


    emptyArea: {
      alignItems:
        'center',

      paddingVertical:
        28,
    },


    emptyBadge: {
      backgroundColor:
        theme.colors
          .primarySoft,

      paddingHorizontal:
        12,

      paddingVertical:
        7,

      borderRadius:
        999,
    },


    emptyBadgeText: {
      color:
        theme.colors
          .primarySoftText,

      fontSize:
        10,

      fontWeight:
        '800',

      letterSpacing:
        0.7,
    },


    emptyTitle: {
      fontSize:
        18,

      fontWeight:
        '700',

      color:
        theme.colors.text,

      marginTop:
        10,

      marginBottom:
        4,
    },


    treatCard: {
      flexDirection:
        'row',

      backgroundColor:
        theme.colors
          .primarySoft,

      padding:
        18,

      borderRadius:
        18,

      marginBottom:
        20,

      alignItems:
        'center',

      borderWidth:
        1,

      borderColor:
        theme.colors
          .primarySoftText,
    },


    treatBadge: {
      minWidth:
        62,

      height:
        44,

      paddingHorizontal:
        9,

      borderRadius:
        12,

      backgroundColor:
        theme.colors.primary,

      alignItems:
        'center',

      justifyContent:
        'center',

      marginRight:
        14,
    },


    treatBadgeText: {
      color:
        theme.colors
          .primaryText,

      fontSize:
        10,

      fontWeight:
        '800',

      letterSpacing:
        0.7,
    },


    treatText: {
      flex:
        1,
    },


    treatTitle: {
      fontSize:
        18,

      fontWeight:
        '700',

      color:
        theme.colors.text,

      marginBottom:
        4,
    },


    treatDescription: {
      color:
        theme.colors
          .textSecondary,

      fontSize:
        15,

      lineHeight:
        21,
    },


    primaryButton: {
      backgroundColor:
        theme.colors.primary,

      padding:
        16,

      borderRadius:
        14,

      alignItems:
        'center',
    },


    primaryButtonText: {
      color:
        theme.colors
          .primaryText,

      fontSize:
        16,

      fontWeight:
        '700',
    },
  });
}