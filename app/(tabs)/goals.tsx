import {
  useEffect,
  useMemo,
  useState,
} from 'react';

import DateTimePicker from '@react-native-community/datetimepicker';

import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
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

import {
  supabase,
} from '../../lib/supabase';

import {
  useAppTheme,
} from '../../context/ThemeContext';

import type {
  AppTheme,
} from '../../lib/theme';


type Task = {
  id: string;

  title: string;

  completed: boolean;

  completed_at:
    | string
    | null;
};


type Goal = {
  id: string;

  title: string;

  deadline: string;

  treat: string;

  completed_at:
    | string
    | null;

  treat_earned_at:
    | string
    | null;

  tasks:
    Task[];
};


export default function GoalsScreen() {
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
    goals,
    setGoals,
  ] =
    useState<
      Goal[]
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


  const [
    showGoalModal,
    setShowGoalModal,
  ] =
    useState(false);


  const [
    showGoalDetails,
    setShowGoalDetails,
  ] =
    useState(false);


  const [
    selectedGoalId,
    setSelectedGoalId,
  ] =
    useState<
      string | null
    >(null);


  const [
    newGoalTitle,
    setNewGoalTitle,
  ] =
    useState('');


  const [
    newDeadline,
    setNewDeadline,
  ] =
    useState<
      Date | null
    >(null);


  const [
    showDatePicker,
    setShowDatePicker,
  ] =
    useState(false);


  const [
    newTreat,
    setNewTreat,
  ] =
    useState('');


  const [
    newTask,
    setNewTask,
  ] =
    useState('');


  const [
    deletingGoalId,
    setDeletingGoalId,
  ] =
    useState<
      string | null
    >(null);


  const selectedGoal =
    goals.find(
      (
        goal
      ) =>
        goal.id ===
        selectedGoalId
    );


  useEffect(() => {
    checkUserAndLoadGoals();
  }, []);


  async function checkUserAndLoadGoals() {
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
      setLoading(
        false
      );


      router.replace(
        '/login'
      );


      return;
    }


    await loadGoals(
      true
    );
  }


  function formatDate(
    date: Date
  ) {
    return date
      .toLocaleDateString(
        'en-US',

        {
          month:
            'long',

          day:
            'numeric',

          year:
            'numeric',
        }
      );
  }


  function formatDatabaseDate(
    dateString: string
  ) {
    const parts =
      dateString.split(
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


    return formatDate(
      new Date(
        year,
        month,
        day
      )
    );
  }


  function dateToDatabaseString(
    date: Date
  ) {
    const year =
      date.getFullYear();


    const month =
      String(
        date.getMonth() +
          1
      ).padStart(
        2,
        '0'
      );


    const day =
      String(
        date.getDate()
      ).padStart(
        2,
        '0'
      );


    return `${year}-${month}-${day}`;
  }


  function getWebDeadlineBase() {
    const date =
      newDeadline
        ? new Date(
            newDeadline
          )
        : new Date();


    date.setHours(
      12,
      0,
      0,
      0
    );


    return date;
  }


  function setWebDeadlineDaysFromToday(
    daysFromToday:
      number
  ) {
    const date =
      new Date();


    date.setHours(
      12,
      0,
      0,
      0
    );


    date.setDate(
      date.getDate() +
      daysFromToday
    );


    setNewDeadline(
      date
    );
  }


  function adjustWebDeadline(
    daysToAdd:
      number
  ) {
    const date =
      getWebDeadlineBase();


    date.setDate(
      date.getDate() +
      daysToAdd
    );


    const today =
      new Date();


    today.setHours(
      12,
      0,
      0,
      0
    );


    if (
      date <
      today
    ) {
      setNewDeadline(
        today
      );


      return;
    }


    setNewDeadline(
      date
    );
  }


  function getGoalProgress(
    goal: Goal
  ) {
    if (
      goal.tasks.length ===
      0
    ) {
      return 0;
    }


    const completedTasks =
      goal.tasks
        .filter(
          (
            task
          ) =>
            task.completed
        )
        .length;


    return Math.round(
      (
        completedTasks /
        goal.tasks.length
      ) * 100
    );
  }


  async function loadGoals(
    showLoading =
      false
  ) {
    try {
      if (
        showLoading
      ) {
        setLoading(
          true
        );
      }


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
            completed_at,
            treat_earned_at,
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
        goalError
      ) {
        throw goalError;
      }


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
            completed_at,
            created_at
            `
          )
          .order(
            'created_at',

            {
              ascending:
                true,
            }
          );


      if (
        taskError
      ) {
        throw taskError;
      }


      const combinedGoals:
        Goal[] =
        (
          goalData ??
          []
        ).map(
          (
            goal
          ) => ({
            id:
              goal.id,

            title:
              goal.title,

            deadline:
              goal.deadline,

            treat:
              goal.treat,

            completed_at:
              goal.completed_at,

            treat_earned_at:
              goal.treat_earned_at,

            tasks:
              (
                taskData ??
                []
              )
                .filter(
                  (
                    task
                  ) =>
                    task.goal_id ===
                    goal.id
                )
                .map(
                  (
                    task
                  ) => ({
                    id:
                      task.id,

                    title:
                      task.title,

                    completed:
                      task.completed,

                    completed_at:
                      task.completed_at,
                  })
                ),
          })
        );


      setGoals(
        combinedGoals
      );
    } catch (
      error: any
    ) {
      Alert.alert(
        'Could not load goals',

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


  async function refreshGoals() {
    setRefreshing(
      true
    );


    await loadGoals(
      false
    );
  }


  async function createGoal() {
    if (
      !newGoalTitle
        .trim()
    ) {
      Alert.alert(
        'Goal required',

        'Please enter a name for your goal.'
      );


      return;
    }


    if (
      !newDeadline
    ) {
      Alert.alert(
        'Deadline required',

        'Please select a deadline.'
      );


      return;
    }


    if (
      !newTreat
        .trim()
    ) {
      Alert.alert(
        'TREAT required',

        'Choose something you want to reward yourself with.'
      );


      return;
    }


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
      data,
      error,
    } =
      await supabase
        .from(
          'goals'
        )
        .insert({
          user_id:
            user.id,

          title:
            newGoalTitle
              .trim(),

          deadline:
            dateToDatabaseString(
              newDeadline
            ),

          treat:
            newTreat
              .trim(),
        })
        .select()
        .single();


    if (
      error
    ) {
      Alert.alert(
        'Could not create goal',

        error.message
      );


      return;
    }


    const newGoal:
      Goal = {
      id:
        data.id,

      title:
        data.title,

      deadline:
        data.deadline,

      treat:
        data.treat,

      completed_at:
        data.completed_at,

      treat_earned_at:
        data.treat_earned_at,

      tasks:
        [],
    };


    setGoals(
      (
        currentGoals
      ) => [
        newGoal,
        ...currentGoals,
      ]
    );


    setNewGoalTitle(
      ''
    );


    setNewDeadline(
      null
    );


    setNewTreat(
      ''
    );


    setShowDatePicker(
      false
    );


    setShowGoalModal(
      false
    );
  }


  function openGoal(
    goalId: string
  ) {
    setSelectedGoalId(
      goalId
    );


    setNewTask(
      ''
    );


    setShowGoalDetails(
      true
    );
  }


  async function addTask() {
    if (
      !selectedGoalId
    ) {
      return;
    }


    if (
      !newTask.trim()
    ) {
      return;
    }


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
      return;
    }


    const {
      data,
      error,
    } =
      await supabase
        .from(
          'tasks'
        )
        .insert({
          goal_id:
            selectedGoalId,

          user_id:
            user.id,

          title:
            newTask
              .trim(),

          completed:
            false,
        })
        .select()
        .single();


    if (
      error
    ) {
      Alert.alert(
        'Could not add task',

        error.message
      );


      return;
    }


    setGoals(
      (
        currentGoals
      ) =>
        currentGoals
          .map(
            (
              goal
            ) => {
              if (
                goal.id !==
                selectedGoalId
              ) {
                return goal;
              }


              return {
                ...goal,

                tasks: [
                  ...goal.tasks,

                  {
                    id:
                      data.id,

                    title:
                      data.title,

                    completed:
                      data.completed,

                    completed_at:
                      data.completed_at,
                  },
                ],
              };
            }
          )
    );


    setNewTask(
      ''
    );
  }


  async function toggleTask(
    taskId: string
  ) {
    if (
      !selectedGoalId
    ) {
      return;
    }


    const currentGoal =
      goals.find(
        (
          goal
        ) =>
          goal.id ===
          selectedGoalId
      );


    if (
      !currentGoal
    ) {
      return;
    }


    const currentTask =
      currentGoal.tasks
        .find(
          (
            task
          ) =>
            task.id ===
            taskId
        );


    if (
      !currentTask
    ) {
      return;
    }


    const newCompletedValue =
      !currentTask.completed;


    const willCompleteGoal =
      newCompletedValue &&
      currentGoal.tasks
        .every(
          (
            task
          ) =>
            task.id ===
            taskId
              ? true
              : task.completed
        );


    const treatWasAlreadyEarned =
      !!currentGoal
        .treat_earned_at;


    const {
      error,
    } =
      await supabase
        .rpc(
          'set_task_completion',

          {
            p_task_id:
              taskId,

            p_completed:
              newCompletedValue,
          }
        );


    if (
      error
    ) {
      Alert.alert(
        'Could not update task',

        error.message
      );


      return;
    }


    await loadGoals(
      false
    );


    if (
      willCompleteGoal &&
      !treatWasAlreadyEarned
    ) {
      Alert.alert(
        'TREAT unlocked!',

        currentGoal.treat
      );
    }
  }


  async function performDeleteGoal(
    goalId:
      string
  ) {
    try {
      setDeletingGoalId(
        goalId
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
        Read any TREAT Moment image
        paths before deleting the goal.

        If the database relationship
        cascades TREAT Moments when a
        goal is deleted, we can still
        clean up the private Storage
        files afterward.
      */

      const {
        data:
          goalMoments,

        error:
          momentReadError,
      } =
        await supabase
          .from(
            'treat_moments'
          )
          .select(
            `
            id,
            image_path
            `
          )
          .eq(
            'goal_id',
            goalId
          )
          .eq(
            'user_id',
            user.id
          );


      if (
        momentReadError
      ) {
        throw momentReadError;
      }


      let {
        data:
          deletedGoals,

        error:
          deleteError,
      } =
        await supabase
          .from(
            'goals'
          )
          .delete()
          .eq(
            'id',
            goalId
          )
          .eq(
            'user_id',
            user.id
          )
          .select(
            'id'
          );


      /*
        Some database schemas may not
        cascade TREAT Moments when the
        parent goal is deleted.

        If that foreign-key relationship
        blocks the goal deletion, remove
        this user's TREAT Moment first and
        retry the goal delete.
      */

      if (
        deleteError?.code ===
          '23503' &&
        (
          goalMoments ??
          []
        ).length >
          0
      ) {
        const momentIds =
          (
            goalMoments ??
            []
          ).map(
            (
              moment
            ) =>
              moment.id
          );


        const {
          error:
            momentDeleteError,
        } =
          await supabase
            .from(
              'treat_moments'
            )
            .delete()
            .in(
              'id',
              momentIds
            )
            .eq(
              'user_id',
              user.id
            );


        if (
          momentDeleteError
        ) {
          throw momentDeleteError;
        }


        const retry =
          await supabase
            .from(
              'goals'
            )
            .delete()
            .eq(
              'id',
              goalId
            )
            .eq(
              'user_id',
              user.id
            )
            .select(
              'id'
            );


        deletedGoals =
          retry.data;

        deleteError =
          retry.error;
      }


      if (
        deleteError
      ) {
        throw deleteError;
      }


      if (
        !deletedGoals ||
        deletedGoals.length ===
          0
      ) {
        throw new Error(
          'The goal could not be deleted. Your account may not have permission to delete this goal.'
        );
      }


      const imagePaths =
        (
          goalMoments ??
          []
        )
          .map(
            (
              moment
            ) =>
              moment.image_path
          )
          .filter(
            (
              imagePath
            ): imagePath is string =>
              !!imagePath
          );


      if (
        imagePaths.length >
        0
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
            .remove(
              imagePaths
            );


        if (
          storageError
        ) {
          console.warn(
            'Goal deleted, but a TREAT Moment image could not be removed:',
            storageError.message
          );
        }
      }


      setGoals(
        (
          currentGoals
        ) =>
          currentGoals
            .filter(
              (
                goal
              ) =>
                goal.id !==
                goalId
            )
      );


      setShowGoalDetails(
        false
      );


      setSelectedGoalId(
        null
      );
    } catch (
      error: any
    ) {
      if (
        Platform.OS ===
          'web' &&
        typeof window !==
          'undefined'
      ) {
        window.alert(
          `Could not delete goal: ${error.message}`
        );
      } else {
        Alert.alert(
          'Could not delete goal',
          error.message
        );
      }
    } finally {
      setDeletingGoalId(
        null
      );
    }
  }


  function deleteGoal(
    goalId:
      string
  ) {
    const message =
      'This will delete the goal, its tasks, and any TREAT Moment shared from this goal.';


    if (
      Platform.OS ===
        'web' &&
      typeof window !==
        'undefined'
    ) {
      const confirmed =
        window.confirm(
          `Delete goal?\n\n${message}`
        );


      if (
        confirmed
      ) {
        void performDeleteGoal(
          goalId
        );
      }


      return;
    }


    Alert.alert(
      'Delete goal?',

      message,

      [
        {
          text:
            'Cancel',

          style:
            'cancel',
        },

        {
          text:
            'Delete',

          style:
            'destructive',

          onPress:
            () => {
              void performDeleteGoal(
                goalId
              );
            },
        },
      ]
    );
  }


  function closeCreateModal() {
    setShowGoalModal(
      false
    );


    setShowDatePicker(
      false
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
          Loading goals...
        </Text>
      </View>
    );
  }


  return (
    <View
      style={
        styles.screen
      }
    >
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
              refreshGoals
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
                styles.title
              }
            >
              Goals
            </Text>

            <Text
              style={
                styles.subtitle
              }
            >
              Work toward something
              worth celebrating.
            </Text>
          </View>


          <TouchableOpacity
            style={
              styles.addButton
            }
            onPress={() =>
              setShowGoalModal(
                true
              )
            }
          >
            <Text
              style={
                styles.addButtonText
              }
            >
              +
            </Text>
          </TouchableOpacity>
        </View>


        {goals.length ===
          0 && (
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
                GOAL
              </Text>
            </View>

            <Text
              style={
                styles.emptyTitle
              }
            >
              No goals yet
            </Text>

            <Text
              style={
                styles.emptyText
              }
            >
              Create your first
              goal and choose a
              TREAT to work toward.
            </Text>
          </View>
        )}


        {goals.map(
          (
            goal
          ) => {
            const progress =
              getGoalProgress(
                goal
              );


            const treatEarned =
              !!goal
                .treat_earned_at;


            return (
              <TouchableOpacity
                key={
                  goal.id
                }
                style={
                  styles.goalCard
                }
                onPress={() =>
                  openGoal(
                    goal.id
                  )
                }
                activeOpacity={
                  0.8
                }
              >
                <View
                  style={
                    styles.goalHeader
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

                  <View
                    style={
                      styles.percentBadge
                    }
                  >
                    <Text
                      style={
                        styles.percent
                      }
                    >
                      {
                        progress
                      }%
                    </Text>
                  </View>
                </View>


                <View
                  style={
                    styles.progressBackground
                  }
                >
                  <View
                    style={[
                      styles.progressFill,

                      {
                        width:
                          `${progress}%`,
                      },
                    ]}
                  />
                </View>


                <Text
                  style={
                    styles.detail
                  }
                >
                  Due:{' '}
                  {
                    formatDatabaseDate(
                      goal.deadline
                    )
                  }
                </Text>


                <Text
                  style={
                    styles.taskCount
                  }
                >
                  {
                    goal.tasks
                      .filter(
                        (
                          task
                        ) =>
                          task.completed
                      )
                      .length
                  }{' '}
                  of{' '}
                  {
                    goal.tasks
                      .length
                  }{' '}
                  tasks complete
                </Text>


                <View
                  style={[
                    styles.treatBox,

                    treatEarned &&
                      styles.treatBoxUnlocked,
                  ]}
                >
                  <Text
                    style={
                      styles.treatText
                    }
                  >
                    {treatEarned
                      ? 'TREAT UNLOCKED'
                      : 'TREAT'}
                  </Text>

                  <Text
                    style={
                      styles.treatName
                    }
                  >
                    {
                      goal.treat
                    }
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }
        )}
      </ScrollView>


      <Modal
        visible={
          showGoalModal
        }
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={
          closeCreateModal
        }
      >
        <ScrollView
          style={
            styles.modalContainer
          }
          contentContainerStyle={
            styles.modalContent
          }
          keyboardShouldPersistTaps="handled"
        >
          <Text
            style={
              styles.modalEyebrow
            }
          >
            NEW GOAL
          </Text>

          <Text
            style={
              styles.modalTitle
            }
          >
            Create Goal
          </Text>


          <Text
            style={
              styles.inputLabel
            }
          >
            What are you working
            toward?
          </Text>


          <TextInput
            style={
              styles.input
            }
            placeholder="Finish my CS project"
            placeholderTextColor={
              theme.colors.textMuted
            }
            value={
              newGoalTitle
            }
            onChangeText={
              setNewGoalTitle
            }
            selectionColor={
              theme.colors.primary
            }
          />


          <Text
            style={
              styles.inputLabel
            }
          >
            Deadline date
          </Text>


          <TouchableOpacity
            style={
              styles.dateButton
            }
            onPress={() =>
              setShowDatePicker(
                true
              )
            }
          >
            <Text
              style={
                newDeadline
                  ? styles.dateText
                  : styles.datePlaceholder
              }
            >
              {newDeadline
                ? formatDate(
                    newDeadline
                  )
                : 'Select a deadline'}
            </Text>

            <Text
              style={
                styles.dateAction
              }
            >
              Select
            </Text>
          </TouchableOpacity>


          {showDatePicker && (
            <>
              <View
                style={
                  styles.datePickerContainer
                }
              >
                {Platform.OS ===
                'web' ? (
                  <View
                    style={
                      styles.webDateEditor
                    }
                  >
                    <Text
                      style={
                        styles.webDateValue
                      }
                    >
                      {
                        formatDate(
                          getWebDeadlineBase()
                        )
                      }
                    </Text>


                    <Text
                      style={
                        styles.webDateHelp
                      }
                    >
                      Choose a deadline
                      date.
                    </Text>


                    <View
                      style={
                        styles.webDateQuickRow
                      }
                    >
                      <TouchableOpacity
                        style={
                          styles.webDateQuickButton
                        }
                        onPress={() =>
                          setWebDeadlineDaysFromToday(
                            0
                          )
                        }
                      >
                        <Text
                          style={
                            styles.webDateQuickText
                          }
                        >
                          Today
                        </Text>
                      </TouchableOpacity>


                      <TouchableOpacity
                        style={
                          styles.webDateQuickButton
                        }
                        onPress={() =>
                          setWebDeadlineDaysFromToday(
                            1
                          )
                        }
                      >
                        <Text
                          style={
                            styles.webDateQuickText
                          }
                        >
                          Tomorrow
                        </Text>
                      </TouchableOpacity>
                    </View>


                    <View
                      style={
                        styles.webDateQuickRow
                      }
                    >
                      <TouchableOpacity
                        style={
                          styles.webDateQuickButton
                        }
                        onPress={() =>
                          setWebDeadlineDaysFromToday(
                            7
                          )
                        }
                      >
                        <Text
                          style={
                            styles.webDateQuickText
                          }
                        >
                          + 1 week
                        </Text>
                      </TouchableOpacity>


                      <TouchableOpacity
                        style={
                          styles.webDateQuickButton
                        }
                        onPress={() =>
                          setWebDeadlineDaysFromToday(
                            30
                          )
                        }
                      >
                        <Text
                          style={
                            styles.webDateQuickText
                          }
                        >
                          + 30 days
                        </Text>
                      </TouchableOpacity>
                    </View>


                    <View
                      style={
                        styles.webDateQuickRow
                      }
                    >
                      <TouchableOpacity
                        style={
                          styles.webDateAdjustButton
                        }
                        onPress={() =>
                          adjustWebDeadline(
                            -1
                          )
                        }
                      >
                        <Text
                          style={
                            styles.webDateAdjustText
                          }
                        >
                          - 1 day
                        </Text>
                      </TouchableOpacity>


                      <TouchableOpacity
                        style={
                          styles.webDateAdjustButton
                        }
                        onPress={() =>
                          adjustWebDeadline(
                            1
                          )
                        }
                      >
                        <Text
                          style={
                            styles.webDateAdjustText
                          }
                        >
                          + 1 day
                        </Text>
                      </TouchableOpacity>
                    </View>


                    <TouchableOpacity
                      style={
                        styles.webDateDoneButton
                      }
                      onPress={() =>
                        setShowDatePicker(
                          false
                        )
                      }
                    >
                      <Text
                        style={
                          styles.webDateDoneText
                        }
                      >
                        Done
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <DateTimePicker
                    value={
                      newDeadline ||
                      new Date()
                    }
                    mode="date"
                    minimumDate={
                      new Date()
                    }
                    display={
                      Platform.OS ===
                      'ios'
                        ? 'spinner'
                        : 'default'
                    }
                    themeVariant={
                      isDark
                        ? 'dark'
                        : 'light'
                    }
                    textColor={
                      theme.colors.text
                    }
                    onChange={(
                      _event,
                      selectedDate
                    ) => {
                      if (
                        Platform.OS ===
                        'android'
                      ) {
                        setShowDatePicker(
                          false
                        );
                      }


                      if (
                        selectedDate
                      ) {
                        setNewDeadline(
                          selectedDate
                        );
                      }
                    }}
                  />
                )}
              </View>


              {Platform.OS ===
                'ios' && (
                <TouchableOpacity
                  style={
                    styles.dateDoneButton
                  }
                  onPress={() =>
                    setShowDatePicker(
                      false
                    )
                  }
                >
                  <Text
                    style={
                      styles.dateDoneText
                    }
                  >
                    Done
                  </Text>
                </TouchableOpacity>
              )}
            </>
          )}


          <Text
            style={
              styles.inputLabel
            }
          >
            What will your TREAT
            be?
          </Text>


          <TextInput
            style={
              styles.input
            }
            placeholder="Get Korean BBQ"
            placeholderTextColor={
              theme.colors.textMuted
            }
            value={
              newTreat
            }
            onChangeText={
              setNewTreat
            }
            selectionColor={
              theme.colors.primary
            }
          />


          <View
            style={
              styles.modalButtons
            }
          >
            <TouchableOpacity
              style={
                styles.cancelButton
              }
              onPress={
                closeCreateModal
              }
            >
              <Text
                style={
                  styles.cancelButtonText
                }
              >
                Cancel
              </Text>
            </TouchableOpacity>


            <TouchableOpacity
              style={
                styles.saveButton
              }
              onPress={
                createGoal
              }
            >
              <Text
                style={
                  styles.saveButtonText
                }
              >
                Create Goal
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </Modal>


      <Modal
        visible={
          showGoalDetails
        }
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() =>
          setShowGoalDetails(
            false
          )
        }
      >
        {selectedGoal && (
          <ScrollView
            style={
              styles.modalContainer
            }
            contentContainerStyle={
              styles.modalContent
            }
            keyboardShouldPersistTaps="handled"
          >
            <TouchableOpacity
              style={
                styles.backButton
              }
              onPress={() =>
                setShowGoalDetails(
                  false
                )
              }
            >
              <Text
                style={
                  styles.closeText
                }
              >
                {'< Back'}
              </Text>
            </TouchableOpacity>


            <Text
              style={
                styles.modalTitle
              }
            >
              {
                selectedGoal.title
              }
            </Text>


            <Text
              style={
                styles.goalDeadline
              }
            >
              Due{' '}
              {
                formatDatabaseDate(
                  selectedGoal
                    .deadline
                )
              }
            </Text>


            <View
              style={
                styles.detailProgressCard
              }
            >
              <View
                style={
                  styles.progressDetailTop
                }
              >
                <View>
                  <Text
                    style={
                      styles.progressBig
                    }
                  >
                    {
                      getGoalProgress(
                        selectedGoal
                      )
                    }
                    %
                  </Text>

                  <Text
                    style={
                      styles.progressLabel
                    }
                  >
                    Goal progress
                  </Text>
                </View>


                <View
                  style={
                    styles.progressStatusBadge
                  }
                >
                  <Text
                    style={
                      styles.progressStatusText
                    }
                  >
                    {
                      selectedGoal
                        .tasks
                        .filter(
                          (
                            task
                          ) =>
                            task.completed
                        )
                        .length
                    }
                    /
                    {
                      selectedGoal
                        .tasks
                        .length
                    }
                  </Text>
                </View>
              </View>


              <View
                style={
                  styles.progressBackground
                }
              >
                <View
                  style={[
                    styles.progressFill,

                    {
                      width:
                        `${getGoalProgress(
                          selectedGoal
                        )}%`,
                    },
                  ]}
                />
              </View>
            </View>


            <View
              style={
                styles.detailTreatCard
              }
            >
              <Text
                style={
                  styles.detailTreatTitle
                }
              >
                {selectedGoal
                  .treat_earned_at
                  ? 'TREAT UNLOCKED'
                  : 'YOUR TREAT'}
              </Text>

              <Text
                style={
                  styles.detailTreatName
                }
              >
                {
                  selectedGoal.treat
                }
              </Text>
            </View>


            <Text
              style={
                styles.sectionTitle
              }
            >
              Tasks
            </Text>


            {selectedGoal
              .tasks.length ===
              0 && (
              <Text
                style={
                  styles.noTasks
                }
              >
                No tasks yet. Add
                your first step
                below.
              </Text>
            )}


            <FlatList
              data={
                selectedGoal.tasks
              }
              scrollEnabled={
                false
              }
              keyExtractor={(
                item
              ) =>
                item.id
              }
              renderItem={({
                item,
              }) => (
                <Pressable
                  style={
                    styles.taskRow
                  }
                  onPress={() =>
                    toggleTask(
                      item.id
                    )
                  }
                >
                  <View
                    style={[
                      styles.checkbox,

                      item.completed &&
                        styles.checkboxCompleted,
                    ]}
                  >
                    {item.completed && (
                      <View
                        style={
                          styles.checkboxMark
                        }
                      />
                    )}
                  </View>


                  <Text
                    style={[
                      styles.taskTitle,

                      item.completed &&
                        styles.taskCompleted,
                    ]}
                  >
                    {
                      item.title
                    }
                  </Text>
                </Pressable>
              )}
            />


            <View
              style={
                styles.addTaskRow
              }
            >
              <TextInput
                style={
                  styles.taskInput
                }
                placeholder="Add another task"
                placeholderTextColor={
                  theme.colors
                    .textMuted
                }
                value={
                  newTask
                }
                onChangeText={
                  setNewTask
                }
                onSubmitEditing={
                  addTask
                }
                returnKeyType="done"
                selectionColor={
                  theme.colors.primary
                }
              />


              <TouchableOpacity
                style={
                  styles.addTaskButton
                }
                onPress={
                  addTask
                }
              >
                <Text
                  style={
                    styles.addTaskButtonText
                  }
                >
                  +
                </Text>
              </TouchableOpacity>
            </View>


            <TouchableOpacity
              style={[
                styles.deleteButton,

                deletingGoalId ===
                  selectedGoal.id &&
                  styles.deleteButtonDisabled,
              ]}
              onPress={() =>
                deleteGoal(
                  selectedGoal.id
                )
              }
              disabled={
                deletingGoalId ===
                selectedGoal.id
              }
            >
              {deletingGoalId ===
              selectedGoal.id ? (
                <ActivityIndicator
                  color={
                    theme.colors.danger
                  }
                />
              ) : (
                <Text
                  style={
                    styles.deleteText
                  }
                >
                  Delete Goal
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        )}
      </Modal>
    </View>
  );
}


function createStyles(
  theme:
    AppTheme
) {
  return StyleSheet.create({
    screen: {
      flex: 1,

      backgroundColor:
        theme.colors
          .background,
    },


    container: {
      flex: 1,

      backgroundColor:
        theme.colors
          .background,
    },


    content: {
      padding: 20,

      paddingTop: 70,

      paddingBottom: 40,
    },


    loadingContainer: {
      flex: 1,

      backgroundColor:
        theme.colors
          .background,

      alignItems:
        'center',

      justifyContent:
        'center',
    },


    loadingText: {
      marginTop: 12,

      color:
        theme.colors
          .textMuted,
    },


    header: {
      flexDirection:
        'row',

      justifyContent:
        'space-between',

      alignItems:
        'center',

      marginBottom: 24,
    },


    headerText: {
      flex: 1,

      paddingRight: 12,
    },


    title: {
      fontSize: 30,

      fontWeight:
        '700',

      color:
        theme.colors.text,
    },


    subtitle: {
      marginTop: 4,

      color:
        theme.colors
          .textMuted,

      fontSize: 15,
    },


    addButton: {
      width: 48,

      height: 48,

      backgroundColor:
        theme.colors.primary,

      borderRadius: 24,

      justifyContent:
        'center',

      alignItems:
        'center',
    },


    addButtonText: {
      color:
        theme.colors
          .primaryText,

      fontSize: 30,

      lineHeight: 32,

      fontWeight:
        '500',
    },


    goalCard: {
      backgroundColor:
        theme.colors.surface,

      padding: 20,

      borderRadius: 18,

      marginBottom: 16,

      borderWidth: 1,

      borderColor:
        theme.colors.border,
    },


    goalHeader: {
      flexDirection:
        'row',

      justifyContent:
        'space-between',

      alignItems:
        'flex-start',
    },


    goalTitle: {
      flex: 1,

      fontSize: 18,

      fontWeight:
        '700',

      color:
        theme.colors.text,

      paddingRight: 10,
    },


    percentBadge: {
      backgroundColor:
        theme.colors
          .primarySoft,

      borderRadius: 999,

      paddingHorizontal: 9,

      paddingVertical: 5,
    },


    percent: {
      color:
        theme.colors
          .primarySoftText,

      fontWeight:
        '800',

      fontSize: 12,
    },


    progressBackground: {
      backgroundColor:
        theme.colors
          .border,

      height: 10,

      borderRadius: 10,

      marginVertical: 16,

      overflow:
        'hidden',
    },


    progressFill: {
      height:
        '100%',

      backgroundColor:
        theme.colors.primary,

      borderRadius: 10,
    },


    detail: {
      color:
        theme.colors
          .textMuted,

      marginBottom: 5,
    },


    taskCount: {
      color:
        theme.colors
          .textMuted,

      marginBottom: 14,
    },


    treatBox: {
      backgroundColor:
        theme.colors
          .surfaceSecondary,

      padding: 14,

      borderRadius: 12,

      borderWidth: 1,

      borderColor:
        theme.colors.border,
    },


    treatBoxUnlocked: {
      backgroundColor:
        theme.colors
          .primarySoft,

      borderColor:
        theme.colors
          .primarySoftText,
    },


    treatText: {
      fontSize: 11,

      color:
        theme.colors
          .primarySoftText,

      fontWeight:
        '800',

      letterSpacing: 0.6,

      marginBottom: 4,
    },


    treatName: {
      fontSize: 15,

      color:
        theme.colors.text,

      fontWeight:
        '600',
    },


    emptyCard: {
      backgroundColor:
        theme.colors.surface,

      borderRadius: 18,

      padding: 30,

      alignItems:
        'center',

      borderWidth: 1,

      borderColor:
        theme.colors.border,
    },


    emptyBadge: {
      backgroundColor:
        theme.colors
          .primarySoft,

      borderRadius: 999,

      paddingHorizontal: 12,

      paddingVertical: 7,
    },


    emptyBadgeText: {
      color:
        theme.colors
          .primarySoftText,

      fontWeight:
        '800',

      fontSize: 10,

      letterSpacing: 0.8,
    },


    emptyTitle: {
      fontSize: 19,

      fontWeight:
        '700',

      marginTop: 12,

      color:
        theme.colors.text,
    },


    emptyText: {
      color:
        theme.colors
          .textMuted,

      textAlign:
        'center',

      marginTop: 6,

      lineHeight: 20,
    },


    modalContainer: {
      flex: 1,

      backgroundColor:
        theme.colors
          .background,
    },


    modalContent: {
      padding: 24,

      paddingTop: 60,

      paddingBottom: 60,
    },


    modalEyebrow: {
      color:
        theme.colors.primary,

      fontWeight:
        '800',

      fontSize: 10,

      letterSpacing: 1.2,

      marginBottom: 6,
    },


    modalTitle: {
      fontSize: 28,

      fontWeight:
        '700',

      color:
        theme.colors.text,

      marginBottom: 24,
    },


    inputLabel: {
      fontSize: 15,

      fontWeight:
        '600',

      color:
        theme.colors
          .textSecondary,

      marginBottom: 7,
    },


    input: {
      backgroundColor:
        theme.colors
          .inputBackground,

      borderWidth: 1,

      borderColor:
        theme.colors
          .borderStrong,

      borderRadius: 14,

      paddingHorizontal: 16,

      paddingVertical: 14,

      fontSize: 16,

      color:
        theme.colors.text,

      marginBottom: 20,
    },


    dateButton: {
      backgroundColor:
        theme.colors
          .inputBackground,

      borderWidth: 1,

      borderColor:
        theme.colors
          .borderStrong,

      borderRadius: 14,

      paddingHorizontal: 16,

      paddingVertical: 15,

      marginBottom: 20,

      flexDirection:
        'row',

      justifyContent:
        'space-between',

      alignItems:
        'center',
    },


    dateText: {
      flex: 1,

      fontSize: 16,

      color:
        theme.colors.text,

      paddingRight: 10,
    },


    datePlaceholder: {
      flex: 1,

      fontSize: 16,

      color:
        theme.colors
          .textMuted,

      paddingRight: 10,
    },


    dateAction: {
      color:
        theme.colors.primary,

      fontWeight:
        '700',

      fontSize: 13,
    },


    datePickerContainer: {
      backgroundColor:
        theme.colors.surface,

      borderRadius: 14,

      paddingVertical: 8,

      marginBottom: 12,

      borderWidth: 1,

      borderColor:
        theme.colors.border,

      overflow:
        'hidden',
    },


    webDateEditor: {
      paddingHorizontal: 14,

      paddingVertical: 10,
    },


    webDateValue: {
      color:
        theme.colors.text,

      fontSize: 21,

      fontWeight:
        '800',

      textAlign:
        'center',
    },


    webDateHelp: {
      color:
        theme.colors.textMuted,

      fontSize: 12,

      textAlign:
        'center',

      marginTop: 4,

      marginBottom: 14,
    },


    webDateQuickRow: {
      flexDirection:
        'row',

      gap: 10,

      marginBottom: 10,
    },


    webDateQuickButton: {
      flex: 1,

      minHeight: 42,

      alignItems:
        'center',

      justifyContent:
        'center',

      borderRadius: 10,

      borderWidth: 1,

      borderColor:
        theme.colors.borderStrong,

      backgroundColor:
        theme.colors.surfaceSecondary,

      paddingHorizontal: 10,
    },


    webDateQuickText: {
      color:
        theme.colors.text,

      fontSize: 13,

      fontWeight:
        '700',
    },


    webDateAdjustButton: {
      flex: 1,

      minHeight: 42,

      alignItems:
        'center',

      justifyContent:
        'center',

      borderRadius: 10,

      borderWidth: 1,

      borderColor:
        theme.colors.primary,

      backgroundColor:
        theme.colors.surface,

      paddingHorizontal: 10,
    },


    webDateAdjustText: {
      color:
        theme.colors.primary,

      fontSize: 13,

      fontWeight:
        '700',
    },


    webDateDoneButton: {
      minHeight: 42,

      alignItems:
        'center',

      justifyContent:
        'center',

      borderRadius: 10,

      backgroundColor:
        theme.colors.primary,

      marginTop: 2,
    },


    webDateDoneText: {
      color:
        theme.colors.primaryText,

      fontSize: 13,

      fontWeight:
        '700',
    },


    dateDoneButton: {
      backgroundColor:
        theme.colors.primary,

      borderRadius: 12,

      padding: 12,

      alignItems:
        'center',

      marginBottom: 20,
    },


    dateDoneText: {
      color:
        theme.colors
          .primaryText,

      fontWeight:
        '700',
    },


    modalButtons: {
      flexDirection:
        'row',

      gap: 12,

      marginTop: 10,
    },


    cancelButton: {
      flex: 1,

      borderWidth: 1,

      borderColor:
        theme.colors
          .borderStrong,

      padding: 15,

      borderRadius: 14,

      alignItems:
        'center',

      backgroundColor:
        theme.colors.surface,
    },


    cancelButtonText: {
      color:
        theme.colors
          .textSecondary,

      fontWeight:
        '600',
    },


    saveButton: {
      flex: 1,

      backgroundColor:
        theme.colors.primary,

      padding: 15,

      borderRadius: 14,

      alignItems:
        'center',
    },


    saveButtonText: {
      color:
        theme.colors
          .primaryText,

      fontWeight:
        '700',
    },


    backButton: {
      alignSelf:
        'flex-start',
    },


    closeText: {
      color:
        theme.colors.primary,

      fontSize: 16,

      fontWeight:
        '600',

      marginBottom: 20,
    },


    goalDeadline: {
      color:
        theme.colors
          .textMuted,

      fontSize: 16,

      marginTop: -16,

      marginBottom: 20,
    },


    detailProgressCard: {
      backgroundColor:
        theme.colors.surface,

      borderRadius: 18,

      padding: 20,

      marginBottom: 16,

      borderWidth: 1,

      borderColor:
        theme.colors.border,
    },


    progressDetailTop: {
      flexDirection:
        'row',

      alignItems:
        'center',

      justifyContent:
        'space-between',
    },


    progressBig: {
      fontSize: 30,

      fontWeight:
        '700',

      color:
        theme.colors.primary,
    },


    progressLabel: {
      color:
        theme.colors
          .textMuted,

      marginTop: 3,
    },


    progressStatusBadge: {
      backgroundColor:
        theme.colors
          .primarySoft,

      paddingHorizontal: 10,

      paddingVertical: 6,

      borderRadius: 999,
    },


    progressStatusText: {
      color:
        theme.colors
          .primarySoftText,

      fontWeight:
        '800',

      fontSize: 12,
    },


    detailTreatCard: {
      backgroundColor:
        theme.colors
          .primarySoft,

      borderRadius: 18,

      padding: 20,

      marginBottom: 28,

      borderWidth: 1,

      borderColor:
        theme.colors
          .primarySoftText,
    },


    detailTreatTitle: {
      color:
        theme.colors
          .primarySoftText,

      fontWeight:
        '800',

      fontSize: 12,

      letterSpacing: 0.6,
    },


    detailTreatName: {
      fontSize: 19,

      fontWeight:
        '700',

      color:
        theme.colors.text,

      marginTop: 6,
    },


    sectionTitle: {
      fontSize: 20,

      fontWeight:
        '700',

      marginBottom: 12,

      color:
        theme.colors.text,
    },


    noTasks: {
      color:
        theme.colors
          .textMuted,

      marginBottom: 16,
    },


    taskRow: {
      backgroundColor:
        theme.colors.surface,

      borderRadius: 14,

      padding: 15,

      marginBottom: 10,

      flexDirection:
        'row',

      alignItems:
        'center',

      borderWidth: 1,

      borderColor:
        theme.colors.border,
    },


    checkbox: {
      width: 26,

      height: 26,

      borderRadius: 8,

      borderWidth: 2,

      borderColor:
        theme.colors
          .borderStrong,

      justifyContent:
        'center',

      alignItems:
        'center',

      marginRight: 12,

      backgroundColor:
        theme.colors.surface,
    },


    checkboxCompleted: {
      backgroundColor:
        theme.colors.primary,

      borderColor:
        theme.colors.primary,
    },


    checkboxMark: {
      width: 10,

      height: 10,

      borderRadius: 3,

      backgroundColor:
        theme.colors
          .primaryText,
    },


    taskTitle: {
      flex: 1,

      color:
        theme.colors.text,

      fontSize: 16,
    },


    taskCompleted: {
      color:
        theme.colors
          .textMuted,

      textDecorationLine:
        'line-through',
    },


    addTaskRow: {
      flexDirection:
        'row',

      marginTop: 8,

      marginBottom: 30,
    },


    taskInput: {
      flex: 1,

      backgroundColor:
        theme.colors
          .inputBackground,

      borderWidth: 1,

      borderColor:
        theme.colors
          .borderStrong,

      borderRadius: 14,

      paddingHorizontal: 15,

      fontSize: 16,

      color:
        theme.colors.text,

      marginRight: 10,
    },


    addTaskButton: {
      width: 50,

      height: 50,

      borderRadius: 14,

      backgroundColor:
        theme.colors.primary,

      justifyContent:
        'center',

      alignItems:
        'center',
    },


    addTaskButtonText: {
      color:
        theme.colors
          .primaryText,

      fontSize: 27,
    },


    deleteButton: {
      borderWidth: 1,

      borderColor:
        theme.colors.danger,

      borderRadius: 14,

      padding: 15,

      alignItems:
        'center',

      backgroundColor:
        theme.colors.surface,
    },


    deleteButtonDisabled: {
      opacity:
        0.6,
    },


    deleteText: {
      color:
        theme.colors.danger,

      fontWeight:
        '600',
    },
  });
}