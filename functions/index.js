const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { defineSecret } = require("firebase-functions/params");
const nodemailer = require("nodemailer");

initializeApp();
const db = getFirestore();
const messaging = getMessaging();

// Set with: firebase functions:secrets:set GMAIL_USER / GMAIL_APP_PASSWORD
// GMAIL_APP_PASSWORD must be a 16-char Google "App Password" for GMAIL_USER
// (requires 2FA enabled on that account) - a regular Gmail password will not work.
const GMAIL_USER = defineSecret("GMAIL_USER");
const GMAIL_APP_PASSWORD = defineSecret("GMAIL_APP_PASSWORD");

function buildTransport() {
  return nodemailer.createTransport({
    service: "gmail",
    auth: { user: GMAIL_USER.value(), pass: GMAIL_APP_PASSWORD.value() }
  });
}

async function sendPushToUsers(userDocs, title, body) {
  const tokens = userDocs.flatMap(u => u.data().fcmTokens || []);
  if (tokens.length === 0) return;
  await messaging.sendEachForMulticast({ tokens, notification: { title, body } });
}

async function sendEmail(to, subject, html) {
  const transporter = buildTransport();
  await transporter.sendMail({
    from: `"InterviewHub India" <${GMAIL_USER.value()}>`,
    to,
    subject,
    html
  });
}

function interviewSummaryHtml(interview) {
  return `
    <div style="font-family:sans-serif">
      <h3>${interview.company} — ${interview.role}</h3>
      <p>${interview.domain} | ${interview.type} | ${interview.location}</p>
      <p>Interview: ${interview.interviewDate} ${interview.interviewTime || ""}</p>
      <p>Apply by: ${interview.lastDateToApply || "N/A"}</p>
      ${interview.applyLink ? `<p><a href="${interview.applyLink}">Apply here</a></p>` : ""}
    </div>`;
}

// ===== 1. Instant alert on new matching interview =====
exports.onNewInterview = onDocumentCreated(
  { document: "interviews/{interviewId}", secrets: [GMAIL_USER, GMAIL_APP_PASSWORD] },
  async (event) => {
    const interview = event.data.data();
    if (!interview.domain && !interview.location) return;

    const [byDomain, byLocation] = await Promise.all([
      interview.domain
        ? db.collection("users").where("instantAlerts", "==", true).where("prefDomains", "array-contains", interview.domain).get()
        : Promise.resolve({ docs: [] }),
      interview.location
        ? db.collection("users").where("instantAlerts", "==", true).where("prefLocations", "array-contains", interview.location).get()
        : Promise.resolve({ docs: [] })
    ]);

    const seen = new Map();
    [...byDomain.docs, ...byLocation.docs].forEach(d => seen.set(d.id, d));
    const matchedUsers = [...seen.values()];
    if (matchedUsers.length === 0) return;

    const title = `New ${interview.type}: ${interview.company}`;
    const body = `${interview.role} — ${interview.location} — ${interview.interviewDate}`;

    await sendPushToUsers(matchedUsers, title, body);

    await Promise.allSettled(
      matchedUsers
        .filter(d => d.data().email)
        .map(d => sendEmail(d.data().email, title, interviewSummaryHtml(interview)))
    );
  }
);

// ===== 2. Daily morning summary email (8:00 AM IST) =====
exports.dailySummary = onSchedule(
  { schedule: "0 8 * * *", timeZone: "Asia/Kolkata", secrets: [GMAIL_USER, GMAIL_APP_PASSWORD] },
  async () => {
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); // YYYY-MM-DD
    const todaySnap = await db.collection("interviews").where("interviewDate", "==", today).get();
    if (todaySnap.empty) return;
    const todaysInterviews = todaySnap.docs.map(d => d.data());

    const usersSnap = await db.collection("users").where("dailySummary", "==", true).get();
    if (usersSnap.empty) return;

    await Promise.allSettled(usersSnap.docs.map(async (userDoc) => {
      const user = userDoc.data();
      if (!user.email) return;

      const prefDomains = user.prefDomains || [];
      const prefLocations = user.prefLocations || [];
      const hasPrefs = prefDomains.length > 0 || prefLocations.length > 0;
      const matches = hasPrefs
        ? todaysInterviews.filter(it => prefDomains.includes(it.domain) || prefLocations.includes(it.location))
        : todaysInterviews;

      if (matches.length === 0) return;

      const html = `
        <div style="font-family:sans-serif">
          <h2>🎯 Today's Interview Digest — ${matches.length} matching listing(s)</h2>
          ${matches.map(interviewSummaryHtml).join("<hr/>")}
        </div>`;
      await sendEmail(user.email, `Your Daily Interview Summary (${matches.length} today)`, html);
    }));
  }
);

// ===== 3. Reminder ~1 hour before a favorited interview =====
exports.interviewReminders = onSchedule(
  { schedule: "every 15 minutes" },
  async () => {
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const todaySnap = await db.collection("interviews").where("interviewDate", "==", today).get();
    if (todaySnap.empty) return;

    const now = Date.now();
    const dueInterviews = todaySnap.docs.filter((d) => {
      const it = d.data();
      if (!it.interviewTime) return false;
      const when = new Date(`${it.interviewDate}T${it.interviewTime}:00+05:30`).getTime();
      const minutesAway = (when - now) / 60000;
      return minutesAway > 45 && minutesAway <= 60; // fires once within this 15-min tick
    });
    if (dueInterviews.length === 0) return;

    for (const interviewDoc of dueInterviews) {
      const interview = interviewDoc.data();
      const favSnap = await db.collectionGroup("favorites").where("interviewId", "==", interviewDoc.id).get();
      if (favSnap.empty) continue;

      const userIds = favSnap.docs.map(f => f.ref.parent.parent.id);
      const logRef = db.collection("reminderLog").doc(`${interviewDoc.id}`);
      const logSnap = await logRef.get();
      if (logSnap.exists) continue; // already reminded for this interview

      const userDocs = await Promise.all(userIds.map(uid => db.collection("users").doc(uid).get()));
      await sendPushToUsers(
        userDocs.filter(d => d.exists),
        `Reminder: ${interview.company} in 1 hour`,
        `${interview.role} — ${interview.venueOrLink || interview.location}`
      );
      await logRef.set({ sentAt: FieldValue.serverTimestamp() });
    }
  }
);
