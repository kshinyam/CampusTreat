import {
  Tabs,
} from 'expo-router';

import {
  Ionicons,
} from '@expo/vector-icons';

import {
  useAppTheme,
} from '../../context/ThemeContext';


export default function TabLayout() {
  const {
    theme,
  } =
    useAppTheme();


  return (
    <Tabs
      screenOptions={{
        headerShown:
          false,

        tabBarActiveTintColor:
          theme.colors.primary,

        tabBarInactiveTintColor:
          theme.colors.textMuted,

        tabBarStyle: {
          backgroundColor:
            theme.colors.tabBar,

          borderTopColor:
            theme.colors.border,

          borderTopWidth:
            1,

          height:
            64,

          paddingTop:
            6,

          paddingBottom:
            7,
        },

        tabBarLabelStyle: {
          fontSize:
            11,

          fontWeight:
            '600',
        },

        sceneStyle: {
          backgroundColor:
            theme.colors.background,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title:
            'Today',

          tabBarIcon:
            ({
              color,
              size,
              focused,
            }) => (
              <Ionicons
                name={
                  focused
                    ? 'today'
                    : 'today-outline'
                }
                size={
                  size
                }
                color={
                  color
                }
              />
            ),
        }}
      />


      <Tabs.Screen
        name="goals"
        options={{
          title:
            'Goals',

          tabBarIcon:
            ({
              color,
              size,
              focused,
            }) => (
              <Ionicons
                name={
                  focused
                    ? 'checkmark-circle'
                    : 'checkmark-circle-outline'
                }
                size={
                  size
                }
                color={
                  color
                }
              />
            ),
        }}
      />


      <Tabs.Screen
        name="map"
        options={{
          title:
            'GMU Map',

          tabBarIcon:
            ({
              color,
              size,
              focused,
            }) => (
              <Ionicons
                name={
                  focused
                    ? 'map'
                    : 'map-outline'
                }
                size={
                  size
                }
                color={
                  color
                }
              />
            ),
        }}
      />


      <Tabs.Screen
        name="friends"
        options={{
          title:
            'Friends',

          tabBarIcon:
            ({
              color,
              size,
              focused,
            }) => (
              <Ionicons
                name={
                  focused
                    ? 'people'
                    : 'people-outline'
                }
                size={
                  size
                }
                color={
                  color
                }
              />
            ),
        }}
      />


      <Tabs.Screen
        name="profile"
        options={{
          title:
            'Profile',

          tabBarIcon:
            ({
              color,
              size,
              focused,
            }) => (
              <Ionicons
                name={
                  focused
                    ? 'person'
                    : 'person-outline'
                }
                size={
                  size
                }
                color={
                  color
                }
              />
            ),
        }}
      />
    </Tabs>
  );
}