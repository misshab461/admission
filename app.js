import { initializeApp } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js";
import { getFirestore, collection, setDoc, doc, onSnapshot, query, orderBy } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBx37YELnqIV4eu8LD2ziJ2qB_6ply1ETc",
  authDomain: "admission-f7788.firebaseapp.com",
  projectId: "admission-f7788",
  storageBucket: "admission-f7788.firebasestorage.app",
  messagingSenderId: "555201449020",
  appId: "1:555201449020:web:88d73bd467114169bb0739",
  measurementId: "G-0964QWZYYW"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const ADMIN_CREDS = { id: "PG115", pass: "115pg@admin" };

let students = [];
let referrals = [];
let currentUser = null;

// Listen for live updates from Firebase
function loadData() {
  // Students Listener
  onSnapshot(collection(db, "students"), (snapshot) => {
    students = snapshot.docs.map(doc => doc.data());
    if (currentUser) {
      if (currentUser.cic !== "ADMIN") {
        renderStudentStats();
        renderMyReferrals();
      } else {
        renderAdminStats();
        renderLeaderboard();
      }
    }
  });

  // Referrals Listener (ordered by newest first)
  onSnapshot(query(collection(db, "referrals"), orderBy("id", "desc")), (snapshot) => {
    referrals = snapshot.docs.map(doc => doc.data());
    if (currentUser) {
      if (currentUser.cic !== "ADMIN") {
        renderStudentStats();
        renderMyReferrals();
      } else {
        renderAdminStats();
        renderLeaderboard();
        window.renderAdminRefs();
      }
    }
  });
}

function showView(id) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById("view-" + id).classList.add("active");
}

// Attach UI functions to window so index.html onclick handlers can reach them
window.switchMainTab = function (tab) {
  document.getElementById("tab-student").classList.toggle("active", tab === "student");
  document.getElementById("tab-admin").classList.toggle("active", tab === "admin");
  document.getElementById("student-auth-panel").style.display = tab === "student" ? "" : "none";
  document.getElementById("admin-auth-panel").style.display = tab === "admin" ? "" : "none";
  clearAuthError();
};

window.switchSubTab = function (sub) {
  document.getElementById("subtab-login").classList.toggle("active", sub === "login");
  document.getElementById("subtab-register").classList.toggle("active", sub === "register");
  document.getElementById("form-login").style.display = sub === "login" ? "" : "none";
  document.getElementById("form-register").style.display = sub === "register" ? "" : "none";
  clearAuthError();
};

function showAuthError(msg) {
  const el = document.getElementById("auth-error");
  el.textContent = msg;
  el.style.display = "block";
}

function clearAuthError() {
  const el = document.getElementById("auth-error");
  el.style.display = "none";
  el.textContent = "";
}

window.doLogin = function () {
  clearAuthError();
  const cic = document.getElementById("login-cic").value.trim().toUpperCase();
  const name = document.getElementById("login-name").value.trim().toLowerCase();

  if (!cic || !name) { showAuthError("Please fill in all fields."); return; }

  const found = students.find(s => s.cic.toUpperCase() === cic && s.name.toLowerCase() === name);

  if (!found) {
    showAuthError("CIC number or name is incorrect. Please check or register first.");
    return;
  }

  currentUser = found;
  enterStudentDashboard();
};

window.doRegister = async function () {
  clearAuthError();
  const cic = document.getElementById("reg-cic").value.trim().toUpperCase();
  const name = document.getElementById("reg-name").value.trim();

  if (!cic) { showAuthError("Please enter your CIC number."); return; }
  if (!name) { showAuthError("Please enter your full name."); return; }
  if (name.length < 2) { showAuthError("Name must be at least 2 characters."); return; }

  if (students.some(s => s.cic.toUpperCase() === cic)) {
    showAuthError("This CIC number is already registered. Please login instead.");
    return;
  }

  const newStudent = { cic, name, createdAt: new Date().toISOString() };

  try {
    // Save new student to Firebase
    await setDoc(doc(db, "students", cic), newStudent);
    currentUser = newStudent;
    enterStudentDashboard();
  } catch (error) {
    showAuthError("Error connecting to database. Please check your connection.");
    console.error("Error adding student: ", error);
  }
};

