import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

export default function TodayScreen() {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.greeting}>Good afternoon 👋</Text>

      <Text style={styles.title}>Campus TREAT</Text>

      <View style={styles.streakCard}>
        <Text style={styles.cardLabel}>Current streak</Text>

        <Text style={styles.streak}>🔥 7 days</Text>

        <Text style={styles.cardDescription}>
          Complete one planned task today to keep it going.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Today's Progress</Text>

      <View style={styles.progressCard}>
        <View style={styles.progressHeader}>
          <Text style={styles.progressTitle}>2 of 3 tasks</Text>
          <Text style={styles.progressPercent}>67%</Text>
        </View>

        <View style={styles.progressBackground}>
          <View style={styles.progressFill} />
        </View>

        <View style={styles.task}>
          <Text style={styles.completedTask}>✓ Review CS notes</Text>
        </View>

        <View style={styles.task}>
          <Text style={styles.completedTask}>
            ✓ Work on research paper
          </Text>
        </View>

        <View style={styles.task}>
          <Text style={styles.incompleteTask}>
            ○ Calculus practice
          </Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Today's TREAT</Text>

      <View style={styles.treatCard}>
        <Text style={styles.treatEmoji}>🎁</Text>

        <View style={styles.treatText}>
          <Text style={styles.treatTitle}>Movie night</Text>

          <Text style={styles.cardDescription}>
            Finish today's remaining task to unlock your reward.
          </Text>
        </View>
      </View>

      <TouchableOpacity style={styles.primaryButton}>
        <Text style={styles.primaryButtonText}>
          Start Next Task
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F8FA',
  },

  content: {
    padding: 20,
    paddingTop: 70,
    paddingBottom: 40,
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
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    marginBottom: 28,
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

  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },

  progressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    marginBottom: 28,
  },

  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },

  progressTitle: {
    fontSize: 16,
    fontWeight: '600',
  },

  progressPercent: {
    color: '#006633',
    fontWeight: '700',
  },

  progressBackground: {
    height: 10,
    backgroundColor: '#E5E7EB',
    borderRadius: 10,
    marginBottom: 18,
    overflow: 'hidden',
  },

  progressFill: {
    width: '67%',
    height: '100%',
    backgroundColor: '#006633',
  },

  task: {
    paddingVertical: 8,
  },

  completedTask: {
    color: '#6B7280',
    fontSize: 16,
    textDecorationLine: 'line-through',
  },

  incompleteTask: {
    color: '#111827',
    fontSize: 16,
  },

  treatCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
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
    marginBottom: 4,
  },

  primaryButton: {
    backgroundColor: '#006633',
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