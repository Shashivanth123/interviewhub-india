// ===== FCM push token registration + notification preferences =====

const prefsModal = document.getElementById("prefsModal");
const prefsForm = document.getElementById("prefsForm");
const closePrefs = document.getElementById("closePrefs");

prefsFab.addEventListener("click", async () => {
  if (!currentUser) return showToast("Sign in first to set preferences.");
  const snap = await db.collection("users").doc(currentUser.uid).get();
  const data = snap.exists ? snap.data() : {};
  document.getElementById("pDomains").value = (data.prefDomains || []).join(", ");
  document.getElementById("pLocations").value = (data.prefLocations || []).join(", ");
  document.getElementById("pDailySummary").checked = data.dailySummary !== false;
  document.getElementById("pInstantAlerts").checked = data.instantAlerts !== false;
  prefsModal.classList.remove("hidden");
});
closePrefs.addEventListener("click", () => prefsModal.classList.add("hidden"));

prefsForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return;
  const prefDomains = document.getElementById("pDomains").value.split(",").map(s => s.trim()).filter(Boolean);
  const prefLocations = document.getElementById("pLocations").value.split(",").map(s => s.trim()).filter(Boolean);
  await db.collection("users").doc(currentUser.uid).set({
    prefDomains,
    prefLocations,
    dailySummary: document.getElementById("pDailySummary").checked,
    instantAlerts: document.getElementById("pInstantAlerts").checked
  }, { merge: true });
  prefsModal.classList.add("hidden");
  showToast("Preferences saved.");
});

// Registers the FCM service worker, requests permission, and stores the device token
// on the user's Firestore doc so Cloud Functions can target it.
async function initNotifications(user) {
  if (!messaging) return; // unsupported browser or not served over https/localhost

  try {
    if (!("serviceWorker" in navigator)) return;
    const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");

    const permission = await Notification.requestPermission();
    if (permission !== "granted") return;

    const token = await messaging.getToken({
      vapidKey: FCM_VAPID_KEY,
      serviceWorkerRegistration: registration
    });

    if (token) {
      await db.collection("users").doc(user.uid).set({
        fcmTokens: firebase.firestore.FieldValue.arrayUnion(token)
      }, { merge: true });
    }

    messaging.onMessage((payload) => {
      const title = payload.notification?.title || "New interview alert";
      const body = payload.notification?.body || "";
      showToast(`${title} — ${body}`, 5000);
    });
  } catch (err) {
    console.warn("Push notifications not enabled:", err.message);
  }
}

// Local, client-side reminder for a favorited interview (fires only while the tab is open).
function scheduleLocalReminder(interview) {
  if (Notification.permission !== "granted" || !interview.interviewDate) return;
  const when = new Date(`${interview.interviewDate}T${interview.interviewTime || "09:00"}`);
  const reminderTime = when.getTime() - 60 * 60 * 1000; // 1 hour before
  const delay = reminderTime - Date.now();
  if (delay <= 0 || delay > 24 * 60 * 60 * 1000) return; // only schedule within next 24h

  setTimeout(() => {
    new Notification(`Interview reminder: ${interview.company}`, {
      body: `${interview.role} at ${interview.venueOrLink || interview.location} — starts in 1 hour`,
      icon: "/assets/icon.png"
    });
  }, delay);
}
