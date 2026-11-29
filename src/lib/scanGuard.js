/**
 * Scanner safety state: how many sensitive photos an account has submitted in
 * the last day, and whether it is temporarily blocked from scanning.
 *
 * Only counts and timestamps are stored, never the photo itself — a rejected
 * frame is discarded from memory and never reaches a meal or the history. The
 * record is scoped per signed-in account and kept in this browser, which is the
 * same place the app already keeps its offline meal copy. It is not a
 * security boundary: clearing site data or using another browser starts over.
 */

const KEY = 'nutrivision.safety.v1'
const WINDOW_MS = 24 * 60 * 60 * 1000
const BLOCK_MS = 24 * 60 * 60 * 1000
const STRIKE_LIMIT = 2

function storageKey(uid) {
  return uid ? `${KEY}.${uid}` : `${KEY}.guest`
}

function read(uid) {
  try {
    const raw = window.localStorage.getItem(storageKey(uid))
    const parsed = raw ? JSON.parse(raw) : null
    return {
      strikes: Array.isArray(parsed?.strikes) ? parsed.strikes.map(Number).filter(Number.isFinite) : [],
      blockedUntil: Number.isFinite(parsed?.blockedUntil) ? parsed.blockedUntil : null,
    }
  } catch {
    return { strikes: [], blockedUntil: null }
  }
}

function write(uid, state) {
  try {
    window.localStorage.setItem(storageKey(uid), JSON.stringify(state))
  } catch {
    // A full quota must not break the scanner; the block then lasts this session.
  }
}

// Strikes older than a day no longer count, and an expired block is cleared.
function prune(state, now = Date.now()) {
  const strikes = state.strikes.filter((t) => now - t < WINDOW_MS)
  const blockedUntil = state.blockedUntil && state.blockedUntil > now ? state.blockedUntil : null
  return { strikes, blockedUntil }
}

function describe(state, now = Date.now()) {
  const { strikes, blockedUntil } = prune(state, now)
  return {
    strikes: strikes.length,
    blocked: Boolean(blockedUntil),
    blockedUntil,
    remainingMs: blockedUntil ? Math.max(0, blockedUntil - now) : 0,
  }
}

/** Current status for an account, without changing anything. */
export function guardStatus(uid) {
  const state = prune(read(uid))
  write(uid, state)
  return describe(state)
}

/**
 * Record one flagged photo and block the account once it has submitted
 * STRIKE_LIMIT of them inside the window.
 */
export function registerSensitivePhoto(uid) {
  const now = Date.now()
  const state = prune(read(uid), now)
  const strikes = [...state.strikes, now]
  const blockedUntil = strikes.length >= STRIKE_LIMIT ? now + BLOCK_MS : state.blockedUntil
  write(uid, { strikes, blockedUntil })
  return describe({ strikes, blockedUntil }, now)
}

/** Whole hours left on a block, rounded up, for the message shown to the user. */
export function remainingLabel(remainingMs) {
  const hours = Math.max(1, Math.ceil(remainingMs / (60 * 60 * 1000)))
  return `${hours} hour${hours === 1 ? '' : 's'}`
}

export const SAFETY_LIMITS = { STRIKE_LIMIT, WINDOW_MS, BLOCK_MS }
