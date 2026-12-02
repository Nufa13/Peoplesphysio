
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback
} from 'react';

import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from 'firebase/auth';

import { auth } from '../firebase';

const AuthContext = createContext(null);

// Only these two Firebase accounts are authorized.
const ADMIN_USERS = {
  'Zx3vdz4QrnaJ72lldPEM7596RpC2': {
    username: 'admin',
    name: 'Admin 1',
    role: 'Administrator'
  },
  'pkyxymzH8jRdYmpITtS5JfqKKzI2': {
    username: 'physio1',
    name: 'Admin 2',
    role: 'Administrator'
  }
};

// Map usernames to the two Firebase Authentication emails.
// Replace these placeholders with the exact emails used
// when you created the Firebase users.
const USER_EMAILS = {
  admin: 'nihara0820@gmail.com',
  physio1: 'mohammrdsaathir@gmail.com'
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setAuthReady(true);
        return;
      }

      const admin = ADMIN_USERS[firebaseUser.uid];

      if (!admin) {
        await signOut(auth);
        setUser(null);
        setAuthReady(true);
        return;
      }

      setUser({
        uid: firebaseUser.uid,
        ...admin,
        email: firebaseUser.email
      });

      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  const login = useCallback(async (username, password) => {
    setError('');

    const cleanUsername = username.trim().toLowerCase();
    const email = USER_EMAILS[cleanUsername];

    if (!email || !password) {
      setError('Invalid username or password.');
      return false;
    }

    try {
      const result = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      if (!ADMIN_USERS[result.user.uid]) {
        await signOut(auth);
        setError('You are not authorized to access this system.');
        return false;
      }

      return true;
    } catch (err) {
      console.error('Login error:', err.code, err.message);

      setError(
        err.code === 'auth/too-many-requests'
          ? 'Too many attempts. Please try again later.'
          : 'Invalid username or password.'
      );

      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
      setUser(null);
      setError('');
    } catch (err) {
      console.error('Logout error:', err);
      setError('Unable to logout. Please try again.');
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        error,
        setError,
        authReady
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
