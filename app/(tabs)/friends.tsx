import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export default function FriendsScreen() {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.title}>Friends</Text>

      <Text style={styles.subtitle}>
        Encourage friends and stay accountable together.
      </Text>

      <View style={styles.friendCard}>
        <View>
          <Text style={styles.friendName}>Alex</Text>

          <Text style={styles.details}>
            🔥 8 day streak
          </Text>

          <Text style={styles.details}>
            3 of 4 tasks today
          </Text>
        </View>

        <TouchableOpacity style={styles.encourageButton}>
          <Text style={styles.encourageText}>
            Encourage
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.friendCard}>
        <View>
          <Text style={styles.friendName}>Sarah</Text>

          <Text style={styles.details}>
            🔥 17 day streak
          </Text>

          <Text style={styles.details}>
            🎁 Treat earned!
          </Text>
        </View>

        <TouchableOpacity style={styles.encourageButton}>
          <Text style={styles.encourageText}>
            Encourage
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>
          Encouragement rules
        </Text>

        <Text style={styles.infoText}>
          Friends can send messages.
        </Text>

        <Text style={styles.infoText}>
          Strangers can only send preset emojis:
        </Text>

        <Text style={styles.emojis}>
          👏 🔥 💪 🎯 🎉
        </Text>
      </View>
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
  },

  title: {
    fontSize: 30,
    fontWeight: '700',
    color: '#111827',
  },

  subtitle: {
    color: '#6B7280',
    marginTop: 5,
    marginBottom: 24,
  },

  friendCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  friendName: {
    fontSize: 18,
    fontWeight: '700',
  },

  details: {
    color: '#6B7280',
    marginTop: 4,
  },

  encourageButton: {
    borderWidth: 1,
    borderColor: '#006633',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },

  encourageText: {
    color: '#006633',
    fontWeight: '600',
  },

  infoCard: {
    backgroundColor: '#E7F3EB',
    borderRadius: 18,
    padding: 18,
    marginTop: 10,
  },

  infoTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 8,
  },

  infoText: {
    color: '#4B5563',
    marginBottom: 5,
  },

  emojis: {
    fontSize: 25,
    marginTop: 7,
  },
});