window.doAdminLogin = function () {
  clearAuthError();
  const id = document.getElementById("admin-id").value.trim();
  const pass = document.getElementById("admin-pass").value;

  if (id === ADMIN_CREDS.id && pass === ADMIN_CREDS.pass) {
    currentUser = { cic: "ADMIN", name: "Admin" };
    enterAdminDashboard();
  } else {
    showAuthError("Invalid admin credentials.");
  }
};

window.doLogout = function () {
  currentUser = null;
  ["login-cic", "login-name", "admin-id", "admin-pass"].forEach(id => {
    document.getElementById(id).value = "";
  });
  clearAuthError();
  window.switchMainTab("student");
  window.switchSubTab("login");
  showView("login");
};

function enterStudentDashboard() {
  document.getElementById("student-header-name").textContent = currentUser.name;
  document.getElementById("student-header-cic").textContent = currentUser.cic;
  renderStudentStats();
  renderMyReferrals();
  showView("student");
}

function renderStudentStats() {
  const myRefs = referrals.filter(r => r.addedBy === currentUser.cic);
  const activeReferrers = new Set(referrals.map(r => r.addedBy)).size;

  document.getElementById("stat-my-refs").textContent = myRefs.length;
  document.getElementById("stat-total-refs").textContent = referrals.length;
  document.getElementById("stat-active-refs").textContent = activeReferrers;
}

function renderMyReferrals() {
  const myRefs = referrals.filter(r => r.addedBy === currentUser.cic);
  const container = document.getElementById("my-refs-list");

  if (myRefs.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="big">📋</div>
        <p>You haven't referred anyone yet.<br>Add your first prospective student above!</p>
      </div>`;
    return;
  }

  container.innerHTML = `<div class="ref-list">${myRefs.map(r => `
    <div class="ref-item">
      <div class="ref-info">
        <div class="ref-avatar">${escHtml(r.name[0].toUpperCase())}</div>
        <div>
          <div class="ref-name">${escHtml(r.name)}</div>
          <div class="ref-contact" style="display:flex; gap:12px; align-items:center;">
            <span style="display:flex; align-items:center; gap:4px;">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.7 11.5a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.58 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 5.91 5.91l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
              </svg>
              ${escHtml(r.phone)}
            </span>
            ${r.program ? `<span style="color:var(--gold); font-size:11px; font-weight:600; padding:2px 6px; background:rgba(245,200,66,0.1); border-radius:4px;">
              ${escHtml(r.program)} • ${escHtml(r.entry)}
            </span>` : ''}
          </div>
        </div>
      </div>
      <div class="ref-date">${escHtml(r.date)}</div>
    </div>`).join("")}
  </div>`;
}

window.doAddReferral = async function () {
  const nameEl = document.getElementById("ref-name");
  const phoneEl = document.getElementById("ref-phone");
  const programEl = document.getElementById("ref-program");
  const entryEl = document.getElementById("ref-entry");
  const errEl = document.getElementById("add-error");
  const toastEl = document.getElementById("add-toast");

  errEl.style.display = "none";
  toastEl.style.display = "none";

  const name = nameEl.value.trim();
  const phone = phoneEl.value.trim();
  const program = programEl ? programEl.value : "Wafy";
  const entry = entryEl ? entryEl.value : "Thamheediya";

  if (!name) { showAddError("Please enter the student's name."); return; }
  if (!phone) { showAddError("Please enter a contact number."); return; }
  if (!/^\d{7,15}$/.test(phone.replace(/[\s\-+()]/g, ""))) {
    showAddError("Please enter a valid phone number (7–15 digits).");
    return;
  }

  const refId = Date.now();
  const ref = {
    id: refId,
    name,
    phone,
    program,
    entry,
    addedBy: currentUser.cic,
    addedByName: currentUser.name,
    date: new Date().toLocaleDateString("en-IN"),
  };

  try {
    // Save new referral to Firebase
    await setDoc(doc(db, "referrals", refId.toString()), ref);

    nameEl.value = "";
    phoneEl.value = "";
    showAddToast(`${ref.name} added successfully!`);
  } catch (error) {
    showAddError("Failed to add referral. Check your internet connection.");
    console.error("Error adding referral: ", error);
  }
};

function showAddError(msg) {
  const el = document.getElementById("add-error");
  el.textContent = msg;
  el.style.display = "block";
}

let toastTimer = null;
function showAddToast(msg) {
  const el = document.getElementById("add-toast");
  el.innerHTML = `
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
    ${escHtml(msg)}`;
  el.style.display = "flex";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.display = "none"; }, 3000);
}

function enterAdminDashboard() {
  renderAdminStats();
  renderLeaderboard();
  window.renderAdminRefs();
  showView("admin");
}

function renderAdminStats() {
  const activeReferrers = new Set(referrals.map(r => r.addedBy)).size;
  const leaderboard = buildLeaderboard();
  const topCount = leaderboard.length > 0 ? leaderboard[0].count : 0;

  document.getElementById("admin-stat-students").textContent = students.length;
  document.getElementById("admin-stat-refs").textContent = referrals.length;
  document.getElementById("admin-stat-active").textContent = activeReferrers;
  document.getElementById("admin-stat-top").textContent = topCount;
}

function buildLeaderboard() {
  return students
    .map(s => ({
      ...s,
      count: referrals.filter(r => r.addedBy === s.cic).length,
    }))
    .sort((a, b) => b.count - a.count);
}

function renderLeaderboard() {
  const tbody = document.getElementById("leaderboard-body");
  const lb = buildLeaderboard();

  if (lb.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:32px; color:var(--muted)">No students registered yet.</td></tr>`;
    return;
  }

  const rankIcon = (i) => {
    if (i === 0) return `<span class="rank-1">🥇</span>`;
    if (i === 1) return `<span class="rank-2">🥈</span>`;
    if (i === 2) return `<span class="rank-3">🥉</span>`;
    return `<span style="color:var(--muted)">#${i + 1}</span>`;
  };

  tbody.innerHTML = lb.map((s, i) => `
    <tr>
      <td>${rankIcon(i)}</td>
      <td style="font-weight:500">${escHtml(s.name)}</td>
      <td style="font-family:'Space Mono',monospace; font-size:12px; color:var(--muted)">${escHtml(s.cic)}</td>
      <td><span class="count-badge ${s.count === 0 ? 'zero' : ''}">${s.count}</span></td>
    </tr>`).join("");
}

