import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';

// @ts-ignore - Defined in vite.config.ts
const localConfig = typeof __FIREBASE_CONFIG__ !== 'undefined' ? __FIREBASE_CONFIG__ : null;

let firebaseConfig: any;

const envVarApiKey = import.meta.env.VITE_FIREBASE_API_KEY;
const isEnvVarConfigured = envVarApiKey && envVarApiKey !== "" && envVarApiKey !== "missing-config" && envVarApiKey !== "placeholder";
const isLocalConfigValid = localConfig && localConfig.apiKey && localConfig.apiKey !== "missing-config" && localConfig.apiKey !== "placeholder";

// Default production configuration for St. Merry School
const DEFAULT_FIREBASE_CONFIG = {
  projectId: "gen-lang-client-0766894264",
  appId: "1:673281074544:web:e01f1fa125527afd669bb5",
  apiKey: "AIzaSyDE4q-WUG35O8Pm9Je6YA44iPI13lbd42E",
  authDomain: "gen-lang-client-0766894264.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-a3373bd6-cd3e-425e-890f-193dcc698442",
  storageBucket: "gen-lang-client-0766894264.firebasestorage.app",
  messagingSenderId: "673281074544"
};

// Prioritize local configuration file over environment variables inside the workspace
if (isLocalConfigValid) {
  console.log('Firebase: Using configuration from local firebase-applet-config.json');
  firebaseConfig = localConfig;
} else if (isEnvVarConfigured) {
  console.log('Firebase: Using configuration from environment variables (VITE_ prefixed)');
  firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
    firestoreDatabaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID || 'ai-studio-a3373bd6-cd3e-425e-890f-193dcc698442'
  };
} else {
  console.log('Firebase: Using embedded project configuration for production deployment');
  firebaseConfig = DEFAULT_FIREBASE_CONFIG;
}

console.log('Firebase Active Project ID:', firebaseConfig.projectId);

const app = initializeApp(firebaseConfig);
const dbId = firebaseConfig.firestoreDatabaseId && 
             firebaseConfig.firestoreDatabaseId !== '(default)' && 
             firebaseConfig.firestoreDatabaseId !== 'default'
  ? firebaseConfig.firestoreDatabaseId 
  : undefined;

export const db = getFirestore(app, dbId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo, null, 2));
  throw new Error(JSON.stringify(errInfo));
}

// CRITICAL: Test connection on boot and provide feedback in logs
async function testConnection() {
  try {
    console.log('Firebase: Testing connection to Firestore (path: settings/site)...');
    // We use getDocFromServer to bypass cache and verify the real server connection
    await getDocFromServer(doc(db, 'settings', 'site'));
    console.log('Firebase: Firestore connection successful');
  } catch (error: any) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    if (errorMessage.includes('the client is offline') || errorMessage.includes('unavailable')) {
      console.warn("Firebase Connection Warning: The client is offline or service unavailable.");
    } else if (errorMessage.includes('Insufficient permissions') || errorMessage.includes('permission-denied')) {
      console.warn("Firebase Permissions Warning: Connection test failed with permissions error. This is expected if the 'settings/site' document is or the user is not authenticated for that path.", errorMessage);
    } else {
      console.log('Firebase: Connection test finished with log:', errorMessage);
    }
  }
}

testConnection();

export default app;
