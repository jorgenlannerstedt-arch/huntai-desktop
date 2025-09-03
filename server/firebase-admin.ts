import admin from 'firebase-admin';

if (!admin.apps.length) {
  // Initialize Firebase Admin with service account
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY 
    ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY)
    : {
        projectId: process.env.VITE_FIREBASE_PROJECT_ID,
      };

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  });
}

export const adminAuth = admin.auth();
export default admin;