window.renderAdminRefs = function () {
  const query = (document.getElementById("admin-search")?.value || "").toLowerCase();
  const container = document.getElementById("all-refs-list");

  const filtered = referrals.filter(r =>
    r.name.toLowerCase().includes(query) ||
    r.phone.includes(query) ||
    r.addedByName.toLowerCase().includes(query) ||
    r.addedBy.toLowerCase().includes(query)
  );

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="big">🔍</div>
        <p>No referrals found${query ? " for this search" : " yet"}.</p>
      </div>`;
    return;
  }

  container.innerHTML = filtered.map(r => `
    <div class="ref-row-admin">
      <div style="display:flex; align-items:center; gap:12px">
        <div class="ref-avatar" style="width:32px; height:32px; font-size:13px; border-radius:8px">
          ${escHtml(r.name[0].toUpperCase())}
        </div>
        <div>
          <div style="font-weight:600; font-size:14px">${escHtml(r.name)}</div>
          <div style="font-size:12px; color:var(--muted); display:flex; align-items:center; gap:10px; margin-top:2px">
            <span style="display:flex; align-items:center; gap:4px;">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.7 11.5a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.58 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 5.91 5.91l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
              </svg>
              ${escHtml(r.phone)}
            </span>
            ${r.program ? `<span style="color:var(--gold); font-size:10px; font-weight:600; padding:2px 6px; background:rgba(245,200,66,0.1); border-radius:4px;">
              ${escHtml(r.program)} • ${escHtml(r.entry)}
            </span>` : ''}
          </div>
        </div>
      </div>
      <div style="display:flex; align-items:center; gap:10px">
        <div style="text-align:right">
          <div class="by-chip">By ${escHtml(r.addedByName)}</div>
          <div style="font-size:11px; color:#3a4060; margin-top:4px; font-family:'Space Mono',monospace">
            ${escHtml(r.date)}
          </div>
        </div>
      </div>
    </div>`).join("");
};

function escHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Start app
loadData();
showView("login");
