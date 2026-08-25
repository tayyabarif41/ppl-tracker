import { initializeApp } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  onAuthStateChanged, signOut, setPersistence, browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDgbRFI8jpe15GV_PSN7KuZJ_ABjEQoxgI",
  authDomain: "rebuild-556b6.firebaseapp.com",
  projectId: "rebuild-556b6",
  storageBucket: "rebuild-556b6.firebasestorage.app",
  messagingSenderId: "121360180656",
  appId: "1:121360180656:web:ba28cafed0562406bee275",
  measurementId: "G-SKBBF3C9L0"
};

const auth = getAuth(initializeApp(firebaseConfig));
const db = getFirestore();
let currentUid = null;
let sessionId = null;
let stopSessionListener = null;

const AUTH_ERROR_MESSAGES = {
  'auth/invalid-email': 'That email address doesn\'t look right.',
  'auth/missing-password': 'Enter a password.',
  'auth/weak-password': 'Password needs to be at least 6 characters.',
  'auth/email-already-in-use': 'An account already exists for that email — try Sign In instead.',
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/wrong-password': 'Incorrect email or password.',
  'auth/user-not-found': 'No account found for that email — try Create Account instead.',
  'auth/too-many-requests': 'Too many attempts. Wait a bit and try again.',
  'auth/network-request-failed': 'Network error — check your connection and try again.'
};

function readableError(error){
  return AUTH_ERROR_MESSAGES[error.code] || (error.message || 'Something went wrong.').replace('Firebase: ','').replace(/\s*\([^)]*\)\.?$/, '');
}
function setAppError(text){
  const error = document.getElementById('app-error');
  error.textContent = text || '';
  error.classList.toggle('visible', !!text);
}
function finishStartup(){document.getElementById('startup-overlay').classList.add('hidden');}
function setAuthMsg(text, isOk){
  const msg = document.getElementById('auth-msg');
  msg.textContent = text || '';
  msg.classList.toggle('ok', !!isOk);
}
function setBtnLoading(btnId, isLoading){
  document.getElementById(btnId).classList.toggle('loading', isLoading);
  document.getElementById('btn-create').disabled = isLoading;
  document.getElementById('btn-signin').disabled = isLoading;
}
function readAuthInputs(){
  const email = document.getElementById('auth-email').value.trim();
  const pw = document.getElementById('auth-password').value;
  if(!email || !pw){setAuthMsg('Enter both email and password.', false); return null;}
  return {email, pw};
}
async function revealApp(user){
  currentUid = user.uid;
  sessionId = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
  await setDoc(doc(db, 'sessions', currentUid), {sessionId, updatedAt: new Date().toISOString()});
  stopSessionListener?.();
  stopSessionListener = onSnapshot(doc(db, 'sessions', currentUid), async (snap) => {
    if(snap.exists() && snap.data().sessionId !== sessionId){
      setAuthMsg('This account was opened on another device.', false);
      await signOut(auth);
    }
  }, (error) => setAppError('Your session could not be monitored. ' + readableError(error)));
  document.getElementById('auth-overlay').classList.add('hidden');
  document.getElementById('app-root').classList.remove('app-hidden');
  await loadLog();
}
window.handleCreate = async function(){
  const creds = readAuthInputs(); if(!creds) return;
  setAuthMsg('', false); setBtnLoading('btn-create', true);
  try{await revealApp((await createUserWithEmailAndPassword(auth, creds.email, creds.pw)).user);}
  catch(error){setAuthMsg(readableError(error), false);}
  finally{setBtnLoading('btn-create', false);}
};
window.handleSignIn = async function(){
  const creds = readAuthInputs(); if(!creds) return;
  setAuthMsg('', false); setBtnLoading('btn-signin', true);
  try{await revealApp((await signInWithEmailAndPassword(auth, creds.email, creds.pw)).user);}
  catch(error){setAuthMsg(readableError(error), false);}
  finally{setBtnLoading('btn-signin', false);}
};
window.handleSignOut = async function(){
  try{await signOut(auth);}
  catch(error){setAppError('Could not sign out. ' + readableError(error));}
};
onAuthStateChanged(auth, async (user) => {
  const overlay = document.getElementById('auth-overlay');
  const root = document.getElementById('app-root');
  try{
    if(user && root.classList.contains('app-hidden')) await revealApp(user);
    else if(!user){
      stopSessionListener?.(); stopSessionListener = null;
      currentUid = null; sessionId = null;
      overlay.classList.remove('hidden'); root.classList.add('app-hidden');
    }
  }catch(error){
    root.classList.add('app-hidden'); overlay.classList.remove('hidden');
    setAuthMsg('Could not open your account. ' + readableError(error), false);
  }finally{finishStartup();}
});
setPersistence(auth, browserLocalPersistence).catch((error) => {
  setAuthMsg('Session storage is unavailable in this browser. ' + readableError(error), false);
  finishStartup();
});

