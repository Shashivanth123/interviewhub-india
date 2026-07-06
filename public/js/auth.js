// ===== Google Sign-In / Sign-Out & user profile doc =====

let currentUser = null;

const loginBtn = document.getElementById("loginBtn");
const logoutBtn = document.getElementById("logoutBtn");
const userChip = document.getElementById("userChip");
const userPhoto = document.getElementById("userPhoto");
const userName = document.getElementById("userName");
const addInterviewBtn = document.getElementById("addInterviewBtn");
const prefsFab = document.getElementById("prefsFab");

const googleProvider = new firebase.auth.GoogleAuthProvider();
googleProvider.addScope("email");
googleProvider.addScope("profile");

loginBtn.addEventListener("click", async () => {
  try {
    await auth.signInWithPopup(googleProvider);
  } catch (err) {
    console.error("Sign-in failed:", err);
    showToast("Sign-in failed: " + err.message);
  }
});

logoutBtn.addEventListener("click", async () => {
  await auth.signOut();
});

function isAdmin(user) {
  return !!user && ADMIN_EMAILS.includes(user.email);
}

auth.onAuthStateChanged(async (user) => {
  currentUser = user;

  if (user) {
    loginBtn.classList.add("hidden");
    userChip.classList.remove("hidden");
    addInterviewBtn.classList.remove("hidden");
    prefsFab.classList.remove("hidden");
    userPhoto.src = user.photoURL || "";
    userName.textContent = user.displayName || user.email;

    await db.collection("users").doc(user.uid).set({
      uid: user.uid,
      name: user.displayName || "",
      email: user.email || "",
      photoURL: user.photoURL || "",
      lastLogin: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    if (typeof initNotifications === "function") initNotifications(user);
    if (typeof onAuthReady === "function") onAuthReady(user);
  } else {
    loginBtn.classList.remove("hidden");
    userChip.classList.add("hidden");
    addInterviewBtn.classList.add("hidden");
    prefsFab.classList.add("hidden");
    if (typeof onAuthReady === "function") onAuthReady(null);
  }
});

function showToast(message, ms = 3000) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.add("hidden"), ms);
}
