import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut as fbSignOut, onAuthStateChanged } from "firebase/auth";
import { getFirestore, doc, setDoc, getDoc, collection, getDocs, deleteDoc, serverTimestamp } from "firebase/firestore";

const env = import.meta.env;
// 키가 없어도 화면은 떠야 한다. 이때 로그인과 클라우드 저장만 쓸 수 없다.
export const cloudReady = !!env.VITE_FIREBASE_API_KEY;
const app = cloudReady ? initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}) : null;
export const auth = app && getAuth(app);
export const db = app && getFirestore(app);

export function onUser(cb) {
  if (!auth) { cb(null); return () => {}; }
  return onAuthStateChanged(auth, u => cb(u ? { name: u.displayName, email: u.email, photo: u.photoURL, uid: u.uid } : null));
}
export async function signIn() {
  if (!auth) throw new Error("로그인 설정(Firebase 키)이 없습니다");
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  await signInWithPopup(auth, provider);
}
export async function signOut() { if (auth) await fbSignOut(auth); }

// 단계별 화면의 프로젝트. 예전 화면의 projects·apt_projects·public_projects와 섞이지 않게 따로 둔다.
const col = uid => collection(db, "users", uid, "step_projects");
export async function saveStep(uid, id, name, data) {
  await setDoc(doc(col(uid), id), { name, state: JSON.stringify(data), savedAt: serverTimestamp() });
}
export async function listSteps(uid) {
  const snap = await getDocs(col(uid));
  return snap.docs.map(d => ({ id: d.id, name: d.data().name, at: d.data().savedAt?.toDate?.() || null })).sort((a, b) => (b.at || 0) - (a.at || 0));
}
export async function loadStep(uid, id) {
  const snap = await getDoc(doc(col(uid), id));
  return snap.exists() ? JSON.parse(snap.data().state) : null;
}
export const deleteStep = (uid, id) => deleteDoc(doc(col(uid), id));
