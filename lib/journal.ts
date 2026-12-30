export type JournalNo = 1 | 2;

const KEY = "tj_journal";

// Which journal the person is looking at (1 = main, 2 = extra Pro journal).
export function getJournal(): JournalNo {
  try {
    return window.localStorage.getItem(KEY) === "2" ? 2 : 1;
  } catch {
    return 1;
  }
}

// Remember the choice and reload so every page shows that journal.
export function setJournal(n: JournalNo): void {
  try {
    window.localStorage.setItem(KEY, String(n));
  } catch {
    // Without storage the choice cannot be remembered.
  }
  window.location.reload();
}

// Quietly go back to the main journal (used when Pro has ended).
export function resetJournal(): void {
  try {
    window.localStorage.setItem(KEY, "1");
  } catch {
    // Nothing to do.
  }
}
