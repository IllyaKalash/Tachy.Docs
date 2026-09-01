import React, { createContext, useContext, useEffect, useState } from "react";
import { User, onAuthStateChanged, signInWithPopup, signInWithRedirect, getRedirectResult, signOut } from "firebase/auth";
import { initFirebase, getDb } from "../lib/firebase";
import { doc, setDoc } from "firebase/firestore";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signInWithGoogle: async () => {},
  logout: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribe = () => {};
    initFirebase().then(({ auth, db }) => {
      // Check redirect result if redirected
      getRedirectResult(auth).catch((err) => {
        console.warn("Redirect result error:", err);
      });

      unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        setLoading(false);
        if (currentUser && db) {
          // Update user profile asynchronously in Firestore without blocking UI
          const userRef = doc(db, "users", currentUser.uid);
          setDoc(userRef, {
            uid: currentUser.uid,
            email: currentUser.email,
            displayName: currentUser.displayName,
            photoURL: currentUser.photoURL,
            lastLoginAt: new Date().toISOString(),
          }, { merge: true }).catch((err) => {
            console.warn("User profile sync skipped or failed:", err);
          });
        }
      });
    }).catch(err => {
      console.error("Auth init error:", err);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    try {
      const { auth, googleProvider } = await initFirebase();
      try {
        await signInWithPopup(auth, googleProvider);
      } catch (popupErr: any) {
        if (popupErr?.code === 'auth/unauthorized-domain' || popupErr?.code === 'auth/popup-blocked' || popupErr?.code === 'auth/cancelled-popup-request') {
          console.warn("Popup sign-in failed or unauthorized domain. Trying redirect sign-in...", popupErr);
          await signInWithRedirect(auth, googleProvider);
        } else {
          throw popupErr;
        }
      }
    } catch (error: any) {
      console.error("Error signing in with Google", error);
      if (error?.code === 'auth/unauthorized-domain') {
        alert(`Domain Authorization Required:\n\nPlease add this domain to your Firebase Console under Authentication -> Settings -> Authorized domains.\n\nError: ${error.message}`);
      } else {
        alert(`Sign-in error: ${error?.message || error}`);
      }
    }
  };

  const logout = async () => {
    try {
      const { auth } = await initFirebase();
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out", error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signInWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
