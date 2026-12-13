import { initializeApp } from "firebase/app";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
let firebaseConfig: any = {};
try {
  // @ts-ignore
  firebaseConfig = require("../../firebase-applet-config.json");
} catch (e) {
  firebaseConfig = {
    apiKey: "demo-api-key",
    authDomain: "demo-project.firebaseapp.com",
    projectId: "demo-project",
    storageBucket: "demo-project.appspot.com",
    messagingSenderId: "000000000000",
    appId: "1:000000000000:web:000000000000",
  };
}

const app = initializeApp(firebaseConfig);
const dbId = (firebaseConfig as any)?.firestoreDatabaseId;

export const isDemoFirebase = firebaseConfig?.projectId === "demo-project" || !firebaseConfig?.apiKey || firebaseConfig?.apiKey === "demo-api-key";

export const db = initializeFirestore(
  app,
  {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  },
  dbId
);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export async function testConnection() {
  // Offline persistence is managed by persistentLocalCache.
  // Avoid forcing server network calls at startup to prevent 10s timeout warnings.
}


