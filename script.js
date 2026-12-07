// ==========================================
// KONFIGURASI & INISIALISASI FIREBASE
// ==========================================
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

if (typeof firebase !== 'undefined' && !firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const auth = typeof firebase !== 'undefined' ? firebase.auth() : null;
const db = typeof firebase !== 'undefined' ? firebase.firestore() : null;

// ==========================================
// REGISTRASI SERVICE WORKER & PWA INSTALLER
// ==========================================
let deferredPrompt;

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then((reg) => console.log('Service Worker terdaftar:', reg.scope))
      .catch((err) => console.error('Gagal mendaftarkan Service Worker:', err));
  });
}

function createInstallButton() {
  if (document.getElementById('pwa-install-btn')) return;

  const btn = document.createElement('button');
  btn.id = 'pwa-install-btn';
  btn.innerHTML = '📲 Install Aplikasi';
  Object.assign(btn.style, {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    zIndex: '9999',
    padding: '12px 18px',
    backgroundColor: '#2563eb',
    color: '#ffffff',
    border: 'none',
    borderRadius: '50px',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
    fontWeight: '600',
    fontSize: '14px',
    cursor: 'pointer',
    display: 'none',
    alignItems: 'center',
    gap: '8px',
    transition: 'transform 0.2s ease, background-color 0.2s ease'
  });

  btn.addEventListener('mouseenter', () => {
    btn.style.backgroundColor = '#1d4ed8';
    btn.style.transform = 'scale(1.05)';
  });

  btn.addEventListener('mouseleave', () => {
    btn.style.backgroundColor = '#2563eb';
    btn.style.transform = 'scale(1)';
  });

  btn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      btn.style.display = 'none';
    }
    deferredPrompt = null;
  });

  document.body.appendChild(btn);
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  createInstallButton();
  const btn = document.getElementById('pwa-install-btn');
  if (btn) btn.style.display = 'flex';
});

window.addEventListener('appinstalled', () => {
  const btn = document.getElementById('pwa-install-btn');
  if (btn) btn.style.display = 'none';
  deferredPrompt = null;
});

// ==========================================
// DATA & STATE APLIKASI KELAS X TE 1
// ==========================================
const state = {
  user: null,
  role: 'siswa',
  siswa: [],
  kas: [],
  tugas: [],
  jadwal: {
    Senin: ['Upacara Bendera', 'Matematika', 'Dasar-Dasar Teknik Elektronika', 'Bahasa Indonesia'],
    Selasa: ['Pendidikan Agama', 'Bahasa Inggris', 'Dasar-Dasar Teknik Elektronika', 'Informatika'],
    Rabu: ['PJOK', 'IPAS', 'Sejarah', 'Seni Budaya'],
    Kamis: ['Dasar-Dasar Teknik Elektronika', 'Matematika', 'Bahasa Sunda', 'PPKn'],
    Jumat: ['Jumat Bersih / Rohani', 'Informatika', 'Bimbingan Konseling']
  },
  inventaris: [],
  absensi: [],
  saran: []
};

// ==========================================
// NAVIGASI TAB
// ==========================================
function switchTab(tabId) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
  const target = document.getElementById(tabId);
  if (target) target.classList.remove('hidden');

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.remove('active');
    if (btn.dataset.target === tabId) btn.classList.add('active');
  });
}

// ==========================================
// AUTENTIKASI
// ==========================================
function loginUser(email, password) {
  if (!auth) return alert('Firebase belum terhubung.');
  auth.signInWithEmailAndPassword(email, password)
    .then(() => console.log('Login berhasil'))
    .catch(err => alert('Login gagal: ' + err.message));
}

function logoutUser() {
  if (!auth) return;
  auth.signOut().then(() => console.log('Logout berhasil'));
}

if (auth) {
  auth.onAuthStateChanged(user => {
    state.user = user;
    updateAuthUI();
    if (user) loadAllData();
  });
}

function updateAuthUI() {
  const loginSection = document.getElementById('login-section');
  const appSection = document.getElementById('app-section');
  if (loginSection && appSection) {
    if (state.user) {
      loginSection.classList.add('hidden');
      appSection.classList.remove('hidden');
    } else {
      loginSection.classList.remove('hidden');
      appSection.classList.add('hidden');
    }
  }
}

// ==========================================
// FIRESTORE CRUD OPERATIONS
// ==========================================
function loadAllData() {
  if (!db) return;

  db.collection('kas').orderBy('tanggal', 'desc').onSnapshot(snap => {
    state.kas = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    renderKas();
  });

  db.collection('tugas').orderBy('deadline', 'asc').onSnapshot(snap => {
    state.tugas = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    renderTugas();
  });

  db.collection('inventaris').onSnapshot(snap => {
    state.inventaris = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    renderInventaris();
  });

  db.collection('saran').orderBy('createdAt', 'desc').onSnapshot(snap => {
    state.saran = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    renderSaran();
  });
}

// ==========================================
// MODUL KAS KELAS
// ==========================================
function tambahKas(keterangan, jumlah, tipe) {
  if (!db) return;
  db.collection('kas').add({
    keterangan,
    jumlah: Number(jumlah),
    tipe,
    tanggal: new Date().toISOString().split('T')[0]
  });
}

