# AdmissionTrack - Student Referral Portal

A modern, fast, and responsive student referral tracking portal. 

## Features
- **Student Registration:** Students can register with their CIC Number.
- **Student Dashboard:** Students can add and track their referrals.
- **Admin Dashboard:** Admins can view the leaderboard, total referrals, and live stats.
- **Real-time Sync:** Uses Firebase Firestore to persist and sync data across all users instantly.

## Tech Stack
- HTML5
- CSS3 (Vanilla, custom design system)
- JavaScript (ES Modules)
- Firebase Firestore (Database)

## Setup
To run this locally, use any static web server (e.g. Live Server extension in VS Code, or Python's HTTP server):
```bash
python -m http.server 5500
```
Open `http://localhost:5500` in your browser. Note: Do not open `index.html` directly from the filesystem (`file://`) as the Firebase ES modules require an HTTP/HTTPS environment.
