import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export default function MapScreen() {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.title}>GMU Map</Text>

      <Text style={styles.subtitle}>
        See where Patriots are working toward their goals.
      </Text>

      <View style={styles.mapPlaceholder}>
        <Text style={styles.mapEmoji}>📍</Text>

        <Text style={styles.mapTitle}>
          George Mason University
        </Text>

        <Text style={styles.mapSubtitle}>
          Fairfax Campus
        </Text>

        <Text style={styles.mapNotice}>
          Interactive campus map coming next.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>
        Campus activity
      </Text>

      <TouchableOpacity style={styles.locationCard}>
        <View>
          <Text style={styles.locationName}>
            📚 Fenwick Library
          </Text>

          <Text style={styles.locationDetails}>
            47 students working
          </Text>
        </View>

        <Text style={styles.streak}>🔥 8</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.locationCard}>
        <View>
          <Text style={styles.locationName}>
            💻 Engineering Building
          </Text>

          <Text style={styles.locationDetails}>
            31 students working
          </Text>
        </View>

        <Text style={styles.streak}>🔥 6</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.locationCard}>
        <View>
          <Text style={styles.locationName}>
            🎯 Johnson Center
          </Text>

          <Text style={styles.locationDetails}>
            23 students working
          </Text>
        </View>

        <Text style={styles.streak}>🔥 5</Text>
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
  },

  title: {
    fontSize: 30,
    fontWeight: '700',
    color: '#111827',
  },

  subtitle: {
    fontSize: 15,
    color: '#6B7280',
    marginTop: 5,
    marginBottom: 24,
  },

  mapPlaceholder: {
    height: 240,
    borderRadius: 20,
    backgroundColor: '#E7F3EB',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    marginBottom: 28,
  },

  mapEmoji: {
    fontSize: 42,
  },

  mapTitle: {
    marginTop: 10,
    fontSize: 19,
    fontWeight: '700',
    color: '#111827',
  },

  mapSubtitle: {
    marginTop: 3,
    color: '#6B7280',
  },

  mapNotice: {
    marginTop: 18,
    color: '#006633',
    textAlign: 'center',
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
  },

  locationCard: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  locationName: {
    fontSize: 17,
    fontWeight: '600',
    color: '#111827',
  },

  locationDetails: {
    color: '#6B7280',
    marginTop: 5,
  },

  streak: {
    fontSize: 16,
    fontWeight: '700',
  },
});