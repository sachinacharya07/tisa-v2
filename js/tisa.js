// ═══════════════════════════════════════════════════════════
//  TISA v2 — Shared Utilities
//  firebase.js — Auth, Firestore, AI, Toast, Theme
// ═══════════════════════════════════════════════════════════

// ── FIREBASE CONFIG (same project as TISA v1) ──
const TISA_FC = {
  apiKey:"AIzaSyDm34P9GTb2yGk7e4mI0_JSN4k7Z6J6A88",
  authDomain:"tisastudycompanion.firebaseapp.com",
  projectId:"tisastudycompanion",
  storageBucket:"tisastudycompanion.firebasestorage.app",
  messagingSenderId:"172206673109",
  appId:"1:172206673109:web:ec2c4db89ef85149e1665c"
};

// ── FIREBASE INIT (lazy, shared across pages) ──
let _db, _auth, _user, _CU;
async function tisaFirebaseInit() {
  if (_db) return { db: _db, auth: _auth };
  const { initializeApp, getApps } = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js');
  const { getFirestore, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc,
          collection, query, where, orderBy, limit, onSnapshot,
          serverTimestamp, increment, getDocs } =
    await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');
  const { getAuth, onAuthStateChanged, GoogleAuthProvider,
          signInWithPopup, signInWithRedirect, getRedirectResult,
          signOut, browserLocalPersistence, setPersistence } =
    await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js');

  const app = getApps().length ? getApps()[0] : initializeApp(TISA_FC);
  _db = getFirestore(app);
  _auth = getAuth(app);

  // Expose Firestore helpers globally
  window._fs = { doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc,
                 collection, query, where, orderBy, limit, onSnapshot,
                 serverTimestamp, increment, getDocs };
  window._db = _db;
  window._auth = _auth;

  return { db: _db, auth: _auth };
}

// ── AUTH STATE ──
async function tisaGetUser() {
  const { auth } = await tisaFirebaseInit();
  return new Promise(resolve => {
    const unsub = auth.onAuthStateChanged(u => { unsub(); resolve(u); });
  });
}

// ── SHARED DATA LOAD ──
window.tisaLoadUserData = async function() {
  const { db } = await tisaFirebaseInit();
  const u = await tisaGetUser();
  if (!u) return null;
  _user = u; _CU = u;
  window._CU = u;
  try {
    const snap = await _fs.getDoc(_fs.doc(db, 'users', u.uid));
    return snap.exists() ? snap.data() : {};
  } catch(e) {
    console.warn('[TISA] load error:', e);
    return {};
  }
};

window.tisaSaveUserData = async function(data) {
  if (!_CU || !_db) return;
  try {
    await _fs.setDoc(_fs.doc(_db, 'users', _CU.uid), data, { merge: true });
  } catch(e) {
    console.warn('[TISA] save error:', e);
  }
};

// ── AI (Gemini Flash — free tier) ──
const GEMINI_MODELS = [
  'gemini-1.5-flash',
  'gemini-1.5-flash-8b',
  'gemini-1.0-pro'
];

window.tisaAI = async function(prompt, systemPrompt = '', opts = {}) {
  // Try to get user's saved Gemini key first
  const savedKey = localStorage.getItem('tisa_gemini_key') || '';
  const apiKey = savedKey || 'AIzaSyDm34P9GTb2yGk7e4mI0_JSN4k7Z6J6A88'; // fallback to project key

  const maxTokens = opts.maxTokens || 2048;
  const temperature = opts.temperature ?? 0.7;

  for (const model of GEMINI_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const body = {
        contents: [{ parts: [{ text: prompt }], role: 'user' }],
        generationConfig: { maxOutputTokens: maxTokens, temperature },
        ...(systemPrompt ? { systemInstruction: { parts: [{ text: systemPrompt }] } } : {})
      };
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 30000);
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (resp.status === 429) continue; // rate limit, try next model
      if (!resp.ok) {
        const er = await resp.json().catch(() => ({}));
        throw new Error(er.error?.message || resp.statusText);
      }
      const d = await resp.json();
      const text = d.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (!text && model !== GEMINI_MODELS[GEMINI_MODELS.length - 1]) continue;
      return text.trim();
    } catch(e) {
      if (e.name === 'AbortError') throw new Error('Request timed out');
      if (model === GEMINI_MODELS[GEMINI_MODELS.length - 1]) throw e;
    }
  }
  throw new Error('All AI models unavailable');
};

