import 'react-native-url-polyfill/auto';

import AsyncStorage
  from '@react-native-async-storage/async-storage';

import {
  createClient,
} from '@supabase/supabase-js';

import type {
  Database,
} from './database.types';


const supabaseUrl =
  process.env
    .EXPO_PUBLIC_SUPABASE_URL;


const supabaseAnonKey =
  process.env
    .EXPO_PUBLIC_SUPABASE_ANON_KEY;


if (!supabaseUrl) {
  throw new Error(
    'EXPO_PUBLIC_SUPABASE_URL is missing from .env'
  );
}


if (
  !supabaseUrl.startsWith(
    'http://'
  ) &&
  !supabaseUrl.startsWith(
    'https://'
  )
) {
  throw new Error(
    'EXPO_PUBLIC_SUPABASE_URL must start with https://'
  );
}


if (!supabaseAnonKey) {
  throw new Error(
    'EXPO_PUBLIC_SUPABASE_ANON_KEY is missing from .env'
  );
}


export const supabase =
  createClient<Database>(
    supabaseUrl,
    supabaseAnonKey,
    {
      auth: {
        storage:
          AsyncStorage,

        autoRefreshToken:
          true,

        persistSession:
          true,

        detectSessionInUrl:
          false,
      },
    }
  );