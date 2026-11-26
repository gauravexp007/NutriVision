import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { auth } from '../lib/firebase.js'

const AuthContext = createContext(null)

const MESSAGES = {
  'auth/invalid-email': 'That email address does not look valid.',
  'auth/missing-password': 'Enter your password.',
  'auth/wrong-password': 'That password is not correct.',
  'auth/invalid-credential': 'Email or password is incorrect.',
  'auth/user-not-found': 'No account exists for that email.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/email-already-in-use': 'An account with that email already exists. Try signing in instead.',
  'auth/weak-password': 'Choose a password with at least 6 characters.',
  'auth/too-many-requests': 'Too many attempts. Wait a moment and try again.',
  'auth/network-request-failed': 'Network problem — check your connection and try again.',
  'auth/popup-closed-by-user': 'The sign-in window was closed before finishing.',
  'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups and try again.',
  'auth/cancelled-popup-request': 'Only one sign-in window can be open at a time.',
  'auth/configuration-not-found':
    'Authentication is not set up for this Firebase project yet. In the Firebase console open Authentication → Get started, then enable the Email/Password and Google sign-in methods.',
  'auth/operation-not-allowed':
    'This sign-in method is not enabled in the Firebase console yet (Authentication → Sign-in method).',
  'auth/unauthorized-domain':
    'This domain is not authorised in Firebase yet (Authentication → Settings → Authorised domains).',
}

export function authErrorMessage(error) {
  if (!error) return ''
  if (MESSAGES[error.code]) return MESSAGES[error.code]
  if (error.code) return `Sign-in could not complete (${error.code}). Please try again.`
  return 'Something went wrong. Please try again.'
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (next) => {
      setUser(next)
      setLoading(false)
    })
    return unsubscribe
  }, [])

  const signIn = useCallback(async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password)
    return cred.user
  }, [])

  const signUp = useCallback(async (email, password, name) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password)
    if (name && name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() })
    }
    return cred.user
  }, [])

  const signInWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    const cred = await signInWithPopup(auth, provider)
    return cred.user
  }, [])

  const resetPassword = useCallback(async (email) => {
    await sendPasswordResetEmail(auth, email.trim())
  }, [])

  const signOutUser = useCallback(async () => {
    await signOut(auth)
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      signIn,
      signUp,
      signInWithGoogle,
      resetPassword,
      signOutUser,
      authErrorMessage,
    }),
    [user, loading, signIn, signUp, signInWithGoogle, resetPassword, signOutUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
