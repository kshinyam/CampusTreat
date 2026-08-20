import {
  Platform,
} from 'react-native';

import * as Notifications
  from 'expo-notifications';

import {
  supabase,
} from './supabase';


const GOAL_REMINDER_TYPE =
  'goal-deadline';


const GOAL_REMINDER_CHANNEL =
  'goal-reminders';


const MAX_REMINDER_GOALS =
  25;


type ReminderSyncResult = {
  scheduled: number;

  enabled: boolean;

  permissionGranted: boolean;
};


function getLocalDateString(
  date = new Date()
) {
  const year =
    date.getFullYear();


  const month =
    String(
      date.getMonth() + 1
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


function createLocalDeadlineDate(
  deadline: string,

  hour: number,

  minute: number,

  dayOffset = 0
) {
  const [
    year,
    month,
    day,
  ] =
    deadline
      .split('-')
      .map(Number);


  return new Date(
    year,
    month - 1,
    day + dayOffset,
    hour,
    minute,
    0,
    0
  );
}


export async function
configureGoalReminderChannelAsync() {
  if (
    Platform.OS !==
    'android'
  ) {
    return;
  }


  await Notifications
    .setNotificationChannelAsync(
      GOAL_REMINDER_CHANNEL,
      {
        name:
          'Goal deadline reminders',

        importance:
          Notifications
            .AndroidImportance
            .HIGH,

        vibrationPattern: [
          0,
          250,
          250,
          250,
        ],
      }
    );
}


export async function
requestGoalReminderPermissionAsync() {
  /*
    Android requires the notification
    channel to exist before the permission
    prompt on recent Android versions.
  */

  await configureGoalReminderChannelAsync();


  const existing =
    await Notifications
      .getPermissionsAsync();


  if (
    existing.granted
  ) {
    return true;
  }


  const requested =
    await Notifications
      .requestPermissionsAsync();


  return requested.granted;
}


export async function
cancelGoalDeadlineRemindersAsync() {
  const scheduled =
    await Notifications
      .getAllScheduledNotificationsAsync();


  const campusTreatReminders =
    scheduled.filter(
      (request) =>
        request
          .content
          .data
          ?.campusTreatType ===
        GOAL_REMINDER_TYPE
    );


  await Promise.all(
    campusTreatReminders.map(
      (request) =>
        Notifications
          .cancelScheduledNotificationAsync(
            request.identifier
          )
    )
  );


  return campusTreatReminders.length;
}


async function scheduleGoalNotification(
  goalId: string,

  title: string,

  body: string,

  date: Date,

  reminderStage:
    | 'day-before'
    | 'due-day'
) {
  if (
    date.getTime() <=
    Date.now()
  ) {
    return false;
  }


  await Notifications
    .scheduleNotificationAsync({
      content: {
        title,

        body,

        sound:
          'default',

        data: {
          campusTreatType:
            GOAL_REMINDER_TYPE,

          reminderStage,

          goalId,

          url:
            '/(tabs)/goals',
        },
      },

      trigger: {
        type:
          Notifications
            .SchedulableTriggerInputTypes
            .DATE,

        date,

        ...(
          Platform.OS ===
          'android'
            ? {
                channelId:
                  GOAL_REMINDER_CHANNEL,
              }
            : {}
        ),
      },
    });


  return true;
}


export async function
syncGoalDeadlineRemindersAsync():
Promise<ReminderSyncResult> {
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
    userError ||
    !user
  ) {
    return {
      scheduled: 0,

      enabled: false,

      permissionGranted:
        false,
    };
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
        deadline_reminders_enabled,
        deadline_reminder_hour,
        deadline_reminder_minute
        `
      )
      .eq(
        'id',
        user.id
      )
      .maybeSingle();


  if (
    profileError
  ) {
    throw profileError;
  }


  /*
    Always clear Campus TREAT's old
    deadline schedules first.

    This prevents:
    - duplicate reminders
    - deleted goals firing
    - completed goals firing
    - old reminder times firing
  */

  await cancelGoalDeadlineRemindersAsync();


  if (
    !profile
      ?.deadline_reminders_enabled
  ) {
    return {
      scheduled: 0,

      enabled: false,

      permissionGranted:
        false,
    };
  }


  await configureGoalReminderChannelAsync();


  const permission =
    await Notifications
      .getPermissionsAsync();


  if (
    !permission.granted
  ) {
    return {
      scheduled: 0,

      enabled: true,

      permissionGranted:
        false,
    };
  }


  const today =
    getLocalDateString();


  const {
    data:
      goals,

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
        completed_at
        `
      )
      .eq(
        'user_id',
        user.id
      )
      .is(
        'completed_at',
        null
      )
      .gte(
        'deadline',
        today
      )
      .order(
        'deadline',
        {
          ascending:
            true,
        }
      )
      .limit(
        MAX_REMINDER_GOALS
      );


  if (
    goalError
  ) {
    throw goalError;
  }


  const hour =
    profile
      .deadline_reminder_hour;


  const minute =
    profile
      .deadline_reminder_minute;


  let scheduledCount =
    0;


  for (
    const goal of
      goals ?? []
  ) {
    /*
      Day-before notification.
    */

    const dayBefore =
      createLocalDeadlineDate(
        goal.deadline,

        hour,

        minute,

        -1
      );


    const dayBeforeScheduled =
      await scheduleGoalNotification(
        goal.id,

        'Goal due tomorrow 📚',

        `"${goal.title}" is due tomorrow. Your TREAT is waiting: ${goal.treat} 🎁`,

        dayBefore,

        'day-before'
      );


    if (
      dayBeforeScheduled
    ) {
      scheduledCount +=
        1;
    }


    /*
      Due-day notification.
    */

    const dueDay =
      createLocalDeadlineDate(
        goal.deadline,

        hour,

        minute
      );


    const dueDayScheduled =
      await scheduleGoalNotification(
        goal.id,

        'Goal due today 🎯',

        `"${goal.title}" is due today. Finish your tasks and earn ${goal.treat} 🎁`,

        dueDay,

        'due-day'
      );


    if (
      dueDayScheduled
    ) {
      scheduledCount +=
        1;
    }
  }


  return {
    scheduled:
      scheduledCount,

    enabled:
      true,

    permissionGranted:
      true,
  };
}


export async function
scheduleTestGoalReminderAsync() {
  const permissionGranted =
    await requestGoalReminderPermissionAsync();


  if (
    !permissionGranted
  ) {
    return false;
  }


  await Notifications
    .scheduleNotificationAsync({
      content: {
        title:
          'Campus TREAT reminder 🎯',

        body:
          'Your goal reminders are working!',

        sound:
          'default',

        data: {
          campusTreatType:
            'goal-reminder-test',

          url:
            '/(tabs)/goals',
        },
      },

      trigger: {
        type:
          Notifications
            .SchedulableTriggerInputTypes
            .TIME_INTERVAL,

        seconds:
          5,

        ...(
          Platform.OS ===
          'android'
            ? {
                channelId:
                  GOAL_REMINDER_CHANNEL,
              }
            : {}
        ),
      },
    });


  return true;
}