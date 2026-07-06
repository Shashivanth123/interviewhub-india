# InterviewHub India

A colorful, mobile-first web app (plain HTML/CSS/JS + Firebase compat SDK) that lists daily
walk-in drives and online interviews across India — with Google sign-in, favorites, filters,
and optional email/push alerts via Cloud Functions.

## What's actually in this build (read this first)

This is a **client-only app backed by Firebase** — there is no web-scraper pulling live listings
from Naukri/LinkedIn/etc. Interviews are stored in Firestore and get there one of two ways:

1. **Seed data** — click "🌱 Seed Sample Data" once (while signed in) to populate ~20 realistic
   sample listings across every domain/location, so the feed isn't empty.
2. **Admin form** — any signed-in user can click "+ Add Interview" to post a new listing (walk-in
   or online). Users can edit/delete their own postings; emails listed in `ADMIN_EMAILS` can
   edit/delete any posting.

If you later want real daily scraping from job sites, that requires a separate scraper service
(Node/Python + Cloud Scheduler) writing into the same `interviews` collection — not included here.

Real push notifications and Gmail emails need a small server-side piece (browser JS alone cannot
send email or push). That's the `functions/` folder — Firebase Cloud Functions (Node.js), the
only non-"plain html/css/js" part of this project, and it requires the **Blaze (pay-as-you-go)**
Firebase plan (still free at this scale, but requires billing enabled).

## Project structure

```
public/                      Static site (Firebase Hosting root)
  index.html
  css/style.css
  js/firebase-config.js      Your Firebase config (already filled in)
  js/auth.js                 Google sign-in / sign-out
  js/notifications.js        FCM token registration + preferences
  js/admin.js                Add/edit/delete interview form + sample data seeder
  js/app.js                  Feed rendering, filters, favorites, stats
  firebase-messaging-sw.js   Background push notifications service worker
functions/                   Cloud Functions (instant alerts, daily digest, reminders)
  index.js
  package.json
firestore.rules              Security rules
firestore.indexes.json       Composite indexes for filter queries
firebase.json / .firebaserc  Firebase CLI project config
```

## 1. One-time Firebase Console setup

Your project (`companys-interviews`) already exists with the config baked into
`public/js/firebase-config.js` and `public/firebase-messaging-sw.js`. You still need to:

1. **Authentication** → Sign-in method → enable **Google**.
2. **Authentication** → Settings → Authorized domains → confirm `localhost` is listed (it is by
   default) — add your production domain later after deploying.
3. **Firestore Database** → Create database → Start in **production mode** (rules are provided).
4. **Cloud Messaging** → Web configuration → generate a **Web Push certificate (VAPID key)** →
   paste it into `FCM_VAPID_KEY` in [public/js/firebase-config.js](public/js/firebase-config.js).
5. (Optional) Decide who is an admin (can moderate any posting) and add their Gmail address to
   **both**:
   - `ADMIN_EMAILS` in [public/js/firebase-config.js](public/js/firebase-config.js)
   - the `isAdmin()` array in [firestore.rules](firestore.rules)

## 2. Run it locally

Google Sign-In's popup requires the page to be served over `http://localhost` or `https://` —
opening `index.html` directly via `file://` will not work.

```bash
npm install -g firebase-tools   # if you don't have it
firebase login
npx serve public                # or: firebase serve --only hosting (from project root)
```

Open the printed `http://localhost:...` URL, sign in with Google, click "🌱 Seed Sample Data",
and the feed should populate.

## 3. Deploy Firestore rules, indexes, and Hosting

```bash
firebase deploy --only firestore:rules,firestore:indexes,hosting
```

This alone gives you the full frontend (auth, listings, filters, favorites, add/edit/delete) live
on `https://companys-interviews.web.app` — no billing plan required.

## 4. Enable Cloud Functions (instant alerts, daily digest, interview reminders)

Cloud Functions requires the **Blaze plan** — enable it in the Firebase Console (Project Settings
→ Usage and billing). You still get a generous free tier; you only pay if you exceed it.

### Gmail sending credentials

The functions send email via Gmail SMTP using an **App Password** (not your normal Gmail
password — Google blocks that). Steps:

1. Enable 2-Step Verification on the sending Gmail account.
2. Go to [Google Account → Security → App Passwords](https://myaccount.google.com/apppasswords),
   create one for "Mail", copy the 16-character password.
3. Set the two secrets Cloud Functions needs:

```bash
firebase functions:secrets:set GMAIL_USER
# paste the Gmail address, e.g. yourapp@gmail.com

firebase functions:secrets:set GMAIL_APP_PASSWORD
# paste the 16-character app password
```

### Install & deploy

```bash
cd functions
npm install
cd ..
firebase deploy --only functions
```

This deploys three functions:

- `onNewInterview` — fires when a new interview is added; emails/pushes users whose saved
  domain/location preferences match.
- `dailySummary` — runs every day at 8:00 AM IST; emails a digest of that day's interviews to
  users who opted into "daily morning summary".
- `interviewReminders` — runs every 15 minutes; pushes a reminder ~1 hour before an interview
  a user has favorited.

Users set their domain/location preferences and toggle these two alert types via the 🔔 button
in the top-right of the app (visible once signed in).

## Data model (Firestore)

**`interviews/{id}`**
company, role, domain, experience, salary, skills[], type (`Walk-in`|`Online`), employment
(`Full-time`|`Part-time`|`Internship`), interviewDate (`YYYY-MM-DD`), interviewTime (`HH:MM`),
location, remote (bool), venueOrLink, lastDateToApply, applyLink, hrContact, sourceWebsite,
description, fresher (bool, auto-derived), postedBy (uid), postedByName, postedDate (timestamp)

**`users/{uid}`**
name, email, photoURL, lastLogin, fcmTokens[], prefDomains[], prefLocations[], dailySummary
(bool), instantAlerts (bool)

**`users/{uid}/favorites/{interviewId}`**
interviewId, savedAt

**`reminderLog/{interviewId}`** (written only by Cloud Functions, via Admin SDK — bypasses
client rules, so it's untouchable from the browser) — dedup marker so a reminder is sent once.

## Security notes

- Firestore rules: anyone can *read* interview listings; only signed-in users can create; only
  the original poster (or an admin email) can edit/delete.
- User docs and favorites are readable/writable only by their owner.
- `applyLink`/`venueOrLink` are sanitized client-side (`http(s):` only) before being rendered as
  clickable links, since any signed-in user can post a listing — this blocks `javascript:` URL
  injection.
- Gmail credentials live only in Cloud Functions secrets (`firebase functions:secrets:set`), never
  in client code or committed files.
- Consider adding [Firebase App Check](https://firebase.google.com/docs/app-check) before wide
  public launch, to stop scripted abuse of Firestore writes/Cloud Functions.

## Known limitations / next steps

- No real job-site scraping — listings are seeded/manual. Wiring up a scraper is a separate,
  larger project (per-site scraping is fragile and breaks when sites change markup).
- Reminders/instant alerts only fire for interviews that have both `interviewDate` and
  `interviewTime` set.
- FCM push requires the user to accept the browser's notification permission prompt.
