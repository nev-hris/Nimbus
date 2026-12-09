import { leaderboardReady, fetchTopScores, submitScore, cleanName, type ScoreRow } from './leaderboard';
import { loadName, saveName } from './utils';

// The leaderboard screen and the "send your score" form on the game-over screen.
// If anything goes wrong online, these only change their text: the game carries on.

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const stage = byId('stage');
const boardScreen = byId('board-screen');
const boardList = byId<HTMLOListElement>('board-list');
const boardStatus = byId('board-status');
const form = byId<HTMLFormElement>('submit-form');
const nameInput = byId<HTMLInputElement>('name-input');
const sendButton = byId<HTMLButtonElement>('submit-button');
const submitStatus = byId('submit-status');

// Every message the player can see, in one place so they're easy to change
const TEXT = {
  notSetUp: 'the leaderboard isn’t connected here',
  loading: 'gathering the clouds…',
  offline: 'the leaderboard is out of reach right now. the game still works, try again later',
  empty: 'no climbs yet. be the first!',
  noName: 'type a name first',
  sending: 'sending…',
  sent: 'sent ✦ find yourself on the leaderboard',
  sendFailed: 'couldn’t send it. check your connection and try again',
};

let run = 0;                    // counts runs, so a late answer can't update the wrong run
let runScore = 0;               // height of the run that just ended
let sentThisRun = false;        // a run can only be sent once
let myId: number | null = null; // the last score you sent, highlighted in the list

// ---------- Leaderboard screen ----------

export function isBoardOpen(): boolean {
  return !boardScreen.classList.contains('hidden');
}

export function openBoard(): void {
  boardScreen.classList.remove('hidden');
  stage.classList.add('board-open'); // fades out the screen behind (see style.css)
  loadBoard();
}

export function closeBoard(): void {
  boardScreen.classList.add('hidden');
  stage.classList.remove('board-open');
  (document.activeElement as HTMLElement | null)?.blur(); // so Enter starts the game again
}

let loads = 0; // if the board is reopened quickly, only the newest answer is shown

async function loadBoard(): Promise<void> {
  const thisLoad = ++loads;
  boardList.replaceChildren();
  if (!leaderboardReady) { boardStatus.textContent = TEXT.notSetUp; return; }
  // the device knows it has no internet: say so right away instead of waiting
  if (!navigator.onLine) { boardStatus.textContent = TEXT.offline; return; }

  boardStatus.textContent = TEXT.loading;
  try {
    const rows = await fetchTopScores();
    if (thisLoad !== loads) return;
    boardList.replaceChildren(...rows.map(makeRow));
    boardStatus.textContent = rows.length ? '' : TEXT.empty;
  } catch (err) {
    if (thisLoad !== loads) return;
    console.warn('Leaderboard could not load:', err);
    boardStatus.textContent = TEXT.offline;
  }
}

// One line of the list: rank · name · height
function makeRow(row: ScoreRow, index: number): HTMLLIElement {
  const li = document.createElement('li');
  if (row.id === myId) li.classList.add('me');
  // textContent (never innerHTML): a name is always shown as plain text,
  // even if someone sends HTML or a <script> as their "name"
  li.append(
    span('rank', String(index + 1)),
    span('name', row.name),
    span('height', `${row.score} m`),
  );
  return li;
}

function span(className: string, text: string): HTMLSpanElement {
  const s = document.createElement('span');
  s.className = className;
  s.textContent = text;
  return s;
}

// ---------- Sending a score ----------

// Called by main.ts when a run ends
export function prepareSubmit(metres: number): void {
  run++;
  runScore = metres;
  sentThisRun = false;
  nameInput.value = loadName();
  nameInput.disabled = false;
  sendButton.disabled = false;
  submitStatus.textContent = '';
  // nothing to send for a 0 m run, or if there's no leaderboard
  form.classList.toggle('gone', metres < 1 || !leaderboardReady);
}

async function onSubmit(e: SubmitEvent): Promise<void> {
  e.preventDefault(); // stop the browser from reloading the page
  if (sentThisRun) return;

  const name = cleanName(nameInput.value);
  nameInput.value = name;
  if (!name) { submitStatus.textContent = TEXT.noName; nameInput.focus(); return; }
  saveName(name);
  nameInput.blur(); // closes the phone keyboard

  const thisRun = run;
  sentThisRun = true;
  nameInput.disabled = true;
  sendButton.disabled = true;
  submitStatus.textContent = TEXT.sending;
  try {
    const id = await submitScore(name, runScore);
    myId = id;
    if (thisRun === run) submitStatus.textContent = TEXT.sent;
  } catch (err) {
    console.warn('Score could not be sent:', err);
    if (thisRun !== run) return; // player already started a new run
    sentThisRun = false;          // let them try again
    nameInput.disabled = false;
    sendButton.disabled = false;
    submitStatus.textContent = TEXT.sendFailed;
  }
}

// ---------- Wiring ----------

form.addEventListener('submit', onSubmit);
byId('board-close').addEventListener('click', closeBoard);
document.querySelectorAll('[data-open-board]').forEach((b) => b.addEventListener('click', openBoard));

// Taps on these elements are for them only: they mustn't start or steer the game
document.querySelectorAll('.ui').forEach((el) => el.addEventListener('pointerdown', (e) => e.stopPropagation()));
