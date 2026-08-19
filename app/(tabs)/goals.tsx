import { useState } from 'react';

import DateTimePicker from '@react-native-community/datetimepicker';

import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

type Task = {
  id: string;
  title: string;
  completed: boolean;
};

type Goal = {
  id: string;
  title: string;
  deadline: string;
  treat: string;
  tasks: Task[];
};

export default function GoalsScreen() {
  const [goals, setGoals] = useState<Goal[]>([
    {
      id: '1',
      title: 'Finish research paper',
      deadline: 'August 21, 2026',
      treat: 'Boba after submitting',
      tasks: [
        {
          id: '1-1',
          title: 'Find 3 sources',
          completed: true,
        },
        {
          id: '1-2',
          title: 'Create outline',
          completed: true,
        },
        {
          id: '1-3',
          title: 'Write first draft',
          completed: false,
        },
        {
          id: '1-4',
          title: 'Revise and submit',
          completed: false,
        },
      ],
    },
    {
      id: '2',
      title: 'Prepare for CS exam',
      deadline: 'August 25, 2026',
      treat: 'Play games for 2 hours',
      tasks: [
        {
          id: '2-1',
          title: 'Review chapter 1',
          completed: true,
        },
        {
          id: '2-2',
          title: 'Review chapter 2',
          completed: true,
        },
        {
          id: '2-3',
          title: 'Practice problems',
          completed: false,
        },
      ],
    },
  ]);

  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showGoalDetails, setShowGoalDetails] = useState(false);

  const [selectedGoalId, setSelectedGoalId] =
    useState<string | null>(null);

  const [newGoalTitle, setNewGoalTitle] = useState('');

  const [newDeadline, setNewDeadline] =
    useState<Date | null>(null);

  const [showDatePicker, setShowDatePicker] =
    useState(false);

  const [newTreat, setNewTreat] = useState('');
  const [newTask, setNewTask] = useState('');

  const selectedGoal = goals.find(
    (goal) => goal.id === selectedGoalId
  );

  function formatDate(date: Date) {
    return date.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function getGoalProgress(goal: Goal) {
    if (goal.tasks.length === 0) {
      return 0;
    }

    const completedTasks = goal.tasks.filter(
      (task) => task.completed
    ).length;

    return Math.round(
      (completedTasks / goal.tasks.length) * 100
    );
  }

  function createGoal() {
    if (!newGoalTitle.trim()) {
      Alert.alert(
        'Goal required',
        'Please enter a name for your goal.'
      );

      return;
    }

    if (!newDeadline) {
      Alert.alert(
        'Deadline required',
        'Please select a deadline for your goal.'
      );

      return;
    }

    if (!newTreat.trim()) {
      Alert.alert(
        'TREAT required',
        'Choose something you want to reward yourself with.'
      );

      return;
    }

    const goal: Goal = {
      id: Date.now().toString(),
      title: newGoalTitle.trim(),
      deadline: formatDate(newDeadline),
      treat: newTreat.trim(),
      tasks: [],
    };

    setGoals((currentGoals) => [
      goal,
      ...currentGoals,
    ]);

    setNewGoalTitle('');
    setNewDeadline(null);
    setNewTreat('');
    setShowDatePicker(false);

    setShowGoalModal(false);
  }

  function openGoal(goalId: string) {
    setSelectedGoalId(goalId);
    setShowGoalDetails(true);
  }

  function addTask() {
    if (!selectedGoalId) {
      return;
    }

    if (!newTask.trim()) {
      return;
    }

    setGoals((currentGoals) =>
      currentGoals.map((goal) => {
        if (goal.id !== selectedGoalId) {
          return goal;
        }

        return {
          ...goal,

          tasks: [
            ...goal.tasks,
            {
              id: Date.now().toString(),
              title: newTask.trim(),
              completed: false,
            },
          ],
        };
      })
    );

    setNewTask('');
  }

  function toggleTask(taskId: string) {
    if (!selectedGoalId) {
      return;
    }

    setGoals((currentGoals) =>
      currentGoals.map((goal) => {
        if (goal.id !== selectedGoalId) {
          return goal;
        }

        return {
          ...goal,

          tasks: goal.tasks.map((task) => {
            if (task.id !== taskId) {
              return task;
            }

            return {
              ...task,
              completed: !task.completed,
            };
          }),
        };
      })
    );
  }

  function deleteGoal(goalId: string) {
    Alert.alert(
      'Delete goal?',
      'This will also delete all tasks for this goal.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',

          onPress: () => {
            setGoals((currentGoals) =>
              currentGoals.filter(
                (goal) => goal.id !== goalId
              )
            );

            setShowGoalDetails(false);
            setSelectedGoalId(null);
          },
        },
      ]
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Goals</Text>

            <Text style={styles.subtitle}>
              Work toward something worth celebrating.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setShowGoalModal(true)}
          >
            <Text style={styles.addButtonText}>+</Text>
          </TouchableOpacity>
        </View>

        {goals.length === 0 && (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>🎯</Text>

            <Text style={styles.emptyTitle}>
              No goals yet
            </Text>

            <Text style={styles.emptyText}>
              Create your first goal and choose a TREAT
              to work toward.
            </Text>
          </View>
        )}

        {goals.map((goal) => {
          const progress = getGoalProgress(goal);
          const complete = progress === 100;

          return (
            <TouchableOpacity
              key={goal.id}
              style={styles.goalCard}
              onPress={() => openGoal(goal.id)}
              activeOpacity={0.8}
            >
              <View style={styles.goalHeader}>
                <Text style={styles.goalTitle}>
                  {goal.title}
                </Text>

                <Text style={styles.percent}>
                  {progress}%
                </Text>
              </View>

              <View style={styles.progressBackground}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${progress}%`,
                    },
                  ]}
                />
              </View>

              <Text style={styles.detail}>
                Due: {goal.deadline}
              </Text>

              <Text style={styles.taskCount}>
                {
                  goal.tasks.filter(
                    (task) => task.completed
                  ).length
                }{' '}
                of {goal.tasks.length} tasks complete
              </Text>

              <View
                style={[
                  styles.treatBox,
                  complete && styles.treatBoxUnlocked,
                ]}
              >
                <Text style={styles.treatText}>
                  {complete ? '🎉' : '🎁'}{' '}
                  {complete
                    ? 'TREAT UNLOCKED'
                    : 'TREAT'}
                </Text>

                <Text style={styles.treatName}>
                  {goal.treat}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Modal
        visible={showGoalModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() =>
          setShowGoalModal(false)
        }
      >
        <ScrollView
          style={styles.modalContainer}
          contentContainerStyle={styles.modalContent}
        >
          <Text style={styles.modalTitle}>
            Create Goal
          </Text>

          <Text style={styles.inputLabel}>
            What are you working toward?
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Finish my CS project"
            placeholderTextColor="#9CA3AF"
            value={newGoalTitle}
            onChangeText={setNewGoalTitle}
          />

          <Text style={styles.inputLabel}>
            Deadline
          </Text>

          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Text
              style={
                newDeadline
                  ? styles.dateText
                  : styles.datePlaceholder
              }
            >
              {newDeadline
                ? `📅 ${formatDate(newDeadline)}`
                : '📅 Select a deadline'}
            </Text>
          </TouchableOpacity>

          {showDatePicker && (
            <View style={styles.datePickerContainer}>
              <DateTimePicker
                value={newDeadline || new Date()}
                mode="date"
                minimumDate={new Date()}
                display={
                  Platform.OS === 'ios'
                    ? 'spinner'
                    : 'default'
                }
                themeVariant="light"
                textColor="#111827"
                onChange={(event, selectedDate) => {
                  if (Platform.OS === 'android') {
                    setShowDatePicker(false);
                  }

                  if (selectedDate) {
                    setNewDeadline(selectedDate);
                  }
                }}
              />
            </View>
          )}

          {Platform.OS === 'ios' &&
            showDatePicker && (
              <TouchableOpacity
                style={styles.dateDoneButton}
                onPress={() =>
                  setShowDatePicker(false)
                }
              >
                <Text style={styles.dateDoneText}>
                  Done
                </Text>
              </TouchableOpacity>
            )}

          <Text style={styles.inputLabel}>
            What will your TREAT be?
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Get Korean BBQ"
            placeholderTextColor="#9CA3AF"
            value={newTreat}
            onChangeText={setNewTreat}
          />

          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => {
                setShowGoalModal(false);
                setShowDatePicker(false);
              }}
            >
              <Text style={styles.cancelButtonText}>
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.saveButton}
              onPress={createGoal}
            >
              <Text style={styles.saveButtonText}>
                Create Goal
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </Modal>

      <Modal
        visible={showGoalDetails}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() =>
          setShowGoalDetails(false)
        }
      >
        {selectedGoal && (
          <ScrollView
            style={styles.modalContainer}
            contentContainerStyle={styles.modalContent}
          >
            <TouchableOpacity
              onPress={() =>
                setShowGoalDetails(false)
              }
            >
              <Text style={styles.closeText}>
                ← Back
              </Text>
            </TouchableOpacity>

            <Text style={styles.modalTitle}>
              {selectedGoal.title}
            </Text>

            <Text style={styles.goalDeadline}>
              Due {selectedGoal.deadline}
            </Text>

            <View style={styles.detailProgressCard}>
              <Text style={styles.progressBig}>
                {getGoalProgress(selectedGoal)}%
              </Text>

              <Text style={styles.progressLabel}>
                Goal progress
              </Text>

              <View style={styles.progressBackground}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${getGoalProgress(
                        selectedGoal
                      )}%`,
                    },
                  ]}
                />
              </View>
            </View>

            <View style={styles.detailTreatCard}>
              <Text style={styles.detailTreatTitle}>
                {getGoalProgress(selectedGoal) ===
                100
                  ? '🎉 TREAT UNLOCKED'
                  : '🎁 YOUR TREAT'}
              </Text>

              <Text style={styles.detailTreatName}>
                {selectedGoal.treat}
              </Text>
            </View>

            <Text style={styles.sectionTitle}>
              Tasks
            </Text>

            {selectedGoal.tasks.length === 0 && (
              <Text style={styles.noTasks}>
                No tasks yet. Add your first step below.
              </Text>
            )}

            <FlatList
              data={selectedGoal.tasks}
              scrollEnabled={false}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <Pressable
                  style={styles.taskRow}
                  onPress={() => toggleTask(item.id)}
                >
                  <View
                    style={[
                      styles.checkbox,
                      item.completed &&
                        styles.checkboxCompleted,
                    ]}
                  >
                    {item.completed && (
                      <Text
                        style={styles.checkboxCheck}
                      >
                        ✓
                      </Text>
                    )}
                  </View>

                  <Text
                    style={[
                      styles.taskTitle,
                      item.completed &&
                        styles.taskCompleted,
                    ]}
                  >
                    {item.title}
                  </Text>
                </Pressable>
              )}
            />

            <View style={styles.addTaskRow}>
              <TextInput
                style={styles.taskInput}
                placeholder="Add another task"
                placeholderTextColor="#9CA3AF"
                value={newTask}
                onChangeText={setNewTask}
                onSubmitEditing={addTask}
                returnKeyType="done"
              />

              <TouchableOpacity
                style={styles.addTaskButton}
                onPress={addTask}
              >
                <Text style={styles.addTaskButtonText}>
                  +
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() =>
                deleteGoal(selectedGoal.id)
              }
            >
              <Text style={styles.deleteText}>
                Delete Goal
              </Text>
            </TouchableOpacity>
          </ScrollView>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F7F8FA',
  },

  container: {
    flex: 1,
    backgroundColor: '#F7F8FA',
  },

  content: {
    padding: 20,
    paddingTop: 70,
    paddingBottom: 40,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },

  headerText: {
    flex: 1,
    paddingRight: 12,
  },

  title: {
    fontSize: 30,
    fontWeight: '700',
    color: '#111827',
  },

  subtitle: {
    marginTop: 4,
    color: '#6B7280',
    fontSize: 15,
  },

  addButton: {
    width: 48,
    height: 48,
    backgroundColor: '#006633',
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },

  addButtonText: {
    color: '#FFFFFF',
    fontSize: 30,
    lineHeight: 32,
  },

  goalCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 18,
    marginBottom: 16,
  },

  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  goalTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    paddingRight: 10,
  },

  percent: {
    color: '#006633',
    fontWeight: '700',
  },

  progressBackground: {
    backgroundColor: '#E5E7EB',
    height: 10,
    borderRadius: 10,
    marginVertical: 16,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: '#006633',
  },

  detail: {
    color: '#6B7280',
    marginBottom: 5,
  },

  taskCount: {
    color: '#6B7280',
    marginBottom: 14,
  },

  treatBox: {
    backgroundColor: '#F3F4F6',
    padding: 14,
    borderRadius: 12,
  },

  treatBoxUnlocked: {
    backgroundColor: '#E7F3EB',
  },

  treatText: {
    fontSize: 12,
    color: '#006633',
    fontWeight: '700',
    marginBottom: 3,
  },

  treatName: {
    fontSize: 15,
    color: '#111827',
    fontWeight: '600',
  },

  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 30,
    alignItems: 'center',
  },

  emptyEmoji: {
    fontSize: 42,
  },

  emptyTitle: {
    fontSize: 19,
    fontWeight: '700',
    marginTop: 12,
  },

  emptyText: {
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },

  modalContainer: {
    flex: 1,
    backgroundColor: '#F7F8FA',
  },

  modalContent: {
    padding: 24,
    paddingTop: 60,
    paddingBottom: 60,
  },

  modalTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 24,
  },

  inputLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 7,
  },

  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#111827',
    marginBottom: 20,
  },

  dateButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 20,
  },

  dateText: {
    fontSize: 16,
    color: '#111827',
  },

  datePlaceholder: {
    fontSize: 16,
    color: '#6B7280',
  },

  datePickerContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 8,
    marginBottom: 12,
  },

  dateDoneButton: {
    backgroundColor: '#006633',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    marginBottom: 20,
  },

  dateDoneText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
  },

  cancelButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    padding: 15,
    borderRadius: 14,
    alignItems: 'center',
  },

  cancelButtonText: {
    color: '#374151',
    fontWeight: '600',
  },

  saveButton: {
    flex: 1,
    backgroundColor: '#006633',
    padding: 15,
    borderRadius: 14,
    alignItems: 'center',
  },

  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  closeText: {
    color: '#006633',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 20,
  },

  goalDeadline: {
    color: '#6B7280',
    fontSize: 16,
    marginTop: -16,
    marginBottom: 20,
  },

  detailProgressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    marginBottom: 16,
  },

  progressBig: {
    fontSize: 30,
    fontWeight: '700',
    color: '#006633',
  },

  progressLabel: {
    color: '#6B7280',
    marginTop: 3,
  },

  detailTreatCard: {
    backgroundColor: '#E7F3EB',
    borderRadius: 18,
    padding: 20,
    marginBottom: 28,
  },

  detailTreatTitle: {
    color: '#006633',
    fontWeight: '700',
    fontSize: 13,
  },

  detailTreatName: {
    fontSize: 19,
    fontWeight: '700',
    color: '#111827',
    marginTop: 6,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
    color: '#111827',
  },

  noTasks: {
    color: '#6B7280',
    marginBottom: 16,
  },

  taskRow: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 15,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },

  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#9CA3AF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  checkboxCompleted: {
    backgroundColor: '#006633',
    borderColor: '#006633',
  },

  checkboxCheck: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  taskTitle: {
    flex: 1,
    color: '#111827',
    fontSize: 16,
  },

  taskCompleted: {
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
  },

  addTaskRow: {
    flexDirection: 'row',
    marginTop: 8,
    marginBottom: 30,
  },

  taskInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    paddingHorizontal: 15,
    fontSize: 16,
    color: '#111827',
    marginRight: 10,
  },

  addTaskButton: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: '#006633',
    justifyContent: 'center',
    alignItems: 'center',
  },

  addTaskButtonText: {
    color: '#FFFFFF',
    fontSize: 27,
  },

  deleteButton: {
    borderWidth: 1,
    borderColor: '#DC2626',
    borderRadius: 14,
    padding: 15,
    alignItems: 'center',
  },

  deleteText: {
    color: '#DC2626',
    fontWeight: '600',
  },
});