function renderKas() {
  const listEl = document.getElementById('kas-list');
  const saldoEl = document.getElementById('total-saldo');
  if (!listEl) return;

  let saldo = 0;
  listEl.innerHTML = '';

  state.kas.forEach(item => {
    saldo += item.tipe === 'masuk' ? item.jumlah : -item.jumlah;
    const li = document.createElement('li');
    li.className = 'flex justify-between p-2 border-b';
    li.innerHTML = `
      <span>${item.tanggal} - ${item.keterangan}</span>
      <span class="${item.tipe === 'masuk' ? 'text-green-600' : 'text-red-600'} font-bold">
        ${item.tipe === 'masuk' ? '+' : '-'} Rp ${item.jumlah.toLocaleString('id-ID')}
      </span>
    `;
    listEl.appendChild(li);
  });

  if (saldoEl) saldoEl.textContent = 'Rp ' + saldo.toLocaleString('id-ID');
}

// ==========================================
// MODUL JADWAL PELAJARAN
// ==========================================
function renderJadwal() {
  const container = document.getElementById('jadwal-container');
  if (!container) return;
  container.innerHTML = '';

  Object.entries(state.jadwal).forEach(([hari, mapelList]) => {
    const card = document.createElement('div');
    card.className = 'p-4 border rounded shadow-sm mb-3';
    card.innerHTML = `
      <h3 class="font-bold text-lg mb-2">${hari}</h3>
      <ul class="list-disc pl-5">
        ${mapelList.map(m => `<li>${m}</li>`).join('')}
      </ul>
    `;
    container.appendChild(card);
  });
}

// ==========================================
// MODUL TUGAS & PR
// ==========================================
function tambahTugas(mapel, deskripsi, deadline) {
  if (!db) return;
  db.collection('tugas').add({ mapel, deskripsi, deadline, selesai: false });
}

function renderTugas() {
  const listEl = document.getElementById('tugas-list');
  if (!listEl) return;
  listEl.innerHTML = '';

  state.tugas.forEach(t => {
    const div = document.createElement('div');
    div.className = 'p-3 border rounded mb-2 flex justify-between items-center';
    div.innerHTML = `
      <div>
        <span class="font-bold">${t.mapel}</span>: ${t.deskripsi}
        <div class="text-xs text-gray-500">Deadline: ${t.deadline}</div>
      </div>
      <button onclick="hapusTugas('${t.id}')" class="text-red-500 text-sm">Hapus</button>
    `;
    listEl.appendChild(div);
  });
}

function hapusTugas(id) {
  if (db) db.collection('tugas').doc(id).delete();
}

// ==========================================
// MODUL KALKULATOR ELEKTRONIKA (OHM & RESISTOR)
// ==========================================
function hitungHukumOhm(v, i, r) {
  v = parseFloat(v);
  i = parseFloat(i);
  r = parseFloat(r);

  if (isNaN(v) && !isNaN(i) && !isNaN(r)) return { V: i * r, I: i, R: r };
  if (isNaN(i) && !isNaN(v) && !isNaN(r) && r !== 0) return { V: v, I: v / r, R: r };
  if (isNaN(r) && !isNaN(v) && !isNaN(i) && i !== 0) return { V: v, I: i, R: v / i };
  return null;
}

function hitungResistor4Gelang(g1, g2, pengali, toleransi) {
  const nilai = ((Number(g1) * 10) + Number(g2)) * Number(pengali);
  let formatNilai = nilai + ' Ω';
  if (nilai >= 1000000) formatNilai = (nilai / 1000000) + ' MΩ';
  else if (nilai >= 1000) formatNilai = (nilai / 1000) + ' kΩ';
  return `${formatNilai} ±${toleransi}%`;
}

// ==========================================
// MODUL INVENTARIS & ALAT PRAKTIK
// ==========================================
function tambahInventaris(namaAlat, jumlah, kondisi) {
  if (!db) return;
  db.collection('inventaris').add({ namaAlat, jumlah: Number(jumlah), kondisi });
}

function renderInventaris() {
  const listEl = document.getElementById('inventaris-list');
  if (!listEl) return;
  listEl.innerHTML = '';

  state.inventaris.forEach(item => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="border p-2">${item.namaAlat}</td>
      <td class="border p-2">${item.jumlah}</td>
      <td class="border p-2">${item.kondisi}</td>
    `;
    listEl.appendChild(tr);
  });
}

// ==========================================
// MODUL ABSENSI HARIAN
// ==========================================
function simpanAbsensi(tanggal, daftarHadir) {
  if (!db) return;
  db.collection('absensi').doc(tanggal).set({
    tanggal,
    daftarHadir,
    updatedAt: new Date().toISOString()
  });
}

// ==========================================
// MODUL PEMBAGIAN KELOMPOK ACAK
// ==========================================
function acakKelompok(namaSiswaArray, jumlahKelompok) {
  const shuffled = [...namaSiswaArray].sort(() => Math.random() - 0.5);
  const hasil = Array.from({ length: jumlahKelompok }, () => []);
  shuffled.forEach((nama, idx) => {
    hasil[idx % jumlahKelompok].push(nama);
  });
  return hasil;
}

// ==========================================
// MODUL KOTAK SARAN ANONIM
// ==========================================
function kirimSaran(pesan) {
  if (!db || !pesan.trim()) return;
  db.collection('saran').add({
    pesan: pesan.trim(),
    createdAt: new Date().toISOString()
  });
}

function renderSaran() {
  const listEl = document.getElementById('saran-list');
  if (!listEl) return;
  listEl.innerHTML = '';

  state.saran.forEach(s => {
    const li = document.createElement('li');
    li.className = 'p-2 border-b text-sm';
    li.textContent = s.pesan;
    listEl.appendChild(li);
  });
}

// ==========================================
// INISIALISASI SAAT DOM SIAP
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  renderJadwal();
});
