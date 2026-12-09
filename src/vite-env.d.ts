/// <reference types="vite/client" />

// Tells TypeScript which values from the .env file exist.
// Only names starting with VITE_ end up in the game's code.
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}
