// js/auth.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  collection
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { firebaseConfig } from "./config.js";

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
const db = getFirestore(app);

// 현재 로그인한 유저의 찜 ID 목록을 메모리에 캐싱
export let bookmarkedIds = new Set();

// 회원가입
export async function registerUser(email, password) {
  return await createUserWithEmailAndPassword(auth, email, password);
}

// 로그인
export async function loginUser(email, password) {
  return await signInWithEmailAndPassword(auth, email, password);
}

// 로그아웃
export async function logoutUser() {
  return await signOut(auth);
}

// 내 찜 목록 불러오기 (users/{uid}/camping_bookmarks)
export async function loadUserBookmarks(uid) {
  bookmarkedIds.clear();
  const snapshot = await getDocs(collection(db, "users", uid, "camping_bookmarks"));
  const list = [];
  snapshot.forEach((docSnap) => {
    bookmarkedIds.add(docSnap.id);
    list.push(docSnap.data());
  });
  return list;
}

// 찜 추가 / 해제 토글
export async function toggleBookmark(campingItem) {
  const user = auth.currentUser;
  if (!user) {
    alert("찜 기능은 로그인 후 이용할 수 있습니다.");
    return false;
  }

  const docId = String(campingItem.contentId);
  const docRef = doc(db, "users", user.uid, "camping_bookmarks", docId);

  if (bookmarkedIds.has(docId)) {
    await deleteDoc(docRef);
    bookmarkedIds.delete(docId);
    return false; // 찜 해제됨
  } else {
    await setDoc(docRef, {
      contentId: docId,
      facltNm: campingItem.facltNm || "",
      addr1: campingItem.addr1 || "",
      induty: campingItem.induty || "",
      mapX: campingItem.mapX || "",
      mapY: campingItem.mapY || "",
      tel: campingItem.tel || "",
      createdAt: new Date().toISOString()
    });
    bookmarkedIds.add(docId);
    return true; // 찜 추가됨
  }
}

// 인증 상태 감시 콜백 등록
export function subscribeAuthState(callback) {
  onAuthStateChanged(auth, callback);
}