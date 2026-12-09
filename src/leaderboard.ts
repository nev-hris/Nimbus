import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { LEADERBOARD } from './config';

// Talks to the online leaderboard (a "scores" table in Supabase).
// Supabase gives every table a web address we can read from and write to;
// supabase-js turns calls like .from('scores').select() into those requests.
//
// Every function here can fail (offline, Supabase down...). They throw an
// error, and the screens catch it and show a friendly message instead.
// The game itself never waits for any of this.

// One row of the scores table (only the columns we ask for)
export interface ScoreRow {
  id: number;
  name: string;
  score: number;
}

// The project address and publishable key come from the .env file
// (or from GitHub secrets when GitHub Actions builds the site).
// Vite swaps these in when it builds the game.
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// No keys (e.g. someone downloaded the code without a .env file)?
// Then the leaderboard is simply switched off and the game still works.
function makeClient(): SupabaseClient | null {
  if (!url || !key) return null;
  try {
    return createClient(url, key, {
      // players don't log in, so skip remembering login sessions
      auth: { persistSession: false, autoRefreshToken: false },
    });
  } catch {
    return null; // e.g. a mistyped URL in .env
  }
}
const supabase = makeClient();

export const leaderboardReady = supabase !== null;

// Stops a request that takes too long, so the screen never hangs
const timeout = () => AbortSignal.timeout(LEADERBOARD.timeoutMs);

// The best scores, highest first. On a tie, whoever got there first ranks higher.
export async function fetchTopScores(): Promise<ScoreRow[]> {
  if (!supabase) throw new Error('Leaderboard is not set up');
  const { data, error } = await supabase
    .from('scores')
    .select('id, name, score')
    .order('score', { ascending: false })
    .order('created_at', { ascending: true })
    .limit(LEADERBOARD.topCount)
    .abortSignal(timeout());
  if (error) throw error;
  return data;
}

// Adds a score and returns the new row's id (to highlight it in the list).
// The database double-checks the name and score (see supabase/leaderboard.sql).
export async function submitScore(name: string, score: number): Promise<number> {
  if (!supabase) throw new Error('Leaderboard is not set up');
  const { data, error } = await supabase
    .from('scores')
    .insert({ name, score })
    .select('id')
    .abortSignal(timeout())
    .single();           // we sent one row, so we get one row back
  if (error) throw error;
  return data.id;
}

// Tidies a typed name: no spaces at the ends, single spaces inside,
// no invisible control characters, at most nameMaxLength characters.
export function cleanName(raw: string): string {
  const chars = Array.from(raw.replace(/[\p{Cc}]/gu, '').replace(/\s+/g, ' ').trim());
  return chars.slice(0, LEADERBOARD.nameMaxLength).join('').trim();
}
