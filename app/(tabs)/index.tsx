import {
  useCallback,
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

import { supabase } from '../../lib/supabase';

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
  treat_earned_at: string | null;
};

export default function TodayScreen() {
  const [
    currentStreak,
    setCurrentStreak,
  ] = useState(0);

  const [
    longestStreak,
    setLongestStreak,
  ] = useState(0);

  const [
    treatsEarned,
    setTreatsEarned,
  ] = useState(0);

  const [
    completedToday,
    setCompletedToday,
  ] = useState(0);

  const [
    nextTasks,
    setNextTasks,
  ] = useState<
    DashboardTask[]
  >([]);

  const [
    nextTreat,
    setNextTreat,
  ] = useState<string | null>(
    null
  );

  const [
    nextTreatGoal,
    setNextTreatGoal,
  ] = useState<string | null>(
    null
  );

  const [loading, setLoading] =
    useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [])
  );

  function formatDeadline(
    value: string
  ) {
    const parts =
      value.split('-');

    const year =
      Number(parts[0]);

    const month =
      Number(parts[1]) - 1;

    const day =
      Number(parts[2]);

    return new Date(
      year,
      month,
      day
    ).toLocaleDateString(
      'en-US',
      {
        month: 'short',
        day: 'numeric',
      }
    );
  }

  function isToday(
    timestamp:
      | string
      | null
  ) {
    if (!timestamp) {
      return false;
    }

    const date =
      new Date(timestamp);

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
        data: { user },
      } =
        await supabase.auth.getUser();

      if (!user) {
        router.replace('/login');
        return;
      }

      const {
        data: profile,
        error: profileError,
      } =
        await supabase
          .from('profiles')
          .select(
            `
            current_streak,
            longest_streak,
            treats_earned
            `
          )
          .eq('id', user.id)
          .single();

      if (profileError) {
        throw profileError;
      }

      setCurrentStreak(
        profile.current_streak ?? 0
      );

      setLongestStreak(
        profile.longest_streak ?? 0
      );

      setTreatsEarned(
        profile.treats_earned ?? 0
      );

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
            deadline,
            treat,
            treat_earned_at
            `
          )
          .order(
            'deadline',
            {
              ascending: true,
            }
          );

      if (goalError) {
        throw goalError;
      }

      const goals =
        (goalData ??
          []) as GoalRow[];

      const {
        data: taskData,
        error: taskError,
      } =
        await supabase
          .from('tasks')
          .select(
            `
            id,
            goal_id,
            title,
            completed,
            completed_at
            `
          );

      if (taskError) {
        throw taskError;
      }

      const todayCount =
        (taskData ?? [])
          .filter(
            (task) =>
              task.completed &&
              isToday(
                task.completed_at
              )
          ).length;

      setCompletedToday(
        todayCount
      );

      const goalMap =
        new Map<
          string,
          GoalRow
        >();

      goals.forEach(
        (goal) => {
          goalMap.set(
            goal.id,
            goal
          );
        }
      );

      const incompleteTasks =
        (taskData ?? [])
          .filter(
            (task) =>
              !task.completed
          )
          .map((task) => {
            const goal =
              goalMap.get(
                task.goal_id
              );

            return {
              id: task.id,

              title:
                task.title,

              goalTitle:
                goal?.title ??
                'Goal',

              deadline:
                goal?.deadline ??
                '',
            };
          })
          .sort(
            (a, b) =>
              a.deadline.localeCompare(
                b.deadline
              )
          )
          .slice(0, 3);

      setNextTasks(
        incompleteTasks
      );

      const nextActiveGoal =
        goals.find(
          (goal) =>
            !goal.treat_earned_at
        );

      if (nextActiveGoal) {
        setNextTreat(
          nextActiveGoal.treat
        );

        setNextTreatGoal(
          nextActiveGoal.title
        );
      } else {
        setNextTreat(null);
        setNextTreatGoal(null);
      }
    } catch (error: any) {
      Alert.alert(
        'Could not load Today',
        error.message
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  async function refresh() {
    setRefreshing(true);

    await loadDashboard();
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
          Loading your day...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={
        styles.content
      }
      refreshControl={
        <RefreshControl
          refreshing={
            refreshing
          }
          onRefresh={refresh}
        />
      }
    >
      <Text
        style={
          styles.greeting
        }
      >
        Good to see you 👋
      </Text>

      <Text
        style={styles.title}
      >
        Campus TREAT
      </Text>

      <View
        style={
          styles.streakCard
        }
      >
        <Text
          style={
            styles.cardLabel
          }
        >
          Current streak
        </Text>

        <Text
          style={
            styles.streak
          }
        >
          🔥 {currentStreak}{' '}
          {currentStreak === 1
            ? 'day'
            : 'days'}
        </Text>

        <Text
          style={
            styles.cardDescription
          }
        >
          Best streak:{' '}
          {longestStreak}{' '}
          {longestStreak === 1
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
              styles.summaryNumber
            }
          >
            {completedToday}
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
              styles.summaryNumber
            }
          >
            🎁 {treatsEarned}
          </Text>

          <Text
            style={
              styles.summaryLabel
            }
          >
            Treats earned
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
        {nextTasks.length === 0 ? (
          <View
            style={
              styles.emptyArea
            }
          >
            <Text
              style={
                styles.emptyEmoji
              }
            >
              🎉
            </Text>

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
            (task) => (
              <View
                key={task.id}
                style={
                  styles.taskRow
                }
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
                    {task.title}
                  </Text>

                  <Text
                    style={
                      styles.taskGoal
                    }
                  >
                    {task.goalTitle}
                    {task.deadline
                      ? ` · Due ${formatDeadline(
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
        <Text
          style={
            styles.treatEmoji
          }
        >
          🎁
        </Text>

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
                {nextTreat}
              </Text>

              <Text
                style={
                  styles.cardDescription
                }
              >
                Complete{' '}
                {nextTreatGoal} to
                unlock it.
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
                  styles.cardDescription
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
          {nextTasks.length > 0
            ? 'Work on Next Task'
            : 'View Goals'}
        </Text>
      </TouchableOpacity>
    </ScrollView>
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
      padding: 20,
      paddingTop: 70,
      paddingBottom: 40,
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

    greeting: {
      fontSize: 16,
      color: '#6B7280',
      marginBottom: 4,
    },

    title: {
      fontSize: 30,
      fontWeight: '700',
      color: '#111827',
      marginBottom: 24,
    },

    streakCard: {
      backgroundColor:
        '#FFFFFF',
      borderRadius: 18,
      padding: 20,
      marginBottom: 16,
    },

    cardLabel: {
      color: '#6B7280',
      fontSize: 14,
    },

    streak: {
      fontSize: 28,
      fontWeight: '700',
      color: '#111827',
      marginVertical: 6,
    },

    cardDescription: {
      color: '#6B7280',
      fontSize: 15,
      lineHeight: 21,
    },

    summaryRow: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 28,
    },

    summaryCard: {
      flex: 1,
      backgroundColor:
        '#FFFFFF',
      borderRadius: 18,
      padding: 18,
    },

    summaryNumber: {
      fontSize: 23,
      fontWeight: '700',
      color: '#111827',
    },

    summaryLabel: {
      color: '#6B7280',
      fontSize: 13,
      marginTop: 6,
    },

    sectionTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: '#111827',
      marginBottom: 12,
    },

    tasksCard: {
      backgroundColor:
        '#FFFFFF',
      borderRadius: 18,
      paddingHorizontal: 18,
      marginBottom: 28,
    },

    taskRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderBottomColor:
        '#F3F4F6',
    },

    taskCircle: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      borderColor:
        '#006633',
      marginRight: 13,
    },

    taskTextArea: {
      flex: 1,
    },

    taskTitle: {
      color: '#111827',
      fontSize: 16,
      fontWeight: '600',
    },

    taskGoal: {
      color: '#6B7280',
      fontSize: 13,
      marginTop: 4,
    },

    emptyArea: {
      alignItems: 'center',
      paddingVertical: 28,
    },

    emptyEmoji: {
      fontSize: 35,
    },

    emptyTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: '#111827',
      marginTop: 8,
      marginBottom: 4,
    },

    treatCard: {
      flexDirection: 'row',
      backgroundColor:
        '#E7F3EB',
      padding: 18,
      borderRadius: 18,
      marginBottom: 20,
      alignItems: 'center',
    },

    treatEmoji: {
      fontSize: 38,
      marginRight: 14,
    },

    treatText: {
      flex: 1,
    },

    treatTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: '#111827',
      marginBottom: 4,
    },

    primaryButton: {
      backgroundColor:
        '#006633',
      padding: 16,
      borderRadius: 14,
      alignItems: 'center',
    },

    primaryButtonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '700',
    },
  });