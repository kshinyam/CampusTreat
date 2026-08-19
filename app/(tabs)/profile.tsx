import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export default function ProfileScreen() {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>K</Text>
      </View>

      <Text style={styles.name}>Your Profile</Text>

      <Text style={styles.school}>
        George Mason University
      </Text>

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statNumber}>🔥 7</Text>
          <Text style={styles.statLabel}>Day streak</Text>
        </View>

        <View style={styles.stat}>
          <Text style={styles.statNumber}>18</Text>
          <Text style={styles.statLabel}>Goals</Text>
        </View>

        <View style={styles.stat}>
          <Text style={styles.statNumber}>🎁 11</Text>
          <Text style={styles.statLabel}>Treats</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.option}>
        <Text style={styles.optionText}>
          📅 Connect Calendar
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.option}>
        <Text style={styles.optionText}>
          🔒 Privacy & Map Visibility
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.option}>
        <Text style={styles.optionText}>
          🎓 George Mason University
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.option}>
        <Text style={styles.optionText}>
          ⚙️ Settings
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
    paddingTop: 80,
    alignItems: 'center',
  },

  avatar: {
    height: 90,
    width: 90,
    borderRadius: 45,
    backgroundColor: '#006633',
    justifyContent: 'center',
    alignItems: 'center',
  },

  avatarText: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '700',
  },

  name: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 14,
  },

  school: {
    color: '#6B7280',
    marginTop: 4,
    marginBottom: 26,
  },

  stats: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 26,
  },

  stat: {
    flex: 1,
    alignItems: 'center',
  },

  statNumber: {
    fontSize: 19,
    fontWeight: '700',
  },

  statLabel: {
    color: '#6B7280',
    marginTop: 4,
    fontSize: 12,
  },

  option: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 17,
    marginBottom: 10,
  },

  optionText: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '500',
  },
});