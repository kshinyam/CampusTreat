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


/*
==========================================================
WEB AUTH STORAGE
==========================================================

Expo's static renderer runs some of the web application
inside Node.js.

Node does not have:

  window
  localStorage

So this adapter checks whether the browser exists before
trying to use localStorage.

When Expo statically renders a page, getItem simply returns
null.

When the actual browser application starts, Supabase uses
normal browser localStorage and sessions persist normally.
*/

const webStorage = {
  async getItem(
    key: string
  ): Promise<
    string | null
  > {
    if (
      typeof window ===
      'undefined'
    ) {
      return null;
    }


    return window
      .localStorage
      .getItem(
        key
      );
  },


  async setItem(
    key: string,

    value: string
  ): Promise<void> {
    if (
      typeof window ===
      'undefined'
    ) {
      return;
    }


    window
      .localStorage
      .setItem(
        key,
        value
      );
  },


  async removeItem(
    key: string
  ): Promise<void> {
    if (
      typeof window ===
      'undefined'
    ) {
      return;
    }


    window
      .localStorage
      .removeItem(
        key
      );
  },
};


const isBrowser =
  typeof window !==
  'undefined';


export const supabase =
  createClient<Database>(
    supabaseUrl,

    supabaseAnonKey,

    {
      auth: {
        storage:
          webStorage,

        /*
          Don't start browser-only token-refresh
          behavior while Expo is statically
          rendering under Node.
        */

        autoRefreshToken:
          isBrowser,

        persistSession:
          true,

        detectSessionInUrl:
          isBrowser,
      },
    }
  );