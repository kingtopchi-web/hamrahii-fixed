import admin from "firebase-admin";
import fs from "fs";

let serviceAccount;
const serviceAccountPath = new URL("./serviceAccount.json", import.meta.url);

if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
} else if (fs.existsSync(serviceAccountPath)) {
  serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath));
} else {
  console.warn(
    "[firebaseAdmin] No Firebase credentials found (FIREBASE_SERVICE_ACCOUNT or config/serviceAccount.json). Push notifications are disabled."
  );
}

if (serviceAccount && !admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

export default admin;