// Parse JSON from AI response (strips markdown fences)
window.tisaAIJson = async function(prompt, systemPrompt = '', opts = {}) {
  const raw = await window.tisaAI(prompt, systemPrompt, { ...opts, temperature: 0.3 });
  const cleaned = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  return JSON.parse(cleaned);
};

// ── TOAST ──
window.toast = function(msg, duration = 3000) {
  let el = document.getElementById('tisa-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'tisa-toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), duration);
};

// ── ESCAPE ──
window._esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

// ── THEME ──
window.tisaTheme = {
  themes: ['light','dark','sakura','ocean','midnight','oled'],
  get: () => localStorage.getItem('tisa_theme') || 'light',
  set(t) {
    localStorage.setItem('tisa_theme', t);
    document.documentElement.setAttribute('data-theme', t);
    // Load Google Fonts for theme
    const fonts = {
      light: 'Nunito:wght@400;600;700;800;900&family=Playfair+Display:wght@400;700',
      dark: 'DM+Sans:wght@400;500;700;800;900&family=Cormorant+Garamond:wght@400;700',
      sakura: 'Raleway:wght@400;600;700;800;900&family=Lora:wght@400;700',
      ocean: 'DM+Sans:wght@400;500;700;800&family=Josefin+Sans:wght@400;700',
      midnight: 'DM+Sans:wght@400;500;700;800&family=Cormorant+Garamond:wght@400;700',
      oled: 'DM+Sans:wght@400;500;700;800&family=Cormorant+Garamond:wght@400;700',
    };
    if (fonts[t]) {
      const link = document.getElementById('tisa-font-link') || (() => {
        const l = document.createElement('link');
        l.id = 'tisa-font-link'; l.rel = 'stylesheet';
        document.head.appendChild(l); return l;
      })();
      link.href = `https://fonts.googleapis.com/css2?family=${fonts[t]}&display=swap`;
    }
  },
  init() { this.set(this.get()); }
};

// ── FORMAT HELPERS ──
window.fmtSecs = s => {
  s = Math.floor(s || 0);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
};
window.fmtDate = ts => new Date(ts).toLocaleDateString('en-IN', { weekday:'short', day:'numeric', month:'short', year:'numeric' });
window.today = () => new Date().toISOString().slice(0, 10);
window.pad = n => String(n).padStart(2, '0');

// ── MOBILE DETECT ──
window.isMobile = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth < 768;

// ── REQUIRE AUTH (redirect to main app if not logged in) ──
window.requireAuth = async function(onUser, onNoUser) {
  await tisaFirebaseInit();
  const u = await tisaGetUser();
  if (u) {
    _user = u; _CU = u; window._CU = u;
    if (onUser) onUser(u);
  } else {
    if (onNoUser) onNoUser();
    else { toast('Please sign in first'); setTimeout(() => { window.location.href = '../index.html'; }, 1500); }
  }
  return u;
};

// ── PWA INSTALL PROMPT ──
let _installPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  _installPrompt = e;
  document.dispatchEvent(new Event('tisa:installable'));
});
window.tisaInstall = async function() {
  if (!_installPrompt) { toast('Already installed or not supported'); return; }
  _installPrompt.prompt();
  const { outcome } = await _installPrompt.userChoice;
  _installPrompt = null;
  return outcome === 'accepted';
};

// ── HAPTIC ──
window.haptic = (type = 'light') => {
  if (!navigator.vibrate) return;
  const patterns = { light: [10], medium: [20], heavy: [40], success: [10, 50, 10] };
  navigator.vibrate(patterns[type] || [10]);
};

// ── INIT THEME ON LOAD ──
document.addEventListener('DOMContentLoaded', () => {
  window.tisaTheme.init();
});