const DAY_TYPES = ['push','pull','legs','push','pull'];
const WEEKS = 26;
function toKey(date){return date.toISOString().slice(0,10);}
function fmtShort(date){return date.toLocaleDateString('en-US',{month:'short',day:'numeric'});}
function getStartMonday(){
  const now = new Date();
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = date.getDay();
  date.setDate(date.getDate() + (day === 0 ? -6 : 1 - day));
  return date;
}
const startMonday = getStartMonday();
const todayKey = toKey(new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()));
const weeks = [];
for(let weekIndex = 0; weekIndex < WEEKS; weekIndex++){
  const monday = new Date(startMonday); monday.setDate(monday.getDate() + weekIndex * 7);
  const days = [];
  for(let dayIndex = 0; dayIndex < 5; dayIndex++){
    const date = new Date(monday); date.setDate(date.getDate() + dayIndex);
    days.push({date, key:toKey(date), kind:DAY_TYPES[dayIndex]});
  }
  weeks.push({num:weekIndex + 1, monday, days});
}
let logData = {};
function logDocRef(){return doc(db, 'logs', currentUid);}
async function loadLog(){
  try{const snap = await getDoc(logDocRef()); logData = snap.exists() ? (snap.data().entries || {}) : {};}
  catch(error){console.error('Could not load log', error); logData = {}; setAppError('Your workout log could not be loaded. ' + readableError(error));}
  render();
}
async function saveLog(){
  try{await setDoc(logDocRef(), {entries:logData, updatedAt:new Date().toISOString()});}
  catch(error){console.error('Could not save log', error); setAppError('Your change could not be saved. ' + readableError(error));}
}
function toggleDay(key){
  if(logData[key]) delete logData[key]; else logData[key] = true;
  render(); saveLog();
}
function render(){
  const list = document.getElementById('log-list'); list.innerHTML = '';
  const currentWeekIdx = weeks.findIndex(week => week.days.some(day => day.key === todayKey));
  weeks.forEach((week, weekIndex) => {
    const row = document.createElement('div'); row.className = 'log-row' + (weekIndex === currentWeekIdx ? ' current-week' : '');
    const label = document.createElement('div'); label.className = 'wk-label';
    label.innerHTML = '<b>Week ' + week.num + '</b>' + fmtShort(week.monday) + '–' + fmtShort(week.days[4].date); row.appendChild(label);
    week.days.forEach(day => {
      const cell = document.createElement('div'); cell.className = 'plate-cell';
      const plate = document.createElement('div');
      plate.className = 'plate' + (logData[day.key] ? ' done' : '') + (day.key === todayKey ? ' today' : '');
      plate.setAttribute('data-k', day.kind); plate.title = day.kind.charAt(0).toUpperCase() + day.kind.slice(1) + ' — ' + fmtShort(day.date); plate.onclick = () => toggleDay(day.key);
      cell.appendChild(plate); row.appendChild(cell);
    });
    list.appendChild(row);
  });
  if(currentWeekIdx > 0 && !render._scrolled){
    render._scrolled = true;
    requestAnimationFrame(() => {const rows = list.querySelectorAll('.log-row'); if(rows[currentWeekIdx]) rows[currentWeekIdx].scrollIntoView({block:'center'});});
  }
  const total = Object.keys(logData).length;
  document.getElementById('stat-total').textContent = total;
  document.getElementById('stat-pct').textContent = Math.round((total / (WEEKS * 5)) * 100) + '%';
  document.getElementById('stat-streak').textContent = computeStreak();
}
function computeStreak(){
  const allDays = weeks.flatMap(week => week.days).filter(day => day.date <= new Date());
  let streak = 0;
  for(let index = allDays.length - 1; index >= 0; index--){if(logData[allDays[index].key]) streak++; else break;}
  return streak;
}
window.showTab = function(kind){
  document.querySelectorAll('.tab').forEach(tab => tab.classList.toggle('active', tab.dataset.k === kind));
  document.querySelectorAll('.day-panel').forEach(panel => panel.classList.toggle('active', panel.id === 'panel-' + kind));
};
