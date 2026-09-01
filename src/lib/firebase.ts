import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const fallbackConfig = {
  "projectId": "tachysdocs",
  "appId": "1:230208866688:web:320cd80e68022e2ad05965",
  "apiKey": "AIzaSyAxjk9UZSJxW8M_u_aoduTtmAVU5QJ608o",
  "authDomain": "tachysdocs.firebaseapp.com",
  "firestoreDatabaseId": "(default)",
  "storageBucket": "tachysdocs.firebasestorage.app",
  "messagingSenderId": "230208866688",
  "measurementId": "G-5W8DYZ9V31"
};

let app: any;
let auth: ReturnType<typeof getAuth>;
let db: ReturnType<typeof getFirestore>;
let googleProvider: GoogleAuthProvider;
let initPromise: Promise<{ app: any; auth: ReturnType<typeof getAuth>; db: ReturnType<typeof getFirestore>; googleProvider: GoogleAuthProvider }> | null = null;

export async function initFirebase() {
  if (app && db && auth) return { app, auth, db, googleProvider };
  if (initPromise) return initPromise;

  initPromise = (async () => {
    let firebaseConfig = fallbackConfig;
    try {
      const configResponse = await fetch("/firebase-applet-config.json");
      const text = await configResponse.text();
      if (text && !text.trim().startsWith("<")) {
        firebaseConfig = JSON.parse(text);
      }
    } catch (err) {
      console.warn("Could not fetch firebase-applet-config.json, using embedded fallback config.", err);
    }

    try {
      app = initializeApp(firebaseConfig);
      auth = getAuth(app);
      db = firebaseConfig.firestoreDatabaseId 
        ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
        : getFirestore(app);
      googleProvider = new GoogleAuthProvider();
      return { app, auth, db, googleProvider };
    } catch (err) {
      console.error("Firebase init failed:", err);
      throw err;
    }
  })();

  return initPromise;
}

export const getDb = () => db;
export { auth, db, googleProvider };


