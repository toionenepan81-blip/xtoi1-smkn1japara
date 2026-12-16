// --- MULAI KODE DEBUG CONSOLE DI LAYAR HP ---
(function() {
    const debugDiv = document.createElement('div');
    debugDiv.style.cssText = 'position:fixed; bottom:0; left:0; width:100%; height:160px; background:rgba(0,0,0,0.92); color:#00ff00; font-family:monospace; font-size:11px; overflow-y:auto; z-index:999999; padding:8px; border-top:2px solid #ff0000; pointer-events:auto;';
    debugDiv.innerHTML = '<div style="color:#ffff00; font-weight:bold;">📱 CONSOLE DEBUG AKTIF (Klik untuk tutup)</div>';
    document.body.appendChild(debugDiv);

    let isOpen = true;
    debugDiv.addEventListener('click', () => {
        isOpen = !isOpen;
        debugDiv.style.height = isOpen ? '160px' : '30px';
    });

    const originalLog = console.log;
    const originalError = console.error;
    
    console.log = function(...args) {
        originalLog.apply(console, args);
        if(isOpen) {
            debugDiv.innerHTML += '<div>📝 ' + args.join(' ') + '</div>';
            debugDiv.scrollTop = debugDiv.scrollHeight;
        }
    };
    
    console.error = function(...args) {
        originalError.apply(console, args);
        if(isOpen) {
            debugDiv.innerHTML += '<div style="color:#ff4444;">❌ ERROR: ' + args.join(' ') + '</div>';
            debugDiv.scrollTop = debugDiv.scrollHeight;
        }
    };

    window.onerror = function(msg, url, line) {
        console.error(msg + ' (Baris: ' + line + ')');
        return true;
    };
})();
// --- SELESAI KODE DEBUG ---
document.addEventListener('DOMContentLoaded', function() {
    window.PORTAL_XTE1_VERSION = 'v8.1';
    console.log('Portal X TE 1 v8.1 aktif');

    // =========================================================================
    // KONFIGURASI DATABASE ONLINE (FIREBASE REALTIME DATABASE) & AUTHENTICATION
    // =========================================================================
    const FIREBASE_DB_URL = 'https://web-xte1-default-rtdb.firebaseio.com';
    const FIREBASE_API_KEY = 'AIzaSyAXURScWjUXx_e_No5qjG9rSSOZGHshmKE';
    const WORKER_TELEGRAM_URL = 'https://we-xte1.kaysarandi14.workers.dev/';

    // =========================================================================
    // FUNGSI HELPER FIREBASE AUTHENTICATION & REALTIME DATABASE
    // =========================================================================
    function getAuthToken() {
        return sessionStorage.getItem('fb_id_token') || '';
    }

    // Status peran (dideklarasikan di atas agar bisa dipakai semua fitur)
    let isAdmin = sessionStorage.getItem('admin_xte1') === 'true' && !!getAuthToken();
    let isSekretaris = sessionStorage.getItem('sekretaris_xte1') === 'true' && !!getAuthToken();
    const circuitCanvases = [];

    // Override window.alert tunggal (Pop-up Modern + Banner Admin otomatis)
    window.alert = function(pesan) {
        const overlay = document.getElementById('customAlertOverlay');
        const iconEl = document.getElementById('customAlertIcon');
        const titleEl = document.getElementById('customAlertTitle');
        const msgEl = document.getElementById('customAlertMessage');
        const btnEl = document.getElementById('customAlertBtn');

        const teks = String(pesan);
        const teksLower = teks.toLowerCase();

        if (teksLower.includes('pengurus') || teksLower.includes('admin aktif') || teksLower.includes('sekretaris aktif')) {
            const banner = document.getElementById('adminStatusBanner');
            if (banner) banner.style.display = 'flex';
        }

        if (!overlay) {
            console.log('Alert:', teks);
            return;
        }

        if (teksLower.includes('berhasil') || teksLower.includes('aktif') || teksLower.includes('selamat') || teksLower.includes('sukses')) {
            iconEl.innerText = '✅';
            titleEl.innerText = 'Akses Berhasil';
            titleEl.style.color = '#10b981';
        } else if (teksLower.includes('gagal') || teksLower.includes('salah') || teksLower.includes('error') || teksLower.includes('kosong') || teksLower.includes('⚠️') || teksLower.includes('ditolak')) {
            iconEl.innerText = '⚠️';
            titleEl.innerText = 'Perhatian';
            titleEl.style.color = '#ef4444';
        } else {
            iconEl.innerText = '⚡';
            titleEl.innerText = 'Info Portal X TE 1';
            titleEl.style.color = '#00d2ff';
        }

        msgEl.innerText = teks;
        overlay.style.display = 'flex';

        btnEl.onclick = function() {
            overlay.style.display = 'none';
        };

        overlay.onclick = function(e) {
            if (e.target === overlay) {
                overlay.style.display = 'none';
            }
        };
    };

    async function refreshFirebaseToken() {
        const refreshToken = sessionStorage.getItem('fb_refresh_token');
        if (!refreshToken || !FIREBASE_API_KEY || FIREBASE_API_KEY.includes('ISI_WEB_API_KEY')) return null;

        const res = await fetch(`https://securetoken.googleapis.com/v1/token?key=${FIREBASE_API_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refreshToken)}`
        });
        const data = await res.json();
        if (res.ok && data.id_token) {
            sessionStorage.setItem('fb_id_token', data.id_token);
            sessionStorage.setItem('fb_refresh_token', data.refresh_token);
            return data.id_token;
        }
        return null;
    }

    async function loginFirebaseAuth(email, password) {
        if (!FIREBASE_API_KEY || FIREBASE_API_KEY.includes('ISI_WEB_API_KEY')) {
            throw new Error('Web API Key Firebase belum diisi di script.js!');
        }
        const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: email,
                password: password,
                returnSecureToken: true
            })
        });
        const data = await res.json();
        if (!res.ok) {
            const msg = data.error && data.error.message ? data.error.message : 'Login gagal';
            if (msg.includes('INVALID_LOGIN_CREDENTIALS') || msg.includes('INVALID_PASSWORD') || msg.includes('EMAIL_NOT_FOUND')) {
                throw new Error('Email atau Password pengurus salah!');
            }
            throw new Error(msg);
        }
        sessionStorage.setItem('fb_id_token', data.idToken);
        sessionStorage.setItem('fb_refresh_token', data.refreshToken);
        return data;
    }

    async function fbRequest(path, options = {}, requireAuth = false) {
        let token = getAuthToken();
        if (requireAuth && !token) {
            throw new Error('Sesi pengurus tidak valid. Silakan login ulang!');
        }

        const buildUrl = (t) => `${FIREBASE_DB_URL}/${path}.json${t ? '?auth=' + encodeURIComponent(t) : ''}`;
        let res = await fetch(buildUrl(requireAuth ? token : ''), options);

        if (res.status === 401 && requireAuth) {
            const newToken = await refreshFirebaseToken();
            if (newToken) {
                res = await fetch(buildUrl(newToken), options);
            }
        }

        if (!res.ok) {
            if (res.status === 401 || res.status === 403) {
                throw new Error('Akses ditolak oleh server (Permission Denied). Pastikan Anda login sebagai pengurus!');
            }
            throw new Error('Gagal memproses data di Firebase (' + res.status + ')');
        }
        return await res.json();
    }

    async function fbGet(path) {
        return await fbRequest(path, { method: 'GET' }, false);
    }

    async function fbPost(path, data, requireAuth = true) {
        return await fbRequest(path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }, requireAuth);
    }

    async function fbPut(path, data, requireAuth = true) {
        return await fbRequest(path, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }, requireAuth);
    }

    async function fbDelete(path, requireAuth = true) {
        return await fbRequest(path, { method: 'DELETE' }, requireAuth);
    }

    // 1. DATA 35 SISWA X TE 1 SMKN 1 JAPARA
    const daftarSiswa = [
        ["01","262725254","A'IM IBROHIM","L"], ["02","262725255","ABDUL RONI SIHABUDIN","L"],
        ["03","262725256","ADELIA PUTRI FEBRIANI","P"], ["04","262725257","ALIF ALIYUDIN","L"],
        ["05","262725258","AZKIYA SAHRUL FITRIYAH","P"], ["06","262725259","DAVID DWI BAGASKARA","L"],
        ["07","262725260","FAIZAL AL-FARIZI","L"], ["08","262725261","FIXRI MAULANA","L"],
        ["09","262725262","HAIKAL KEANU PUTRA IRAWAN","L"], ["10","262725263","JESSIKA AULIA EPINA","P"],
        ["11","262725264","JIAN NUR 'ALIF","L"], ["12","262725265","KAKA PRATAMA SAPUTRA","L"],
        ["13","262725266","KAYSA AZHAR RANDI","L"], ["14","262725267","LINTANG WIDIYANSYAH","L"],
        ["15","262725268","LUIS VIDIK NURKHALIK","L"], ["16","262725269","MAMUR JAYA HARTONO","L"],
        ["17","262725270","MUHAMAD ALDO PERNANDO","L"], ["18","262725271","MUHAMAD ARDIANSYAHBANA","L"],
        ["19","262725272","MUHAMAD FADILLAH NURIZKI","L"], ["20","262725273","MUHAMAD FIRLI","L"],
        ["21","262725274","MUHAMAD RAFA ALFARIZI","L"], ["22","262725275","MUHAMAD RAMADANI","L"],
        ["23","262725276","MUHAMAD ZIBRIL","L"], ["24","262725277","MUHAMMAD AIDIL FITRA ALFACHRIZA","L"],
        ["25","262725279","NADIEN SULISTIA","P"], ["26","262725280","NAZILA ZAHER SAPUTRA","L"],
        ["27","262725281","NAZRIL NOVIANA PUTRA","L"], ["28","262725282","PIKRI SEPTIAN","L"],
        ["29","262725283","RADITIA PUTRA","L"], ["30","262725284","RAHMAT HIDAYAT","L"],
        ["31","262725285","RAMADAN","L"], ["32","262725286","REFAN","L"],
        ["33","262725287","TUBAGUS JAYA RASPATI","L"], ["34","262725288","WISNU PANJI DINATA","L"],
        ["35","262725289","YAFI ZUBAIR ADITYA","L"]
    ];

    const biodataSiswaPdf = {
        "262725254": {"nisn": "0108565837", "ttl": "Kuningan, 12 September 2010", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "1", "noTelp": "", "sekolahAsal": "MTsS NURUL HUDA TIMBANG", "tanggalDiterima": "13 Juli 2026", "ayah": "CASTA ADIPRATAMA", "ibu": "Euis Trisnawati"},
        "262725255": {"nisn": "0105125504", "ttl": "Cirebon, 20 September 2010", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "3", "noTelp": "", "sekolahAsal": "SMP NEGERI 1 SEDONG", "tanggalDiterima": "13 Juli 2026", "ayah": "Abdul Rozi", "ibu": "Iin Ruinah"},
        "262725256": {"nisn": "0113054482", "ttl": "MAGELANG, 17 Februari 2011", "jk": "Perempuan", "agama": "Islam", "anakKe": "1", "noTelp": "", "sekolahAsal": "SMP NEGERI 1 JALAKSANA", "tanggalDiterima": "13 Juli 2026", "ayah": "DIDI MULYADI", "ibu": "SURYANI"},
        "262725257": {"nisn": "0104850779", "ttl": "Kuningan, 01 Oktober 2010", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "3", "noTelp": "083180137830", "sekolahAsal": "SMP NEGERI 1 JAPARA", "tanggalDiterima": "01 Juli 2026", "ayah": "Jumali", "ibu": "Yeti"},
        "262725258": {"nisn": "3106446405", "ttl": "KUNINGAN, 08 Agustus 2010", "jk": "Perempuan", "agama": "Islam", "anakKe": "2", "noTelp": "", "sekolahAsal": "SMP NEGERI 1 JALAKSANA", "tanggalDiterima": "13 Juli 2026", "ayah": "DIRJA", "ibu": "EEN SUHAENI"},
        "262725259": {"nisn": "3103134225", "ttl": "KUNINGAN, 29 Oktober 2010", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "2", "noTelp": "085860036680", "sekolahAsal": "SMP NEGERI 1 JAPARA", "tanggalDiterima": "01 Juli 2026", "ayah": "OHIM ABDUROHIM", "ibu": "IKA RISKAWATI"},
        "262725260": {"nisn": "0107476241", "ttl": "KUNINGAN, 19 Juli 2010", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "1", "noTelp": "", "sekolahAsal": "MTsN 7 Kuningan", "tanggalDiterima": "15 Juli 2026", "ayah": "ANIS SUDIANA", "ibu": "EUIS LISNAWATI"},
        "262725261": {"nisn": "0119661088", "ttl": "Kuningan, 08 Januari 2011", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "2", "noTelp": "085810899939", "sekolahAsal": "SMP NEGERI 1 JAPARA", "tanggalDiterima": "27 Agustus 2026", "ayah": "Gopur", "ibu": "Yani"},
        "262725262": {"nisn": "3119437232", "ttl": "Tangerang, 02 April 2011", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "2", "noTelp": "0885794727517", "sekolahAsal": "SMP NEGERI 1 JAPARA", "tanggalDiterima": "01 Juli 2026", "ayah": "Candra Irawan", "ibu": "FERA KURNIAWATI"},
        "262725263": {"nisn": "0115415080", "ttl": "Kuningan, 21 Januari 2011", "jk": "Perempuan", "agama": "Islam", "anakKe": "1", "noTelp": "", "sekolahAsal": "MTsN 10 Kuningan", "tanggalDiterima": "15 Juli 2026", "ayah": "ERWIN NOVIANTONI", "ibu": "Putri Kuaman NIngsih"},
        "262725264": {"nisn": "0111829984", "ttl": "KUNINGAN, 28 Januari 2011", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "1", "noTelp": "089636548274", "sekolahAsal": "SMP NEGERI 3 CILIMUS", "tanggalDiterima": "13 Juli 2026", "ayah": "SUHAMIDROJI", "ibu": "JUMINI"},
        "262725265": {"nisn": "0114435801", "ttl": "KUNINGAN, 13 November 2011", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "1", "noTelp": "085759759079", "sekolahAsal": "SMP NEGERI 2 JAPARA", "tanggalDiterima": "13 Juli 2026", "ayah": "DARSIM", "ibu": "SRI HATI"},
        "262725266": {"nisn": "0105061202", "ttl": "CIREBON, 14 November 2010", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "2", "noTelp": "082117344478", "sekolahAsal": "SMP NEGERI 3 CILIMUS", "tanggalDiterima": "01 Juli 2026", "ayah": "DAELIMI", "ibu": "SRI ANTINIWATI"},
        "262725267": {"nisn": "0114315478", "ttl": "Kota Cirebon, 26 Maret 2011", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "1", "noTelp": "", "sekolahAsal": "MTsS AL MUNTHOHIR", "tanggalDiterima": "13 Juli 2026", "ayah": "SARMIDI", "ibu": "Nur Amah"},
        "262725268": {"nisn": "0109140917", "ttl": "KUNINGAN, 09 Desember 2010", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "1", "noTelp": "082118924481", "sekolahAsal": "SMP NEGERI 1 JAPARA", "tanggalDiterima": "01 Juli 2026", "ayah": "SUHANI", "ibu": "KESIH"},
        "262725269": {"nisn": "0102495508", "ttl": "Cirebon, 03 Agustus 2010", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "3", "noTelp": "085793390500", "sekolahAsal": "SMP NEGERI 1 GREGED", "tanggalDiterima": "13 Juli 2026", "ayah": "MISKAM", "ibu": "ONAH SAONAH"},
        "262725270": {"nisn": "0109447826", "ttl": "KUNINGAN, 11 Oktober 2010", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "2", "noTelp": "083823168428", "sekolahAsal": "SMP NEGERI 1 JAPARA", "tanggalDiterima": "13 Juli 2026", "ayah": "SAID", "ibu": "KARMAH"},
        "262725271": {"nisn": "0109053166", "ttl": "KUNINGAN, 30 Juli 2010", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "3", "noTelp": "085797331721", "sekolahAsal": "SMP NEGERI 1 JAPARA", "tanggalDiterima": "01 Juli 2026", "ayah": "SOLEH", "ibu": "ELI NURLAELI"},
        "262725272": {"nisn": "0108162468", "ttl": "CIREBON, 10 November 2010", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "1", "noTelp": "", "sekolahAsal": "MTsS AL MA MUR", "tanggalDiterima": "15 Juli 2026", "ayah": "DAUD HARDADI", "ibu": "YATI JUMIYATI"},
        "262725273": {"nisn": "0116751989", "ttl": "Kuningan, 20 Juni 2011", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "2", "noTelp": "", "sekolahAsal": "MTsS PUI CILIMUS", "tanggalDiterima": "15 Juli 2026", "ayah": "Sudirman", "ibu": "Nurminah"},
        "262725274": {"nisn": "3111071929", "ttl": "CIREBON, 07 April 2011", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "3", "noTelp": "6285794955663", "sekolahAsal": "MTsS NURUL HUDA TIMBANG", "tanggalDiterima": "15 Juli 2026", "ayah": "SUKATMA", "ibu": "SARTINAH"},
        "262725275": {"nisn": "0104075058", "ttl": "KUNINGAN, 06 September 2010", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "2", "noTelp": "085150541791", "sekolahAsal": "SMP NEGERI 1 JAPARA", "tanggalDiterima": "13 Juli 2026", "ayah": "SUPANDI", "ibu": "SULIYAH"},
        "262725276": {"nisn": "0106290319", "ttl": "Cirebon, 29 Oktober 2010", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "4", "noTelp": "083801934633", "sekolahAsal": "SMP NEGERI 1 GREGED", "tanggalDiterima": "13 Juli 2026", "ayah": "DURAHIM", "ibu": "SAYATI"},
        "262725277": {"nisn": "0106890394", "ttl": "Kuningan, 03 September 2010", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "1", "noTelp": "081929716796", "sekolahAsal": "SMP ISLAM AINURRAFIQ", "tanggalDiterima": "01 Juli 2026", "ayah": "Nurjono", "ibu": "Siti Puji Yanti"},
        "262725279": {"nisn": "0105871666", "ttl": "KUNINGAN, 22 November 2010", "jk": "Perempuan", "agama": "Islam", "anakKe": "2", "noTelp": "", "sekolahAsal": "MTsS DARUSSALAM JAPARA", "tanggalDiterima": "15 Juli 2026", "ayah": "JUHANA", "ibu": "SUSIANAH"},
        "262725280": {"nisn": "0116571617", "ttl": "PALEMBANG, 18 September 2011", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "2", "noTelp": "", "sekolahAsal": "MTsS PUI CIWEDUS TIMBANG", "tanggalDiterima": "15 Juli 2026", "ayah": "SUDIRJO", "ibu": "SUMIATI"},
        "262725281": {"nisn": "0104059049", "ttl": "CIREBON, 08 November 2010", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "2", "noTelp": "6283167890331", "sekolahAsal": "MTsS AL MA MUR", "tanggalDiterima": "15 Juli 2026", "ayah": "NANA SURYANA", "ibu": "WATI SUSILAWATI"},
        "262725282": {"nisn": "3116255916", "ttl": "CIREBON, 15 September 2010", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "1", "noTelp": "6283184811823", "sekolahAsal": "MTsS PUI CIWEDUS TIMBANG", "tanggalDiterima": "15 Juli 2026", "ayah": "SUHENDI", "ibu": "KARNATI"},
        "262725283": {"nisn": "0115536998", "ttl": "KUNINGAN, 23 Juni 2011", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "1", "noTelp": "", "sekolahAsal": "MTsS Daarul Huffaazh Kuningan", "tanggalDiterima": "13 Juli 2026", "ayah": "Soleman", "ibu": "NUNUNG NURYAMAH"},
        "262725284": {"nisn": "0105756119", "ttl": "Cirebon, 05 November 2010", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "2", "noTelp": "087811084366", "sekolahAsal": "SMP IT MIFTAHUTTHOLIBIN", "tanggalDiterima": "13 Juli 2026", "ayah": "Masduki", "ibu": "Sukarti"},
        "262725285": {"nisn": "0105339167", "ttl": "Cirebon, 08 September 2010", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "4", "noTelp": "083879807978", "sekolahAsal": "SMP NEGERI 1 GREGED", "tanggalDiterima": "01 Juli 2026", "ayah": "AHMAD MUNIR", "ibu": "NASWI"},
        "262725286": {"nisn": "0113942314", "ttl": "Kuningan, 22 Juni 2011", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "2", "noTelp": "085523694639", "sekolahAsal": "SMP NEGERI 2 JAPARA", "tanggalDiterima": "13 Juli 2026", "ayah": "Maman", "ibu": "EPRIYANA"},
        "262725287": {"nisn": "0114271645", "ttl": "KUNINGAN, 29 Juni 2011", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "2", "noTelp": "083893311988", "sekolahAsal": "SMP NEGERI 2 MANDIRANCAN", "tanggalDiterima": "13 Juli 2026", "ayah": "YUSUP", "ibu": "IIN MASINAH"},
        "262725288": {"nisn": "0111110196", "ttl": "Kuningan, 08 Januari 2011", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "4", "noTelp": "085721208371", "sekolahAsal": "SMP NEGERI 1 CIGANDAMEKAR", "tanggalDiterima": "01 Juli 2026", "ayah": "Acim Diah Sunanta", "ibu": "SUPIYANAH"},
        "262725289": {"nisn": "0112770033", "ttl": "Cirebon, 25 Mei 2011", "jk": "Laki-Laki", "agama": "Islam", "anakKe": "2", "noTelp": "08814599249", "sekolahAsal": "SMPIT IBNU KHALDUN", "tanggalDiterima": "13 Juli 2026", "ayah": "YANTO ADITYA", "ibu": "YATI NURHAYATI"},
    ];

    const bodySiswa = document.getElementById('bodySiswa');
    if (bodySiswa) {
        bodySiswa.innerHTML = daftarSiswa.map(s => `
            <tr class="row-siswa-item" data-nis="${s[1]}" style="cursor: pointer;">
                <td>${s[0]}</td>
                <td>${s[1]}</td>
                <td><span class="clickable-name" style="font-weight: 600;">${s[2]}</span></td>
                <td>${s[3]}</td>
            </tr>
        `).join('');
    }

    // 2. DATA JADWAL PELAJARAN
    const jadwalPelajaran = {
        "Senin": ["Jam 1: UPACARA", "Jam 2-5: IKKA (Lab Informatika • Nurul Annisa S.)", "Jam 6-8: IPAS (Lab TOI 3 • Cindy Pebrisintya)", "Jam 9-10: DPKI (Lab TOI 3 • Cindy Pebrisintya)"],
        "Selasa": ["Jam 1-4: DPK (Lab TOI 3 • Nurul Annisa S.)", "Jam 5-7: PJOK (Lap. 2 • Nana Suarna)", "Jam 8-10: IPAS (Lab TOI 3 • Cindy Pebrisintya)"],
        "Rabu": ["Jam 1-2: DPKM (Lab TOI 3 • Irfan M. Aripin)", "Jam 3-6: IPAS (Lab TOI 3 • Cindy Pebrisintya)", "Jam 7-10: DPK (Lab TOI 1 • Nurul Annisa S.)"],
        "Kamis": ["Jam 1-5: DPK (Lab TOI 3 • Irfan Saktiansyah)", "Jam 6-10: DPK (Lab TOI 3 • Irfan Saktiansyah)"],
        "Jumat": ["Jam 1: BINTAL", "Jam 2-5: IKKA (Lab Informatika • Nurul Annisa S.)", "Jam 6-7: DPKE (Lab TOI 3 • Rini Djunaedi)"]
    };

    const gridPelajaran = document.getElementById('gridPelajaran');
    if (gridPelajaran) {
        gridPelajaran.innerHTML = Object.entries(jadwalPelajaran).map(([hari, list]) =>
            `<div class="jadwal-card"><h4>${hari}</h4><ul>${list.map(m => `<li>${m}</li>`).join('')}</ul></div>`
        ).join('');
    }

    // 3. MENU GARIS TIGA & PINDAH HALAMAN
    const tombolMenu = document.getElementById('mobileMenu');
    const daftarMenu = document.getElementById('navLinks');

    if (tombolMenu && daftarMenu) {
        tombolMenu.addEventListener('click', function() {
            daftarMenu.classList.toggle('active');
        });
    }

    function bukaHalaman(nama = 'home') {
        document.querySelectorAll('.page-view').forEach(p => p.classList.remove('active'));
        document.querySelectorAll('.nav-item').forEach(i => i.classList.toggle('active', i.getAttribute('data-page') === nama));
        const target = document.getElementById('page-' + nama);
        if (target) target.classList.add('active');
        if (daftarMenu) daftarMenu.classList.remove('active');
        window.scrollTo(0, 0);
        circuitCanvases.forEach(c => c.resize());
    }

    document.querySelectorAll('.nav-item, .nav-jump, .logo').forEach(el => {
        el.addEventListener('click', function(e) {
            e.preventDefault();
            if (this.classList.contains('logo')) {
                const isLoggedIn = !!sessionStorage.getItem('user_login_xte1');
                bukaHalaman(isLoggedIn ? 'home' : 'landing');
            } else {
                bukaHalaman(this.getAttribute('data-page') || 'home');
            }
        });
    });

    // =========================================================================
    // FITUR BERANDA INTERAKTIF: percikan, canvas, jam, fakta,
    // pengumuman, lightbox, kuis & pemilih siswa acak
    // =========================================================================

    // Efek Percikan Listrik
    function buatPercikanListrik(x, y) {
        const warna = ['#00d2ff', '#3a7bd5', '#fbbf24', '#10b981', '#ffffff'];
        for (let i = 0; i < 22; i++) {
            const dot = document.createElement('div');
            dot.className = 'spark-particle';
            dot.style.left = x + 'px';
            dot.style.top = y + 'px';
            dot.style.background = warna[Math.floor(Math.random() * warna.length)];
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 90 + 30;
            dot.style.setProperty('--tx', Math.cos(angle) * speed + 'px');
            dot.style.setProperty('--ty', Math.sin(angle) * speed + 'px');
            document.body.appendChild(dot);
            setTimeout(() => dot.remove(), 900);
        }
    }

    // Canvas Partikel Sirkuit
    function initCircuitCanvas(canvasId) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const particles = [];

        function resize() {
            const w = canvas.parentElement.offsetWidth;
            const h = canvas.parentElement.offsetHeight;
            if (!w || !h) return;
            canvas.width = w;
            canvas.height = h;
            const count = Math.min(38, Math.floor(w / 28));
            while (particles.length < count) {
                particles.push({
                    x: Math.random() * w,
                    y: Math.random() * h,
                    vx: (Math.random() - 0.5) * 0.7,
                    vy: (Math.random() - 0.5) * 0.7,
                    r: Math.random() * 2 + 1.5
                });
            }
            particles.length = count;
        }

        function draw() {
            if (canvas.width && canvas.offsetParent !== null) {
                const w = canvas.width, h = canvas.height;
                ctx.clearRect(0, 0, w, h);
                for (let i = 0; i < particles.length; i++) {
                    const p = particles[i];
                    p.x += p.vx;
                    p.y += p.vy;
                    if (p.x < 0 || p.x > w) { p.vx *= -1; p.x = Math.max(0, Math.min(w, p.x)); }
                    if (p.y < 0 || p.y > h) { p.vy *= -1; p.y = Math.max(0, Math.min(h, p.y)); }

                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                    ctx.fillStyle = '#00d2ff';
                    ctx.fill();

                    for (let j = i + 1; j < particles.length; j++) {
                        const p2 = particles[j];
                        const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
                        if (dist < 120) {
                            ctx.beginPath();
                            ctx.moveTo(p.x, p.y);
                            ctx.lineTo(p2.x, p2.y);
                            ctx.strokeStyle = `rgba(0, 210, 255, ${1 - dist / 120})`;
                            ctx.lineWidth = 0.8;
                            ctx.stroke();
                        }
                    }
                }
            }
            requestAnimationFrame(draw);
        }

        window.addEventListener('resize', resize);
        circuitCanvases.push({ resize });
        resize();
        draw();
    }

    initCircuitCanvas('circuitCanvasLanding');
    initCircuitCanvas('circuitCanvasHome');

    // Jam Digital & Status Jam Pelajaran Otomatis
    const slotJamSekolah = [
        { mulai: '07:00', selesai: '07:45', label: 'Jam ke-1 (Upacara / Bintal / KBM)' },
        { mulai: '07:45', selesai: '08:30', label: 'Jam ke-2' },
        { mulai: '08:30', selesai: '09:15', label: 'Jam ke-3' },
        { mulai: '09:15', selesai: '09:30', label: '☕ Istirahat Pertama' },
        { mulai: '09:30', selesai: '10:15', label: 'Jam ke-4' },
        { mulai: '10:15', selesai: '11:00', label: 'Jam ke-5' },
        { mulai: '11:00', selesai: '11:45', label: 'Jam ke-6' },
        { mulai: '11:45', selesai: '12:30', label: '🕌 Istirahat Dzuhur' },
        { mulai: '12:30', selesai: '13:15', label: 'Jam ke-7' },
        { mulai: '13:15', selesai: '14:00', label: 'Jam ke-8' },
        { mulai: '14:00', selesai: '14:45', label: 'Jam ke-9' },
        { mulai: '14:45', selesai: '15:30', label: 'Jam ke-10' }
    ];

    function updateLiveClock() {
        const clockEl = document.getElementById('liveClock');
        const statusEl = document.getElementById('liveScheduleStatus');
        if (!clockEl || !statusEl) return;

        const now = new Date();
        const jam = String(now.getHours()).padStart(2, '0');
        const menit = String(now.getMinutes()).padStart(2, '0');
        const detik = String(now.getSeconds()).padStart(2, '0');
        clockEl.textContent = `${jam}:${menit}:${detik} WIB`;

        const hari = now.getDay();
        if (hari === 0 || hari === 6) {
            statusEl.textContent = '🎉 Akhir Pekan — Selamat Beristirahat!';
            statusEl.style.color = '#fbbf24';
            return;
        }

        const menitSekarang = now.getHours() * 60 + now.getMinutes();
        let ketStatus = '🏠 Di luar jam KBM sekolah';
        let warna = '#94a3b8';

        for (const slot of slotJamSekolah) {
            const [j1, m1] = slot.mulai.split(':').map(Number);
            const [j2, m2] = slot.selesai.split(':').map(Number);
            if (menitSekarang >= j1 * 60 + m1 && menitSekarang < j2 * 60 + m2) {
                ketStatus = `⚡ Berlangsung: ${slot.label}`;
                warna = slot.label.includes('Istirahat') ? '#fbbf24' : '#10b981';
                break;
            }
        }
        statusEl.textContent = ketStatus;
        statusEl.style.color = warna;
    }
    setInterval(updateLiveClock, 1000);
    updateLiveClock();

    // Fakta Elektronika Acak & Efek Spark
    const faktaElektronika = [
        "Hukum Ohm (V = I × R) ditemukan oleh Georg Simon Ohm pada tahun 1827 dan menjadi fondasi utama seluruh rangkaian listrik.",
        "LED (Light Emitting Diode) hanya mengalirkan arus satu arah dari Anoda (+) ke Katoda (-). Kaki yang lebih panjang biasanya adalah Anoda.",
        "Resistor dengan gelang warna Cokelat - Hitam - Merah - Emas memiliki nilai hambatan 1.000 Ω (1 kΩ) dengan toleransi ±5%.",
        "PLC (Programmable Logic Controller) pertama kali dikembangkan pada tahun 1968 untuk menggantikan sistem relay mekanik yang rumit di pabrik otomotif.",
        "Multimeter digital memiliki impedansi input sangat tinggi (sekitar 10 MΩ) sehingga tidak membebani rangkaian saat mengukur tegangan.",
        "Kapasitor elektrolit (Elco) memiliki polaritas (+ dan -). Pemasangan terbalik dengan tegangan berlebih dapat membuat elco meletus!",
        "Mikrokontroler ESP32 memiliki prosesor dual-core serta modul Wi-Fi dan Bluetooth bawaan, sangat cocok untuk proyek IoT."
    ];

    const btnNextFakta = document.getElementById('btnNextFakta');
    const teksFaktaEl = document.getElementById('teksFaktaElektronika');
    if (btnNextFakta && teksFaktaEl) {
        let idxFakta = 0;
        btnNextFakta.addEventListener('click', () => {
            idxFakta = (idxFakta + 1) % faktaElektronika.length;
            teksFaktaEl.style.opacity = 0;
            setTimeout(() => {
                teksFaktaEl.textContent = faktaElektronika[idxFakta];
                teksFaktaEl.style.opacity = 1;
            }, 150);
        });
    }

    const btnSparkEffect = document.getElementById('btnSparkEffect');
    if (btnSparkEffect) {
        btnSparkEffect.addEventListener('click', (e) => {
            buatPercikanListrik(e.clientX, e.clientY);
            tampilkanToast('⚡ Solid X TE 1! Semangat Praktik!');
        });
    }

    // Papan Pengumuman Kelas (disimpan di perangkat ini via localStorage)
    const listPengumumanEl = document.getElementById('listPengumuman');
    const btnPostingPengumuman = document.getElementById('btnPostingPengumuman');
    let dataPengumuman = JSON.parse(localStorage.getItem('pengumuman_xte1') || '[]');

    function renderPengumuman() {
        if (!listPengumumanEl) return;
        const boxAdm = document.getElementById('adminPengumumanBox');
        if (boxAdm) boxAdm.style.display = isAdmin ? 'flex' : 'none';

        if (dataPengumuman.length === 0) {
            listPengumumanEl.innerHTML = `
                <li style="flex-direction: column; align-items: flex-start; gap: 4px;">
                    <span style="color: #fbbf24; font-weight: 600; font-size: 0.85rem;">📌 Info Bengkel</span>
                    <div class="ket-kas" style="color: var(--text-light);">Pastikan alat bengkel dikembalikan ke lemari setelah praktik selesai.</div>
                </li>`;
            return;
        }

        listPengumumanEl.innerHTML = dataPengumuman.map((item, idx) => `
            <li style="align-items: flex-start; gap: 8px;">
                <div style="flex: 1;">
                    <span style="color: #fbbf24; font-weight: 600; font-size: 0.82rem;">📌 ${item.waktu}</span>
                    <div class="ket-kas" style="color: var(--text-light);">${item.teks}</div>
                </div>
                ${isAdmin ? `<button type="button" class="btn-hapus-pengumuman btn-hapus-item" data-idx="${idx}">✕</button>` : ''}
            </li>
        `).join('');

        listPengumumanEl.querySelectorAll('.btn-hapus-pengumuman').forEach(btn => {
            btn.addEventListener('click', function() {
                if (!isAdmin) return;
                const i = parseInt(this.getAttribute('data-idx'), 10);
                dataPengumuman.splice(i, 1);
                localStorage.setItem('pengumuman_xte1', JSON.stringify(dataPengumuman));
                renderPengumuman();
            });
        });
    }

    if (btnPostingPengumuman) {
        btnPostingPengumuman.addEventListener('click', () => {
            if (!isAdmin) return alert('Hanya pengurus yang dapat memasang pengumuman!');
            const input = document.getElementById('inputPengumumanBaru');
            const teks = input.value.trim();
            if (!teks) return alert('Isi pengumuman terlebih dahulu!');
            const waktu = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
            dataPengumuman.unshift({ teks, waktu });
            localStorage.setItem('pengumuman_xte1', JSON.stringify(dataPengumuman));
            input.value = '';
            renderPengumuman();
            tampilkanToast('📌 Pengumuman dipasang!');
        });
    }
    renderPengumuman();

    // Lightbox Galeri Foto
    document.querySelectorAll('.galeri-item').forEach(item => {
        item.addEventListener('click', function() {
            const img = this.querySelector('img');
            const overlay = this.querySelector('.overlay');
            const lb = document.getElementById('galleryLightbox');
            if (img && lb) {
                document.getElementById('lightboxImg').src = img.src;
                document.getElementById('lightboxCaption').textContent = overlay ? overlay.textContent : '';
                lb.style.display = 'flex';
            }
        });
    });

    // Kuis Elektronika Interaktif
    const bankSoalKuis = [
        {
            tanya: "Berapa nilai resistor dengan gelang warna: Cokelat - Hitam - Merah - Emas?",
            opsi: ["100 Ω ±5%", "1 kΩ ±5%", "10 kΩ ±5%", "220 Ω ±5%"],
            benar: 1,
            visual: ['#8B4513', '#000000', '#ef4444', '#eab308']
        },
        {
            tanya: "Jika tegangan V = 12 Volt dan hambatan R = 4 Ohm, berapa kuat arus (I) yang mengalir?",
            opsi: ["48 Ampere", "0.33 Ampere", "3 Ampere", "8 Ampere"],
            benar: 2
        },
        {
            tanya: "Kode angka '104' pada badan kapasitor keramik memiliki nilai kapasitansi sebesar...",
            opsi: ["104 pF", "10 nF", "100 nF (0.1 µF)", "10 µF"],
            benar: 2
        },
        {
            tanya: "Berapa nilai resistor dengan gelang warna: Merah - Merah - Cokelat - Emas?",
            opsi: ["220 Ω ±5%", "2.2 kΩ ±5%", "22 Ω ±5%", "330 Ω ±5%"],
            benar: 0,
            visual: ['#ef4444', '#ef4444', '#8B4513', '#eab308']
        },
        {
            tanya: "Komponen elektronika yang berfungsi menyearahkan arus AC menjadi DC adalah...",
            opsi: ["Resistor", "Induktor", "Dioda", "Potensiometer"],
            benar: 2
        },
        {
            tanya: "Berapa nilai resistor dengan gelang warna: Kuning - Ungu - Oranye - Emas?",
            opsi: ["4.7 kΩ ±5%", "47 kΩ ±5%", "470 Ω ±5%", "470 kΩ ±5%"],
            benar: 1,
            visual: ['#eab308', '#a855f7', '#f97316', '#eab308']
        },
        {
            tanya: "Alat ukur yang digunakan untuk melihat bentuk gelombang sinyal listrik adalah...",
            opsi: ["Avometer", "Osiloskop", "Tang Ampere", "Megger"],
            benar: 1
        }
    ];

    let skorKuis = 0;
    let streakKuis = 0;
    let idxSoal = 0;

    function muatSoalKuis() {
        const qEl = document.getElementById('quizQuestion');
        const optEl = document.getElementById('quizOptions');
        const visEl = document.getElementById('quizVisual');
        const fbEl = document.getElementById('quizFeedback');
        const btnNext = document.getElementById('btnNextQuestion');
        if (!qEl || !optEl) return;

        const soal = bankSoalKuis[idxSoal % bankSoalKuis.length];
        qEl.textContent = soal.tanya;
        fbEl.textContent = '';
        btnNext.style.display = 'none';

        if (soal.visual) {
            visEl.innerHTML = `
                <div style="display:flex;align-items:center;">
                    <div style="width:28px;height:5px;background:#94a3b8;"></div>
                    <div style="width:150px;height:42px;background:#e2c08d;border-radius:10px;display:flex;justify-content:space-evenly;align-items:center;padding:0 12px;">
                        <div style="width:10px;height:100%;background:${soal.visual[0]};"></div>
                        <div style="width:10px;height:100%;background:${soal.visual[1]};"></div>
                        <div style="width:10px;height:100%;background:${soal.visual[2]};"></div>
                        <div style="width:10px;height:100%;background:${soal.visual[3]};margin-left:10px;"></div>
                    </div>
                    <div style="width:28px;height:5px;background:#94a3b8;"></div>
                </div>`;
        } else {
            visEl.innerHTML = '';
        }

        optEl.innerHTML = '';
        soal.opsi.forEach((teksOpsi, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'quiz-opt-btn';
            btn.textContent = teksOpsi;
            btn.addEventListener('click', (e) => {
                const semuaBtn = optEl.querySelectorAll('button');
                semuaBtn.forEach(b => b.disabled = true);

                if (i === soal.benar) {
                    btn.classList.add('correct');
                    skorKuis += 10;
                    streakKuis++;
                    fbEl.style.color = '#10b981';
                    fbEl.textContent = '✅ Tepat Sekali! +10 Poin';
                    buatPercikanListrik(e.clientX, e.clientY);
                } else {
                    btn.classList.add('wrong');
                    semuaBtn[soal.benar].classList.add('correct');
                    streakKuis = 0;
                    fbEl.style.color = '#ef4444';
                    fbEl.textContent = `❌ Kurang tepat! Jawaban yang benar: ${soal.opsi[soal.benar]}`;
                }

                document.getElementById('quizScore').textContent = skorKuis;
                document.getElementById('quizStreak').textContent = `${streakKuis} 🔥`;
                btnNext.style.display = 'block';
            });
            optEl.appendChild(btn);
        });
    }

    const btnNextQuestion = document.getElementById('btnNextQuestion');
    if (btnNextQuestion) {
        btnNextQuestion.addEventListener('click', () => {
            idxSoal++;
            muatSoalKuis();
        });
    }

    // Spin & Pick Siswa Acak
    const btnSpinSiswa = document.getElementById('btnSpinSiswa');
    if (btnSpinSiswa) {
        btnSpinSiswa.addEventListener('click', (e) => {
            const hasilEl = document.getElementById('hasilSpinSiswa');
            const hintEl = document.getElementById('spinRoleHint');
            btnSpinSiswa.disabled = true;
            hintEl.textContent = 'Mengacak nama siswa...';

            let putaran = 0;
            const totalPutaran = 22;
            const interval = setInterval(() => {
                const s = daftarSiswa[Math.floor(Math.random() * daftarSiswa.length)];
                hasilEl.textContent = `${s[0]}. ${s[2]}`;
                putaran++;
                if (putaran >= totalPutaran) {
                    clearInterval(interval);
                    hintEl.textContent = '🎉 Siswa Terpilih:';
                    btnSpinSiswa.disabled = false;
                    buatPercikanListrik(e.clientX, e.clientY);
                }
            }, 65);
        });
    }

    // 4. TAB JADWAL & CARI SISWA
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.tab-btn, .tab-content').forEach(el => el.classList.remove('active'));
            this.classList.add('active');
            const tabTarget = document.getElementById(this.getAttribute('data-tab'));
            if (tabTarget) tabTarget.classList.add('active');
        });
    });

    const searchInput = document.getElementById("searchSiswa");

    // 5. KAS KELAS + MODE ADMIN BENDAHARA (FIREBASE AUTH & REALTIME DB)
    let dataKas = [];

    function cekStatusAdmin() {
        const btnToggle = document.getElementById('btnToggleAdmin');
        document.querySelectorAll('.admin-only').forEach(el => {
            el.style.display = isAdmin ? (el.classList.contains('kas-form') ? 'flex' : 'inline-block') : 'none';
        });
        if (btnToggle) {
            btnToggle.textContent = isAdmin ? '🔓 Keluar Admin' : '🔒 Login Pengurus';
        }
        renderPengumuman();
    }

    const btnToggleAdmin = document.getElementById('btnToggleAdmin');
    if (btnToggleAdmin) {
        btnToggleAdmin.addEventListener('click', async function() {
            if (isAdmin) {
                isAdmin = false;
                sessionStorage.removeItem('admin_xte1');
                tutupBannerAdmin();
                cekStatusAdmin();
                renderKas();
            } else {
                const email = prompt('Masukkan Email Pengurus:');
                if (!email) return;
                const pass = prompt('Masukkan Password Pengurus:');
                if (!pass) return;

                try {
                    await loginFirebaseAuth(email.trim(), pass.trim());
                    isAdmin = true;
                    sessionStorage.setItem('admin_xte1', 'true');
                    cekStatusAdmin();
                    renderKas();
                    renderTugas();
                    renderPinjaman();
                    renderSaran();
                    alert('Mode Admin Aktif!');
                } catch (err) {
                    alert(err.message);
                }
            }
        });
    }

    function formatRupiah(a = 0) {
        const prefix = a < 0 ? '-Rp ' : 'Rp ';
        return prefix + Math.abs(a).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    }

    async function muatKasOnline() {
        try {
            const raw = await fbGet('kas');
            if (raw && typeof raw === 'object') {
                dataKas = Object.entries(raw).map(([id, val]) => ({ id, ...val })).reverse();
            } else {
                dataKas = [];
            }
            renderKas();
        } catch (e) {
            console.error('Gagal muat kas online:', e);
        }
    }

    function renderKas() {
        const listEl = document.getElementById('riwayatKas');
        const saldoEl = document.getElementById('totalSaldo');
        const updateEl = document.getElementById('lastUpdate');
        if (!listEl) return;

        let saldo = 0;
        listEl.innerHTML = dataKas.length ? '' : '<li class="kosong-info">Belum ada riwayat transaksi.</li>';

        dataKas.forEach((item) => {
            saldo += item.jenis === 'masuk' ? item.nominal : -item.nominal;
            const li = document.createElement('li');
            const tombolHapus = isAdmin ? `<button type="button" class="btn-hapus-item" data-id="${item.id}">Hapus</button>` : '';
            
            li.innerHTML = `
                <div>
                    <span class="${item.jenis === 'masuk' ? 'plus' : 'minus'}">
                        ${item.jenis === 'masuk' ? '+' : '-'} ${formatRupiah(item.nominal)}
                    </span>
                    <div class="ket-kas">${item.keterangan} <small style="opacity:0.7">${item.waktu ? '(' + item.waktu + ')' : ''}</small></div>
                </div>
                ${tombolHapus}
            `;
            listEl.appendChild(li);
        });

        if (saldoEl) saldoEl.textContent = formatRupiah(saldo);
        if (updateEl) {
            updateEl.textContent = dataKas.length > 0
                ? `Terakhir diperbarui: ${dataKas[0].waktu || 'Baru saja'}`
                : 'Belum ada transaksi';
        }

        document.querySelectorAll('.btn-hapus-item').forEach(b => {
            b.addEventListener('click', function() {
                if (!isAdmin) return;
                const itemId = this.getAttribute('data-id');
                konfirmasiModern('Hapus transaksi ini secara permanen?', async () => {
                    try {
                        await fbDelete('kas/' + itemId, true);
                        await muatKasOnline();
                        tampilkanToast('Transaksi berhasil dihapus');
                    } catch (err) {
                        alert('Gagal menghapus transaksi: ' + err.message);
                    }
                });
            });
        });
    }

    const btnSimpan = document.getElementById('btnSimpanKas');
    if (btnSimpan) {
        btnSimpan.addEventListener('click', async function() {
            if (!isAdmin) return alert('Akses ditolak! Login pengurus terlebih dahulu.');
            const nom = parseInt(document.getElementById('nominalKas').value);
            const ket = document.getElementById('keteranganKas').value.trim();

            if (!nom || nom <= 0 || !ket) return alert('Lengkapi nominal dan keterangan!');

            const sekarang = new Date().toLocaleDateString('id-ID', {
                day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
            });

            btnSimpan.disabled = true;
            try {
                await fbPost('kas', {
                    jenis: document.getElementById('jenisTransaksi').value,
                    nominal: nom,
                    keterangan: ket,
                    waktu: sekarang
                }, true);

                document.getElementById('nominalKas').value = '';
                document.getElementById('keteranganKas').value = '';
                await muatKasOnline();
                alert('Transaksi berhasil disimpan ke database online!');
            } catch (err) {
                alert('Gagal menyimpan kas: ' + err.message);
            } finally {
                btnSimpan.disabled = false;
            }
        });
    }

    const btnReset = document.getElementById('btnResetKas');
    if (btnReset) {
        btnReset.addEventListener('click', function() {
            if (!isAdmin) return;
            konfirmasiModern('Yakin ingin menghapus seluruh riwayat kas di database online?', async () => {
                try {
                    await fbDelete('kas', true);
                    await muatKasOnline();
                    tampilkanToast('Seluruh riwayat kas berhasil direset');
                } catch (err) {
                    alert('Gagal mereset kas: ' + err.message);
                }
            });
        });
    }

    cekStatusAdmin();
    muatKasOnline();

    // 6. WIDGET JADWAL & PIKET HARI INI OTOMATIS
    const jadwalPiket = {
        "Senin": ["Faisal (Faizal Al-Farizi)", "Luis (Luis Vidik Nurkhalik)", "Ardi (Muhamad Ardiansyahbana)", "Septian (Pikri Septian)", "Alip (Alif Aliyudin)", "Nadin (Nadien Sulistia)", "Rafa (Muhamad Rafa Alfarizi)"],
        "Selasa": ["Mamat (Rahmat Hidayat)", "Putra (Nazril Noviana Putra)", "Firli (Muhamad Firli)", "Lia (Adelia Putri Febriani)", "Randi (Kaysa Azhar Randi)", "Ajil (Nazila Zaher Saputra)", "Zibril (Muhamad Zibril)"],
        "Rabu": ["Panji (Wisnu Panji Dinata)", "Jaya (Mamur Jaya Hartono)", "Aldo (Muhamad Aldo Pernando)", "Ramadan", "Rizki (Muhamad Fadillah Nurizki)", "Aim (A'im Ibrohim)"],
        "Kamis": ["Kia (Azkiya Sahrul Fitriyah)", "Bagus (Tubagus Jaya Raspati)", "Yafi (Yafi Zubair Aditya)", "Radit (Raditia Putra)", "David (David Dwi Bagaskara)", "Haikal (Haikal Keanu Putra Irawan)", "Rama (Muhamad Ramadani)"],
        "Jumat": ["Aulia (Jessika Aulia Epina)", "Jian (Jian Nur 'Alif)", "Fikri (Fixri Maulana)", "Aidil (Muhammad Aidil Fitra Alfachriza)", "Lintang (Lintang Widiyansyah)", "Kaka (Kaka Pratama Saputra)", "Roni (Abdul Roni Sihabudin)"]
    };

    function renderHariIni() {
        const labelHari = document.getElementById('hariIniLabel');
        const listMapel = document.getElementById('pelajaranHariIni');
        const listPiket = document.getElementById('piketHariIni');
        if (!labelHari || !listMapel || !listPiket) return;

        const namaHari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
        const sekarang = new Date();
        const hariIni = namaHari[sekarang.getDay()];

        labelHari.textContent = hariIni;

        if (jadwalPelajaran[hariIni]) {
            listMapel.innerHTML = jadwalPelajaran[hariIni].map(m => `<li>${m}</li>`).join('');
            listPiket.innerHTML = jadwalPiket[hariIni].map(p => `<li>• ${p}</li>`).join('');
        } else {
            listMapel.innerHTML = `<li style="color: var(--primary);">🎉 Hari Libur! Tidak ada jadwal pelajaran.</li>`;
            listPiket.innerHTML = `<li style="color: var(--text-muted);">Tidak ada jadwal piket hari ini.</li>`;
        }
    }

    renderHariIni();

    // 7. FITUR DAFTAR TUGAS & PR + LINK GOOGLE DRIVE (DATABASE ONLINE FIREBASE)
    let dataTugas = [];

    async function muatTugasOnline() {
        try {
            const raw = await fbGet('tugas');
            if (raw && typeof raw === 'object') {
                dataTugas = Object.entries(raw).map(([id, val]) => ({ id, ...val })).reverse();
            } else {
                dataTugas = [];
            }
            renderTugas();
        } catch (e) {
            console.error('Gagal muat tugas online:', e);
        }
    }

    function renderTugas() {
        const listEl = document.getElementById('listTugas');
        if (!listEl) return;
        listEl.innerHTML = dataTugas.length ? '' : '<li class="kosong-info">Hore! Belum ada tugas atau PR aktif.</li>';

        dataTugas.forEach((item) => {
            const li = document.createElement('li');
            li.style.alignItems = 'flex-start';

            let driveHtml = '';
            if (item.linkDrive) {
                driveHtml = `
                    <div style="margin-top: 8px;">
                        <a href="${item.linkDrive}" target="_blank" rel="noopener noreferrer"
                           style="display: inline-flex; align-items: center; gap: 6px; background: rgba(16, 185, 129, 0.15); color: var(--success); padding: 5px 12px; border-radius: 6px; font-size: 0.82rem; font-weight: 600; text-decoration: none; border: 1px solid var(--success);">
                           📂 Buka File di Google Drive
                        </a>
                    </div>
                `;
            }

            const btnSelesai = isAdmin ? `<button type="button" class="btn-hapus-tugas btn-hapus-item" data-id="${item.id}">Selesai</button>` : '';

            li.innerHTML = `
                <div style="flex: 1; padding-right: 10px;">
                    <span style="color: var(--primary); font-weight: 600;">${item.mapel}</span>
                    <div class="ket-kas" style="color: var(--text-light); margin-top: 4px;">${item.deskripsi}</div>
                    <small style="color: #fbbf24; display: block; margin-top: 4px;">⏰ Deadline: ${item.deadline}</small>
                    ${driveHtml}
                </div>
                ${btnSelesai}
            `;
            listEl.appendChild(li);
        });

        document.querySelectorAll('.btn-hapus-tugas').forEach(b => {
            b.addEventListener('click', function() {
                if (!isAdmin) return;
                const itemId = this.getAttribute('data-id');
                konfirmasiModern('Tandai tugas ini sudah selesai dan hapus dari database online?', async () => {
                    try {
                        await fbDelete('tugas/' + itemId, true);
                        await muatTugasOnline();
                        tampilkanToast('Tugas berhasil diselesaikan');
                    } catch (err) {
                        alert('Gagal menghapus tugas: ' + err.message);
                    }
                });
            });
        });
    }

    const btnTambahTugas = document.getElementById('btnTambahTugas');
    if (btnTambahTugas) {
        btnTambahTugas.addEventListener('click', async function() {
            if (!isAdmin) return alert('Hanya pengurus yang dapat menambah tugas!');
            const mapel = document.getElementById('mapelTugas').value.trim();
            const desc = document.getElementById('deskripsiTugas').value.trim();
            const deadline = document.getElementById('deadlineTugas').value;
            let linkDrive = document.getElementById('linkDriveTugas').value.trim();

            if (!mapel || !desc || !deadline) return alert('Lengkapi mata pelajaran, detail tugas, dan tanggal deadline!');

            if (linkDrive && !/^https?:\/\//i.test(linkDrive)) {
                linkDrive = 'https://' + linkDrive;
            }

            btnTambahTugas.disabled = true;
            try {
                await fbPost('tugas', { mapel, deskripsi: desc, deadline, linkDrive }, true);
                document.getElementById('mapelTugas').value = '';
                document.getElementById('deskripsiTugas').value = '';
                document.getElementById('deadlineTugas').value = '';
                document.getElementById('linkDriveTugas').value = '';
                await muatTugasOnline();
                alert('Tugas berhasil ditambahkan ke database online!');
            } catch (err) {
                alert('Gagal menambah tugas: ' + err.message);
            } finally {
                btnTambahTugas.disabled = false;
            }
        });
    }
    muatTugasOnline();

    // 8. FITUR SARAN ANONIM (FIREBASE + CLOUDFLARE WORKER TELEGRAM + WHATSAPP)
    let dataSaran = [];

    async function muatSaranOnline() {
        try {
            const raw = await fbGet('saran');
            if (raw && typeof raw === 'object') {
                dataSaran = Object.entries(raw).map(([id, val]) => ({ id, ...val })).reverse();
            } else {
                dataSaran = [];
            }
            renderSaran();
        } catch (e) {
            console.error('Gagal muat saran online:', e);
        }
    }

    function pastikanMenuHapusSaran(listEl) {
        if (!listEl || !listEl.parentElement) return null;
        let toolbar = document.getElementById('toolbarHapusSaran');
        if (!toolbar) {
            toolbar = document.createElement('div');
            toolbar.id = 'toolbarHapusSaran';
            toolbar.style.cssText = 'display: flex; justify-content: flex-end; margin-bottom: 10px;';

            const btnHapusSemua = document.createElement('button');
            btnHapusSemua.type = 'button';
            btnHapusSemua.id = 'btnHapusSemuaSaran';
            btnHapusSemua.textContent = '🗑️ Kosongkan Papan Saran';
            btnHapusSemua.style.cssText = 'background: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid #ef4444; padding: 6px 12px; border-radius: 6px; font-size: 0.8rem; font-weight: 600; cursor: pointer;';

            btnHapusSemua.addEventListener('click', function() {
                if (!isAdmin) return alert('Hanya pengurus yang login yang dapat mengosongkan papan saran!');
                konfirmasiModern('Yakin ingin menghapus seluruh saran di papan secara online?', async () => {
                    try {
                        await fbDelete('saran', true);
                        await muatSaranOnline();
                        alert('Papan saran berhasil dikosongkan!');
                    } catch (err) {
                        alert('Gagal mengosongkan papan saran: ' + err.message);
                    }
                });
            });

            toolbar.appendChild(btnHapusSemua);
            listEl.parentElement.insertBefore(toolbar, listEl);
        }
        return toolbar;
    }

    function renderSaran() {
        const listEl = document.getElementById('listSaran');
        if (!listEl) return;

        const toolbar = pastikanMenuHapusSaran(listEl);
        if (toolbar) {
            toolbar.style.display = (dataSaran.length > 0 && isAdmin) ? 'flex' : 'none';
        }

        listEl.innerHTML = '';
        if (dataSaran.length === 0) {
            listEl.innerHTML = '<li class="kosong-info">Belum ada saran masuk. Jadilah yang pertama!</li>';
            return;
        }

        dataSaran.forEach((item) => {
            const li = document.createElement('li');
            li.style.cssText = 'display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;';

            const contentWrap = document.createElement('div');
            contentWrap.style.flex = '1';

            const spanHeader = document.createElement('span');
            spanHeader.style.cssText = 'font-size: 0.78rem; color: var(--primary); font-weight: 600; display: block;';
            spanHeader.textContent = item.kategori + ' • ' + item.waktu;

            const divPesan = document.createElement('div');
            divPesan.className = 'ket-kas';
            divPesan.style.cssText = 'color: var(--text-light); margin-top: 4px;';
            divPesan.textContent = '"' + item.pesan + '"';

            contentWrap.appendChild(spanHeader);
            contentWrap.appendChild(divPesan);
            li.appendChild(contentWrap);

            if (isAdmin) {
                const btnHapusSatu = document.createElement('button');
                btnHapusSatu.type = 'button';
                btnHapusSatu.textContent = 'Hapus';
                btnHapusSatu.style.cssText = 'background: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid #ef4444; padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; cursor: pointer; flex-shrink: 0;';

                btnHapusSatu.addEventListener('click', function() {
                    konfirmasiModern('Hapus saran ini dari database online?', async () => {
                        try {
                            await fbDelete('saran/' + item.id, true);
                            await muatSaranOnline();
                            tampilkanToast('Saran berhasil dihapus');
                        } catch (err) {
                            alert('Gagal menghapus saran: ' + err.message);
                        }
                    });
                });
                li.appendChild(btnHapusSatu);
            }

            listEl.appendChild(li);
        });
    }

    async function kirimKeTelegram(kategori, pesan) {
        if (!WORKER_TELEGRAM_URL || WORKER_TELEGRAM_URL.includes('username-anda')) {
            console.warn('URL Cloudflare Worker Telegram belum dikonfigurasi.');
            return;
        }

        const response = await fetch(WORKER_TELEGRAM_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ kategori, pesan })
        });

        const data = await response.json();
        if (!data.ok) {
            throw new Error(data.error || data.description || 'Gagal mengirim ke Telegram');
        }
    }

    const btnKirimSaran = document.getElementById('btnKirimSaran');
    if (btnKirimSaran) {
        btnKirimSaran.addEventListener('click', async function () {
            const kat = document.getElementById('kategoriSaran').value;
            const inputPesan = document.getElementById('isiSaran');
            const pesan = inputPesan.value.trim();

            if (!pesan) return alert('Tulis pesan saran terlebih dahulu!');

            const teksAsli = btnKirimSaran.textContent;
            btnKirimSaran.disabled = true;
            btnKirimSaran.textContent = 'Mengirim...';

            try {
                const waktu = new Date().toLocaleDateString('id-ID', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit'
                });

                await fbPost('saran', { kategori: kat, pesan: pesan, waktu: waktu }, false);

                try {
                    await kirimKeTelegram(kat, pesan);
                } catch (tgErr) {
                    console.warn('Peringatan Telegram:', tgErr);
                }

                inputPesan.value = '';
                await muatSaranOnline();

                alert('Saran anonim berhasil diposting ke papan online & terkirim ke Ketua Kelas!');
            } catch (error) {
                console.error('Error:', error);
                alert('Gagal mengirim saran: ' + error.message);
            } finally {
                btnKirimSaran.disabled = false;
                btnKirimSaran.textContent = teksAsli;
            }
        });
    }

    const btnKirimWaSaran = document.getElementById('btnKirimWaSaran');
    if (btnKirimWaSaran) {
        btnKirimWaSaran.addEventListener('click', function() {
            const kat = document.getElementById('kategoriSaran').value;
            const inputPesan = document.getElementById('isiSaran');
            const pesan = inputPesan.value.trim();

            if (!pesan) return alert('Tulis pesan saran terlebih dahulu!');

            const nomorWaKetua = '6285643830478';

            const teksWa = `*SARAN KELAS WEB X TE 1*\n\n` +
                           `*Kategori:* ${kat}\n` +
                           `*Pesan:*\n"${pesan}"`;

            window.open(`https://wa.me/${nomorWaKetua}?text=${encodeURIComponent(teksWa)}`, '_blank');
        });
    }

    muatSaranOnline();

    // 9. KALKULATOR RESISTOR 4-GELANG
    function hitungResistor() {
        const g1 = document.getElementById('gelang1');
        const g2 = document.getElementById('gelang2');
        const g3 = document.getElementById('gelang3');
        const g4 = document.getElementById('gelang4');
        if (!g1 || !g2 || !g3 || !g4) return;

        const [val1, col1] = g1.value.split('|');
        const [val2, col2] = g2.value.split('|');
        const [mult, col3] = g3.value.split('|');
        const [tol, col4]  = g4.value.split('|');

        document.getElementById('visGelang1').style.background = col1;
        document.getElementById('visGelang2').style.background = col2;
        document.getElementById('visGelang3').style.background = col3;
        document.getElementById('visGelang4').style.background = col4;

        const ohm = (parseInt(val1) * 10 + parseInt(val2)) * parseFloat(mult);
        let tampil = '';

        if (ohm >= 1000000) {
            tampil = (ohm / 1000000) + ' MΩ';
        } else if (ohm >= 1000) {
            tampil = (ohm / 1000) + ' kΩ';
        } else {
            tampil = parseFloat(ohm.toFixed(2)) + ' Ω';
        }

        document.getElementById('hasilResistor').textContent = `${tampil} ${tol}`;
    }

    ['gelang1', 'gelang2', 'gelang3', 'gelang4'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', hitungResistor);
    });

    // 10. KALKULATOR HUKUM OHM
    const btnHitungOhm = document.getElementById('btnHitungOhm');
    if (btnHitungOhm) {
        btnHitungOhm.addEventListener('click', function() {
            let v = parseFloat(document.getElementById('ohmV').value);
            let i = parseFloat(document.getElementById('ohmI').value);
            let r = parseFloat(document.getElementById('ohmR').value);

            const terisi = [!isNaN(v), !isNaN(i), !isNaN(r)].filter(Boolean).length;
            if (terisi !== 2) {
                return alert('Isi tepat 2 nilai (V, I, atau R) dan kosongkan 1 kolom yang dicari!');
            }

            if (isNaN(v)) {
                v = i * r;
            } else if (isNaN(i)) {
                if (r === 0) return alert('Hambatan (R) tidak boleh 0!');
                i = v / r;
            } else if (isNaN(r)) {
                if (i === 0) return alert('Arus (I) tidak boleh 0!');
                r = v / i;
            }

            const p = v * i;
            const fmt = (n = 0) => parseFloat(n.toFixed(3));

            document.getElementById('hasilOhm').textContent = `V = ${fmt(v)} V  |  I = ${fmt(i)} A  |  R = ${fmt(r)} Ω`;
            document.getElementById('hasilDaya').textContent = `Daya Listrik (P): ${fmt(p)} Watt`;
        });
    }

    const btnResetOhm = document.getElementById('btnResetOhm');
    if (btnResetOhm) {
        btnResetOhm.addEventListener('click', function() {
            document.getElementById('ohmV').value = '';
            document.getElementById('ohmI').value = '';
            document.getElementById('ohmR').value = '';
            document.getElementById('hasilOhm').textContent = 'V = - | I = - | R = -';
            document.getElementById('hasilDaya').textContent = 'Daya Listrik (P): - Watt';
        });
    }

    // 11. FITUR INVENTARIS & PEMINJAMAN ALAT BENGKEL (DATABASE ONLINE FIREBASE)
    const selectSiswaPinjam = document.getElementById('pilihSiswaPinjam');
    if (selectSiswaPinjam) {
        daftarSiswa.forEach(s => {
            const opt = document.createElement('option');
            opt.value = `${s[0]} - ${s[2]}`;
            opt.textContent = `${s[0]}. ${s[2]}`;
            selectSiswaPinjam.appendChild(opt);
        });
    }

    let dataPinjaman = [];

    async function muatPinjamanOnline() {
        try {
            const raw = await fbGet('pinjaman');
            if (raw && typeof raw === 'object') {
                dataPinjaman = Object.entries(raw).map(([id, val]) => ({ id, ...val })).reverse();
            } else {
                dataPinjaman = [];
            }
            renderPinjaman();
        } catch (e) {
            console.error('Gagal muat pinjaman online:', e);
        }
    }

    function renderPinjaman() {
        const listEl = document.getElementById('listPinjaman');
        if (!listEl) return;

        listEl.innerHTML = dataPinjaman.length ? '' : '<li class="kosong-info">Semua alat bengkel lengkap di lemari.</li>';

        dataPinjaman.forEach((item) => {
            const li = document.createElement('li');
            const btnKembali = isAdmin ? `<button type="button" class="btn-kembali-alat btn-reset" data-id="${item.id}">Kembalikan</button>` : '';
            li.innerHTML = `
                <div>
                    <span style="color: var(--primary); font-weight: 600;">${item.alat}</span>
                    <div class="ket-kas" style="color: var(--text-light);">Peminjam: <strong>${item.peminjam}</strong></div>
                    <small style="color: var(--text-muted);">🕒 Dipinjam: ${item.waktu}</small>
                </div>
                ${btnKembali}
            `;
            listEl.appendChild(li);
        });

        document.querySelectorAll('.btn-kembali-alat').forEach(btn => {
            btn.addEventListener('click', function() {
                if (!isAdmin) return;
                const itemId = this.getAttribute('data-id');
                konfirmasiModern('Konfirmasi bahwa alat ini sudah dikembalikan?', async () => {
                    try {
                        await fbDelete('pinjaman/' + itemId, true);
                        await muatPinjamanOnline();
                        alert('Alat berhasil dikembalikan!');
                    } catch (err) {
                        alert('Gagal memproses pengembalian: ' + err.message);
                    }
                });
            });
        });
    }

    const btnCatatPinjam = document.getElementById('btnCatatPinjam');
    if (btnCatatPinjam) {
        btnCatatPinjam.addEventListener('click', async function() {
            if (!isAdmin) return alert('Hanya pengurus yang dapat mencatat peminjaman alat!');
            const peminjam = document.getElementById('pilihSiswaPinjam').value;
            const alat = document.getElementById('namaAlatPinjam').value.trim();

            if (!peminjam || !alat) return alert('Pilih nama peminjam dan isi nama alat!');

            const waktu = new Date().toLocaleDateString('id-ID', {
                day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
            });

            btnCatatPinjam.disabled = true;
            try {
                await fbPost('pinjaman', { peminjam, alat, waktu }, true);
                document.getElementById('pilihSiswaPinjam').value = '';
                document.getElementById('namaAlatPinjam').value = '';
                await muatPinjamanOnline();
                alert('Peminjaman alat berhasil dicatat ke database online!');
            } catch (err) {
                alert('Gagal mencatat peminjaman: ' + err.message);
            } finally {
                btnCatatPinjam.disabled = false;
            }
        });
    }
    muatPinjamanOnline();

    // 12. FITUR ABSENSI HARIAN ONLINE + RESET HARIAN & AUTO-HADIR GPS (FIREBASE)
    function getKodeTanggalLokal(dateObj = new Date()) {
        return dateObj.getFullYear() + '-' +
            String(dateObj.getMonth() + 1).padStart(2, '0') + '-' +
            String(dateObj.getDate()).padStart(2, '0');
    }

    let kodeTanggalHariIni = getKodeTanggalLokal();
    let teksTanggalHariIni = '';

    function perbaruiLabelTanggalAbsen() {
        const now = new Date();
        kodeTanggalHariIni = getKodeTanggalLokal(now);
        const opsiTanggal = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
        teksTanggalHariIni = now.toLocaleDateString('id-ID', opsiTanggal);
        const tanggalAbsenEl = document.getElementById('tanggalAbsenHariIni');
        if (tanggalAbsenEl) tanggalAbsenEl.textContent = teksTanggalHariIni;
    }
    perbaruiLabelTanggalAbsen();

    let dataAbsen = {};
    function resetDataAbsenKosong() {
        dataAbsen = {};
        daftarSiswa.forEach(s => {
            dataAbsen[s[0]] = '';
        });
    }
    resetDataAbsenKosong();

    async function muatAbsensiOnline() {
        perbaruiLabelTanggalAbsen();
        resetDataAbsenKosong();
        try {
            const raw = await fbGet('absensi/' + kodeTanggalHariIni);
            if (raw && typeof raw === 'object') {
                const sumberData = (raw.data && typeof raw.data === 'object') ? raw.data : raw;
                daftarSiswa.forEach(s => {
                    const st = sumberData[s[0]];
                    if (st === 'H' || st === 'S' || st === 'I' || st === 'A') {
                        dataAbsen[s[0]] = st;
                    } else {
                        dataAbsen[s[0]] = '';
                    }
                });
            }
            renderAbsensi();
        } catch (e) {
            console.error('Gagal muat absensi online:', e);
            renderAbsensi();
        }
    }

    async function simpanAbsensiOnline(tampilkanNotif = true) {
        try {
            await fbPut('absensi/' + kodeTanggalHariIni, {
                tanggal: kodeTanggalHariIni,
                data: dataAbsen
            }, true);
            if (tampilkanNotif) tampilkanToast('Absensi tersimpan');
        } catch (e) {
            console.error('Gagal menyimpan absensi ke Firebase:', e);
            alert('Gagal menyimpan absensi online: ' + e.message);
        }
    }

    // Cek pergantian hari otomatis setiap 30 detik agar absensi reset ke kosong setiap hari baru
    setInterval(() => {
        const tanggalSekarang = getKodeTanggalLokal(new Date());
        if (tanggalSekarang !== kodeTanggalHariIni) {
            muatAbsensiOnline();
            tampilkanToast('📅 Hari baru! Daftar absensi telah direset.');
        }
    }, 30000);

    function cekStatusSekretaris() {
        const btnToggle = document.getElementById('btnToggleSekretaris');
        const btnReset = document.getElementById('btnResetAbsen');

        if (btnToggle) {
            btnToggle.textContent = isSekretaris ? '🔓 Keluar Sekretaris' : '🔒 Login Sekretaris';
            btnToggle.style.borderColor = isSekretaris ? 'var(--success)' : 'var(--primary)';
            btnToggle.style.color = isSekretaris ? 'var(--success)' : 'var(--primary)';
        }
        if (btnReset) {
            btnReset.style.display = isSekretaris ? 'inline-block' : 'none';
        }
    }

    const btnToggleSekretaris = document.getElementById('btnToggleSekretaris');
    if (btnToggleSekretaris) {
        btnToggleSekretaris.addEventListener('click', async function() {
            if (isSekretaris) {
                isSekretaris = false;
                sessionStorage.removeItem('sekretaris_xte1');
                cekStatusSekretaris();
                renderAbsensi();
            } else {
                const email = prompt('Masukkan Email Sekretaris/Pengurus:');
                if (!email) return;
                const pass = prompt('Masukkan Password:');
                if (!pass) return;

                try {
                    await loginFirebaseAuth(email.trim(), pass.trim());
                    isSekretaris = true;
                    isAdmin = true;
                    sessionStorage.setItem('sekretaris_xte1', 'true');
                    sessionStorage.setItem('admin_xte1', 'true');
                    cekStatusSekretaris();
                    cekStatusAdmin();
                    renderAbsensi();
                    alert('Mode Sekretaris Aktif!');
                } catch (err) {
                    alert(err.message);
                }
            }
        });
    }

    function renderAbsensi() {
        const tbody = document.getElementById('bodyAbsensi');
        if (!tbody) return;

        let cH = 0, cS = 0, cI = 0, cA = 0, cBelum = 0;
        tbody.innerHTML = '';

        daftarSiswa.forEach(s => {
            const no = s[0];
            const nama = s[2];
            const status = dataAbsen[no] || '';

            if (status === 'H') cH++;
            else if (status === 'S') cS++;
            else if (status === 'I') cI++;
            else if (status === 'A') cA++;
            else cBelum++;

            const kunciAttr = isSekretaris ? '' : 'disabled style="opacity: 0.65; cursor: not-allowed;"';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${no}</td>
                <td>${nama}</td>
                <td>
                    <div class="absen-group">
                        <button type="button" class="btn-status ${status === 'H' ? 'active-H' : ''}" data-no="${no}" data-st="H" ${kunciAttr}>H</button>
                        <button type="button" class="btn-status ${status === 'S' ? 'active-S' : ''}" data-no="${no}" data-st="S" ${kunciAttr}>S</button>
                        <button type="button" class="btn-status ${status === 'I' ? 'active-I' : ''}" data-no="${no}" data-st="I" ${kunciAttr}>I</button>
                        <button type="button" class="btn-status ${status === 'A' ? 'active-A' : ''}" data-no="${no}" data-st="A" ${kunciAttr}>A</button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });

        const elH = document.getElementById('countHadir');
        const elS = document.getElementById('countSakit');
        const elI = document.getElementById('countIzin');
        const elA = document.getElementById('countAlfa');
        const elBelum = document.getElementById('countBelum');
        if (elH) elH.textContent = cH;
        if (elS) elS.textContent = cS;
        if (elI) elI.textContent = cI;
        if (elA) elA.textContent = cA;
        if (elBelum) elBelum.textContent = cBelum;

        if (isSekretaris) {
            document.querySelectorAll('.btn-status').forEach(btn => {
                btn.addEventListener('click', async function() {
                    const noSiswa = this.getAttribute('data-no');
                    const statusBaru = this.getAttribute('data-st');
                    dataAbsen[noSiswa] = (dataAbsen[noSiswa] === statusBaru) ? '' : statusBaru;
                    renderAbsensi();
                    await simpanAbsensiOnline();
                });
            });
        }
    }

    const btnResetAbsen = document.getElementById('btnResetAbsen');
    if (btnResetAbsen) {
        btnResetAbsen.addEventListener('click', function() {
            if (!isSekretaris) return alert('Aktifkan Mode Sekretaris terlebih dahulu!');
            konfirmasiModern('Reset semua pilihan absensi hari ini menjadi kosong (belum dipilih)?', async () => {
                resetDataAbsenKosong();
                renderAbsensi();
                await simpanAbsensiOnline();
            });
        });
    }

    const btnKirimWaAbsen = document.getElementById('btnKirimWaAbsen');
    if (btnKirimWaAbsen) {
        btnKirimWaAbsen.addEventListener('click', function() {
            let sakitList = [], izinList = [], alfaList = [], belumList = [];
            let cH = 0;

            daftarSiswa.forEach(s => {
                const st = dataAbsen[s[0]];
                if (st === 'H') cH++;
                else if (st === 'S') sakitList.push(`- ${s[2]}`);
                else if (st === 'I') izinList.push(`- ${s[2]}`);
                else if (st === 'A') alfaList.push(`- ${s[2]}`);
                else belumList.push(`- ${s[2]}`);
            });

            let pesan = `*LAPORAN ABSENSI KELAS X TE 1*\n`;
            pesan += `📅 ${teksTanggalHariIni}\n`;
            pesan += `Total Siswa: ${daftarSiswa.length}\n\n`;
            pesan += `✅ Hadir: ${cH}\n`;
            pesan += `🤒 Sakit: ${sakitList.length}\n${sakitList.length ? sakitList.join('\n') + '\n' : ''}`;
            pesan += `📩 Izin: ${izinList.length}\n${izinList.length ? izinList.join('\n') + '\n' : ''}`;
            pesan += `❌ Alfa: ${alfaList.length}\n${alfaList.length ? alfaList.join('\n') + '\n' : ''}`;
            if (belumList.length) {
                pesan += `⏳ Belum Absen: ${belumList.length}\n${belumList.join('\n')}\n`;
            }

            window.open('https://wa.me/?text=' + encodeURIComponent(pesan), '_blank');
        });
    }

    window.absensiXte1 = {
        getDataAbsen: () => dataAbsen,
        setStatusSiswaOtomatisHadir: async function(nisSiswa) {
            const siswa = daftarSiswa.find(s => String(s[1]) === String(nisSiswa));
            if (!siswa) return { ok: false, reason: 'not_found' };
            const noAbsen = siswa[0];
            if (dataAbsen[noAbsen] === 'H') {
                return { ok: true, already: true, nama: siswa[2], no: noAbsen };
            }
            dataAbsen[noAbsen] = 'H';
            renderAbsensi();
            await fbPut('absensi/' + kodeTanggalHariIni, {
                tanggal: kodeTanggalHariIni,
                data: dataAbsen
            }, false);
            return { ok: true, already: false, nama: siswa[2], no: noAbsen };
        }
    };

    cekStatusSekretaris();
    muatAbsensiOnline();

    // 13. KALKULATOR KODE KAPASITOR (3 DIGIT)
    const btnHitungKapasitor = document.getElementById('btnHitungKapasitor');
    const inputKodeKap = document.getElementById('kodeKapasitor');

    function hitungKapasitor() {
        if (!inputKodeKap) return;
        const kode = inputKodeKap.value.trim();
        const tol = document.getElementById('toleransiKapasitor').value;

        if (!/^\d{3}$/.test(kode)) {
            return alert('Masukkan tepat 3 digit angka kode kapasitor (Contoh: 104, 223, 471)!');
        }

        const digit1 = parseInt(kode[0]);
        const digit2 = parseInt(kode[1]);
        const pengali = parseInt(kode[2]);

        const nilaiPf = (digit1 * 10 + digit2) * Math.pow(10, pengali);
        const nilaiNf = nilaiPf / 1000;
        const nilaiUf = nilaiPf / 1000000;

        const fmt = (num) => parseFloat(num.toPrecision(6)).toLocaleString('id-ID', { maximumFractionDigits: 6 });

        let tampilUtama = '';
        if (nilaiUf >= 1) {
            tampilUtama = `${fmt(nilaiUf)} µF`;
        } else if (nilaiNf >= 1) {
            tampilUtama = `${fmt(nilaiNf)} nF (${fmt(nilaiUf)} µF)`;
        } else {
            tampilUtama = `${fmt(nilaiPf)} pF`;
        }

        document.getElementById('hasilKapasitorUtama').textContent = tampilUtama;
        document.getElementById('hasilKapasitorDetail').textContent = `${fmt(nilaiPf)} pF  |  Toleransi: ${tol}`;
    }

    if (btnHitungKapasitor) {
        btnHitungKapasitor.addEventListener('click', hitungKapasitor);
    }

    if (inputKodeKap) {
        inputKodeKap.addEventListener('input', function() {
            this.value = this.value.replace(/[^0-9]/g, '');
            if (this.value.length === 3) {
                hitungKapasitor();
            }
        });
    }

    // 14. GENERATOR KELOMPOK PRAKTIK OTOMATIS
    let hasilKelompokTerakhir = [];

    const btnAcakKelompok = document.getElementById('btnAcakKelompok');
    if (btnAcakKelompok) {
        btnAcakKelompok.addEventListener('click', function() {
            const jmlKel = parseInt(document.getElementById('jumlahKelompok').value);
            const gridEl = document.getElementById('hasilKelompokGrid');
            const btnWa = document.getElementById('btnShareKelompokWa');

            let siswaAcak = daftarSiswa.map(s => s[2]);
            for (let i = siswaAcak.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [siswaAcak[i], siswaAcak[j]] = [siswaAcak[j], siswaAcak[i]];
            }

            hasilKelompokTerakhir = Array.from({ length: jmlKel }, () => []);

            siswaAcak.forEach((nama, idx) => {
                hasilKelompokTerakhir[idx % jmlKel].push(nama);
            });

            gridEl.innerHTML = hasilKelompokTerakhir.map((anggota, index) => `
                <div class="jadwal-card">
                    <h4>Kelompok ${index + 1} <small style="color: var(--text-muted); font-weight: 400;">(${anggota.length} orang)</small></h4>
                    <ul>
                        ${anggota.map((nama, i) => `<li>${i + 1}. ${nama}</li>`).join('')}
                    </ul>
                </div>
            `).join('');

            if (btnWa) btnWa.style.display = 'block';
        });
    }

    const btnShareKelompokWa = document.getElementById('btnShareKelompokWa');
    if (btnShareKelompokWa) {
        btnShareKelompokWa.addEventListener('click', function() {
            if (!hasilKelompokTerakhir.length) return;

            let pesan = `*PEMBAGIAN KELOMPOK PRAKTIK X TE 1*\n\n`;
            hasilKelompokTerakhir.forEach((anggota, index) => {
                pesan += `*Kelompok ${index + 1}:*\n`;
                anggota.forEach((nama, i) => {
                    pesan += `${i + 1}. ${nama}\n`;
                });
                pesan += `\n`;
            });

            window.open('https://wa.me/?text=' + encodeURIComponent(pesan), '_blank');
        });
    }

    // 15. SISTEM AUTENTIKASI LOGIN (PENGURUS VIA FIREBASE AUTH & SISWA VIA NIS)
    const loginOverlay = document.getElementById('loginOverlay');
    const labelUserAktif = document.getElementById('labelUserAktif');
    const btnLogout = document.getElementById('btnLogout');
    const btnOpenLogin = document.getElementById('btnOpenLogin');
    const btnCloseLogin = document.getElementById('btnCloseLogin');

    const bukaModalLogin = () => {
        if (loginOverlay) {
            loginOverlay.classList.remove('hidden');
            loginOverlay.style.display = 'flex';
        }
    };

    const tutupModalLogin = () => {
        if (loginOverlay) {
            loginOverlay.classList.add('hidden');
            loginOverlay.style.display = '';
        }
    };

    if (btnOpenLogin) {
        btnOpenLogin.addEventListener('click', (e) => {
            e.preventDefault();
            bukaModalLogin();
        });
    }

    if (btnCloseLogin) {
        btnCloseLogin.addEventListener('click', (e) => {
            e.preventDefault();
            tutupModalLogin();
        });
    }

    if (loginOverlay) {
        loginOverlay.addEventListener('click', (e) => {
            if (e.target === loginOverlay) {
                tutupModalLogin();
            }
        });
    }

    const btnLandingLogin = document.getElementById('btnLandingLogin');
    if (btnLandingLogin) {
        btnLandingLogin.addEventListener('click', (e) => {
            e.preventDefault();
            bukaModalLogin();
        });
    }

    document.querySelectorAll('.login-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            document.querySelectorAll('.login-tab, .login-form').forEach(el => el.classList.remove('active'));
            this.classList.add('active');
            const role = this.getAttribute('data-role');
            const targetForm = document.getElementById(role === 'admin' ? 'formLoginAdmin' : 'formLoginSiswa');
            if (targetForm) targetForm.classList.add('active');
        });
    });

    function terapkanSesiLogin() {
        const sesi = JSON.parse(sessionStorage.getItem('user_login_xte1') || 'null');
        const boxTugas = document.getElementById('formTugasBox');
        const boxAlat = document.getElementById('formInventarisBox');

        if (sesi) {
            tutupModalLogin();
            if (btnOpenLogin) btnOpenLogin.style.display = 'none';
            if (btnLogout && btnLogout.parentElement) btnLogout.parentElement.style.display = 'block';
            if (labelUserAktif) labelUserAktif.textContent = sesi.nama;

            if (sesi.role === 'admin' && getAuthToken()) {
                document.body.classList.remove('role-siswa', 'role-guest');
                document.body.classList.add('role-admin');
                isAdmin = true;
                isSekretaris = true;
                sessionStorage.setItem('admin_xte1', 'true');
                sessionStorage.setItem('sekretaris_xte1', 'true');

                if (boxTugas) boxTugas.style.display = 'flex';
                if (boxAlat) boxAlat.style.display = 'flex';
            } else {
                document.body.classList.remove('role-admin', 'role-guest');
                document.body.classList.add('role-siswa');
                isAdmin = false;
                isSekretaris = false;
                tutupBannerAdmin();
                sessionStorage.removeItem('admin_xte1');
                sessionStorage.removeItem('sekretaris_xte1');
                sessionStorage.removeItem('fb_id_token');
                sessionStorage.removeItem('fb_refresh_token');

                if (boxTugas) boxTugas.style.display = 'none';
                if (boxAlat) boxAlat.style.display = 'none';
            }

            bukaHalaman('home');
        } else {
            tutupModalLogin();
            if (btnOpenLogin) btnOpenLogin.style.display = 'inline-flex';
            if (btnLogout && btnLogout.parentElement) btnLogout.parentElement.style.display = 'none';
            if (labelUserAktif) labelUserAktif.textContent = 'Guest';

            document.body.classList.remove('role-siswa', 'role-admin');
            document.body.classList.add('role-guest');
            isAdmin = false;
            isSekretaris = false;
            tutupBannerAdmin();
            sessionStorage.removeItem('admin_xte1');
            sessionStorage.removeItem('sekretaris_xte1');

            if (boxTugas) boxTugas.style.display = 'none';
            if (boxAlat) boxAlat.style.display = 'none';

            bukaHalaman('landing');
        }

        cekStatusAdmin();
        renderKas();
        cekStatusSekretaris();
        renderAbsensi();
        renderTugas();
        renderPinjaman();
        renderSaran();
    }

    const formLoginSiswa = document.getElementById('formLoginSiswa');
    if (formLoginSiswa) {
        formLoginSiswa.addEventListener('submit', function(e) {
            e.preventDefault();
            const nisInput = document.getElementById('inputNisSiswa').value.trim();
            const siswaCocok = daftarSiswa.find(s => s[1] === nisInput);

            if (siswaCocok) {
                const namaPendek = siswaCocok[2].split(' ')[0];
                sessionStorage.setItem('user_login_xte1', JSON.stringify({
                    role: 'siswa',
                    nis: siswaCocok[1],
                    nama: namaPendek
                }));
                document.getElementById('inputNisSiswa').value = '';
                terapkanSesiLogin();
                alert('Selamat datang, ' + siswaCocok[2] + '!');
            } else {
                alert('NIS tidak ditemukan! Pastikan NIS sesuai data kelas X TE 1.');
            }
        });
    }

    const formLoginAdmin = document.getElementById('formLoginAdmin');
    if (formLoginAdmin) {
        formLoginAdmin.addEventListener('submit', async function(e) {
            e.preventDefault();
            const email = document.getElementById('inputUserAdmin').value.trim();
            const password = document.getElementById('inputPinAdmin').value.trim();
            const btnSubmit = formLoginAdmin.querySelector('button[type="submit"]');

            if (btnSubmit) btnSubmit.disabled = true;
            try {
                await loginFirebaseAuth(email, password);
                const namaPengurus = email.split('@')[0];
                sessionStorage.setItem('user_login_xte1', JSON.stringify({
                    role: 'admin',
                    nama: namaPengurus.charAt(0).toUpperCase() + namaPengurus.slice(1)
                }));
                document.getElementById('inputUserAdmin').value = '';
                document.getElementById('inputPinAdmin').value = '';
                terapkanSesiLogin();
                alert('Login Pengurus Berhasil! Semua akses admin aktif.');
            } catch (err) {
                alert(err.message);
            } finally {
                if (btnSubmit) btnSubmit.disabled = false;
            }
        });
    }

    if (btnLogout) {
        btnLogout.addEventListener('click', function(e) {
            e.preventDefault();
            konfirmasiModern('Yakin ingin keluar dari akun?', () => {
                sessionStorage.removeItem('user_login_xte1');
                sessionStorage.removeItem('admin_xte1');
                sessionStorage.removeItem('sekretaris_xte1');
                sessionStorage.removeItem('fb_id_token');
                sessionStorage.removeItem('fb_refresh_token');
                terapkanSesiLogin();
            });
        });
    }

    // 16. REGISTRASI SERVICE WORKER & TOMBOL INSTALL APLIKASI (PWA)
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js')
                .then(reg => console.log('Service Worker terdaftar:', reg.scope))
                .catch(err => console.error('Service Worker gagal:', err));
        });
    }

    let deferredPrompt = null;
    const btnInstallPwa = document.createElement('button');
    btnInstallPwa.id = 'btnInstallPwa';
    btnInstallPwa.type = 'button';
    btnInstallPwa.innerHTML = '📲 Install Aplikasi';
    btnInstallPwa.style.cssText = [
        'position: fixed',
        'bottom: 20px',
        'right: 20px',
        'z-index: 999',
        'display: none',
        'align-items: center',
        'gap: 8px',
        'padding: 12px 18px',
        'background: linear-gradient(135deg, #0ea5e9, #0284c7)',
        'color: #ffffff',
        'border: none',
        'border-radius: 50px',
        'font-family: inherit',
        'font-size: 0.9rem',
        'font-weight: 700',
        'cursor: pointer',
        'box-shadow: 0 8px 20px rgba(14, 165, 233, 0.4)'
    ].join(';');
    document.body.appendChild(btnInstallPwa);

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        btnInstallPwa.style.display = 'inline-flex';
    });

    btnInstallPwa.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
            btnInstallPwa.style.display = 'none';
        }
        deferredPrompt = null;
    });

    window.addEventListener('appinstalled', () => {
        btnInstallPwa.style.display = 'none';
        deferredPrompt = null;
    });


    // =========================================================================
    // 17. KARTU IDENTITAS / BADGE WARGA X TE 1 (SAAT LOGIN SISWA)
    // =========================================================================
    function renderStudentBadge() {
        const sectionEl = document.getElementById('studentBadgeSection');
        const cardEl = document.getElementById('studentBadgeCard');
        if (!sectionEl || !cardEl) return;

        const sesi = JSON.parse(sessionStorage.getItem('user_login_xte1') || 'null');
        if (!sesi || sesi.role !== 'siswa' || !sesi.nis) {
            sectionEl.style.display = 'none';
            cardEl.innerHTML = '';
            return;
        }

        const dataLengkap = daftarSiswa.find(s => s[1] === sesi.nis);
        if (!dataLengkap) {
            sectionEl.style.display = 'none';
            return;
        }

        const [noAbsen, nisSiswa, namaLengkap, gender] = dataLengkap;
        const namaHari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
        const hariIni = namaHari[new Date().getDay()];
        const piketHari = jadwalPiket[hariIni] || [];
        const kenaPiketHariIni = piketHari.some(p =>
            namaLengkap.toLowerCase().includes(p.split(' (')[0].toLowerCase()) ||
            p.toLowerCase().includes(namaLengkap.toLowerCase())
        );

        sectionEl.style.display = 'block';
        cardEl.innerHTML = `
            <div>
                <span class="badge" style="font-size: 0.72rem; padding: 0.25rem 0.7rem;">KARTU WARGA X TE 1</span>
                <h3 style="margin-top: 0.5rem; font-size: 1.15rem; color: var(--text-light);">${namaLengkap}</h3>
                <div class="student-badge-meta">
                    <span class="student-pill">Absen #${noAbsen}</span>
                    <span class="student-pill">NIS: ${nisSiswa}</span>
                    <span class="student-pill">${gender === 'P' ? 'Siswi' : 'Siswa'}</span>
                    <span class="student-pill" style="border-color: ${kenaPiketHariIni ? '#fbbf24' : 'rgba(16,185,129,0.4)'}; color: ${kenaPiketHariIni ? '#fbbf24' : '#34d399'};">
                        ${kenaPiketHariIni ? '🧹 Piket Hari Ini (' + hariIni + ')' : '✨ Bebas Piket (' + hariIni + ')'}
                    </span>
                </div>
            </div>
            <button type="button" class="btn-secondary nav-jump" data-page="alat" style="padding: 0.55rem 1rem; font-size: 0.85rem;">
                ⚡ Buka Alat Hitung
            </button>
        `;

        cardEl.querySelectorAll('.nav-jump').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                bukaHalaman(this.getAttribute('data-page') || 'alat');
            });
        });
    }

    const _origTerapkanSesiLogin = terapkanSesiLogin;
    terapkanSesiLogin = function() {
        _origTerapkanSesiLogin();
        renderStudentBadge();
    };
    terapkanSesiLogin();

    // =========================================================================
    // 18. POLLING CEPAT WARGA X TE 1 (BERANDA)
    // =========================================================================
    const pollConfig = {
        question: 'Topik praktik & kegiatan seru berikutnya yang paling kamu tunggu?',
        options: [
            { id: 'esp32', label: '🤖 Proyek Sensor & Mikrokontroler / LED' },
            { id: 'plc', label: '🏭 Simulasi Logika & Panel Kendali Industri' },
            { id: 'turnamen', label: '🎮 Turnamen Kuis Elektronika Antar-Meja' },
            { id: 'kas_snack', label: '🥤 Kas & Jajan Bareng / Kerja Bakti Seru' }
        ]
    };

    const POLL_STORAGE_KEY = 'poll_xte1_v1';
    const POLL_VOTED_KEY = 'poll_xte1_voted_v1';

    function muatDataPoll() {
        const saved = JSON.parse(localStorage.getItem(POLL_STORAGE_KEY) || '{}');
        const counts = {};
        pollConfig.options.forEach(opt => {
            counts[opt.id] = Number(saved[opt.id] || 0);
        });
        return counts;
    }

    function renderPoll() {
        const container = document.getElementById('pollOptionsContainer');
        const totalEl = document.getElementById('pollTotalVotes');
        const qEl = document.getElementById('pollQuestionLabel');
        if (!container || !totalEl || !qEl) return;

        qEl.textContent = pollConfig.question;
        const counts = muatDataPoll();
        const votedId = localStorage.getItem(POLL_VOTED_KEY) || '';
        const totalSuara = Object.values(counts).reduce((a, b) => a + b, 0);

        totalEl.textContent = `${totalSuara} suara`;
        container.innerHTML = '';

        pollConfig.options.forEach(opt => {
            const suara = counts[opt.id] || 0;
            const persen = totalSuara > 0 ? Math.round((suara / totalSuara) * 100) : 0;
            const isVoted = votedId === opt.id;

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `poll-option-btn ${isVoted ? 'voted' : ''}`;
            btn.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:0.88rem; font-weight:600;">
                    <span>${opt.label} ${isVoted ? '✓' : ''}</span>
                    <span style="color:var(--primary); font-size:0.8rem;">${suara} (${persen}%)</span>
                </div>
                <div class="poll-bar-track">
                    <div class="poll-bar-fill" style="width:${persen}%;"></div>
                </div>
            `;
            btn.addEventListener('click', (e) => {
                const terbaru = muatDataPoll();
                terbaru[opt.id] = (terbaru[opt.id] || 0) + 1;
                localStorage.setItem(POLL_STORAGE_KEY, JSON.stringify(terbaru));
                localStorage.setItem(POLL_VOTED_KEY, opt.id);
                renderPoll();
                buatPercikanListrik(e.clientX, e.clientY);
                tampilkanToast('🗳️ Suaramu sudah tercatat!');
            });
            container.appendChild(btn);
        });
    }
    renderPoll();

    // =========================================================================
    // 19. KALKULATOR RANGKAIAN SERI & PARALEL (RESISTOR & KAPASITOR)
    // =========================================================================
    function formatSatuanKomponen(nilai, jenis) {
        if (!isFinite(nilai) || nilai <= 0) return '-';
        if (jenis === 'resistor') {
            if (nilai >= 1000000) return `${parseFloat((nilai / 1000000).toFixed(3))} MΩ`;
            if (nilai >= 1000) return `${parseFloat((nilai / 1000).toFixed(3))} kΩ`;
            return `${parseFloat(nilai.toFixed(3))} Ω`;
        } else {
            if (nilai >= 1) return `${parseFloat(nilai.toFixed(3))} µF`;
            if (nilai >= 0.001) return `${parseFloat((nilai * 1000).toFixed(3))} nF`;
            return `${parseFloat((nilai * 1000000).toFixed(2))} pF`;
        }
    }

    const btnHitungSeriParalel = document.getElementById('btnHitungSeriParalel');
    if (btnHitungSeriParalel) {
        btnHitungSeriParalel.addEventListener('click', () => {
            const jenis = document.getElementById('jenisKomponenSP').value;
            const a = parseFloat(document.getElementById('nilaiCompA').value);
            const b = parseFloat(document.getElementById('nilaiCompB').value);

            if (isNaN(a) || isNaN(b) || a <= 0 || b <= 0) {
                return alert('Masukkan dua nilai komponen positif yang valid!');
            }

            let seriVal = 0;
            let paralelVal = 0;

            if (jenis === 'resistor') {
                seriVal = a + b;
                paralelVal = (a * b) / (a + b);
            } else {
                seriVal = (a * b) / (a + b);
                paralelVal = a + b;
            }

            document.getElementById('hasilSeri').textContent = formatSatuanKomponen(seriVal, jenis);
            document.getElementById('hasilParalel').textContent = formatSatuanKomponen(paralelVal, jenis);
        });
    }

    // =========================================================================
    // 20. TIMER KUIS & PAPAN SKOR TERBAIK LOKAL
    // =========================================================================
    const LEADERBOARD_KEY = 'quiz_leaderboard_xte1';
    let quizTimerInterval = null;
    let sisaWaktuSoal = 20;

    function muatLeaderboard() {
        return JSON.parse(localStorage.getItem(LEADERBOARD_KEY) || '[]');
    }

    function simpanSkorLeaderboard(poin) {
        if (poin <= 0) return;
        const sesi = JSON.parse(sessionStorage.getItem('user_login_xte1') || 'null');
        const namaPemain = sesi && sesi.nama ? sesi.nama : 'Warga X TE 1';
        const tanggal = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
        const list = muatLeaderboard();
        list.push({ nama: namaPemain, skor: poin, tanggal });
        list.sort((x, y) => y.skor - x.skor);
        localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(list.slice(0, 5)));
        renderLeaderboard();
    }

    function renderLeaderboard() {
        const ul = document.getElementById('quizLeaderboardList');
        if (!ul) return;
        const list = muatLeaderboard();
        if (!list.length) {
            ul.innerHTML = '<li style="color:var(--text-muted); justify-content:center;">Belum ada skor tercatat. Jawab soal untuk masuk papan skor!</li>';
            return;
        }
        const medali = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
        ul.innerHTML = list.map((item, idx) => `
            <li>
                <span>${medali[idx] || '⚡'} <strong>${item.nama}</strong> <small style="color:var(--text-muted);">(${item.tanggal})</small></span>
                <strong style="color:var(--success);">${item.skor} Poin</strong>
            </li>
        `).join('');
    }

    function hentikanTimerKuis() {
        if (quizTimerInterval) {
            clearInterval(quizTimerInterval);
            quizTimerInterval = null;
        }
    }

    function mulaiTimerKuis() {
        hentikanTimerKuis();
        sisaWaktuSoal = 20;
        const badge = document.getElementById('quizTimerBadge');
        if (badge) badge.textContent = `⏱️ Waktu: ${sisaWaktuSoal}d`;

        quizTimerInterval = setInterval(() => {
            sisaWaktuSoal--;
            const b = document.getElementById('quizTimerBadge');
            if (b) {
                b.textContent = `⏱️ Waktu: ${sisaWaktuSoal}d`;
                b.style.color = sisaWaktuSoal <= 5 ? '#f87171' : 'var(--text-light)';
            }
            if (sisaWaktuSoal <= 0) {
                hentikanTimerKuis();
                streakKuis = 0;
                const streakEl = document.getElementById('quizStreak');
                if (streakEl) streakEl.textContent = `${streakKuis} 🔥`;
                const fbEl = document.getElementById('quizFeedback');
                if (fbEl) {
                    fbEl.style.color = '#fbbf24';
                    fbEl.textContent = '⏰ Waktu habis! Klik Soal Berikutnya untuk lanjut.';
                }
                document.querySelectorAll('#quizOptions button').forEach(btn => { btn.disabled = true; });
                const btnNext = document.getElementById('btnNextQuestion');
                if (btnNext) btnNext.style.display = 'block';
            }
        }, 1000);
    }

    const _origMuatSoalKuis = muatSoalKuis;
    muatSoalKuis = function() {
        _origMuatSoalKuis();
        mulaiTimerKuis();
    };

    const optContainerHook = document.getElementById('quizOptions');
    if (optContainerHook) {
        optContainerHook.addEventListener('click', (e) => {
            if (e.target && e.target.matches('button.quiz-opt-btn')) {
                hentikanTimerKuis();
                if (skorKuis > 0) {
                    simpanSkorLeaderboard(skorKuis);
                }
            }
        }, true);
    }

    const btnResetLeaderboard = document.getElementById('btnResetLeaderboard');
    if (btnResetLeaderboard) {
        btnResetLeaderboard.addEventListener('click', () => {
            localStorage.removeItem(LEADERBOARD_KEY);
            renderLeaderboard();
            tampilkanToast('Papan skor direset');
        });
    }

    muatSoalKuis();
    renderLeaderboard();


    // =========================================================================
    // 21. POP-UP ID CARD SAAT NAMA DI STRUKTUR & DAFTAR SISWA DIKLIK
    // =========================================================================
    const petaJabatanStruktur = {
        "RAMADAN": { jabatan: "Ketua Kelas X TE 1", foto: "ketua.jpg" },
        "YAFI ZUBAIR ADITYA": { jabatan: "Wakil Ketua Kelas", foto: "wakil.jpg" },
        "RAHMAT HIDAYAT": { jabatan: "Sekretaris 1", foto: "sekretaris1.jpg" },
        "AZKIYA SAHRUL FITRIYAH": { jabatan: "Sekretaris 2", foto: "sekretaris2.jpg" },
        "JESSIKA AULIA EPINA": { jabatan: "Bendahara 1", foto: "bendahara1.jpg" },
        "ADELIA PUTRI FEBRIANI": { jabatan: "Bendahara 2", foto: "bendahara2.jpg" },
        "NADIEN SULISTIA": { jabatan: "Sekbid Keamanan", foto: "keamanan.jpg" },
        "TUBAGUS JAYA RASPATI": { jabatan: "Sekbid Kebersihan", foto: "kebersihan.jpg" },
        "KAYSA AZHAR RANDI": { jabatan: "Sekbid Kerohanian", foto: "kerohanian.jpg" },
        "HAIKAL KEANU PUTRA IRAWAN": { jabatan: "Sekbid Olahraga", foto: "olahraga.jpg" },
        "LINTANG WIDIYANSYAH": { jabatan: "Sekbid Humas", foto: "humas.jpg" },
        "DAVID DWI BAGASKARA": { jabatan: "Sekbid Perpustakaan", foto: "perpus1.jpg" },
        "ABDUL RONI SIHABUDIN": { jabatan: "Sekbid Perpustakaan", foto: "perpus2.jpg" }
    };

    function cariHariPiketSiswa(namaLengkap) {
        const namaLower = namaLengkap.toLowerCase();
        for (const [hari, anggota] of Object.entries(jadwalPiket)) {
            const cocok = anggota.some(entry => {
                const namaDalamKurung = entry.includes('(') ? entry.split('(')[1].replace(')', '').trim().toLowerCase() : entry.toLowerCase();
                return namaDalamKurung === namaLower || namaLower.includes(namaDalamKurung);
            });
            if (cocok) return hari;
        }
        return '-';
    }

    function tampilkanIdCard(opsi) {
        const overlay = document.getElementById('idCardModalOverlay');
        const avatarWrap = document.getElementById('idCardAvatarWrap');
        const namaEl = document.getElementById('idCardNama');
        const jabatanEl = document.getElementById('idCardJabatan');
        const detailsEl = document.getElementById('idCardDetails');
        if (!overlay || !avatarWrap || !namaEl || !jabatanEl || !detailsEl) return;

        const inisial = (opsi.nama || 'X')
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map(k => k[0].toUpperCase())
            .join('');

        if (opsi.foto) {
            avatarWrap.innerHTML = `<img src="${opsi.foto}" alt="${opsi.nama}" class="idcard-avatar">`;
            const imgEl = avatarWrap.querySelector('img');
            if (imgEl) {
                imgEl.addEventListener('error', function() {
                    avatarWrap.innerHTML = `<div class="idcard-avatar-fallback">${inisial}</div>`;
                }, { once: true });
            }
        } else {
            avatarWrap.innerHTML = `<div class="idcard-avatar-fallback">${inisial}</div>`;
        }

        namaEl.textContent = opsi.nama;
        jabatanEl.textContent = opsi.jabatan || 'Siswa Kelas X TE 1';

        detailsEl.innerHTML = opsi.rows.map(r => `
            <div class="idcard-info-row">
                <span>${r.label}</span>
                <strong>${r.value}</strong>
            </div>
        `).join('');

        overlay.style.display = 'flex';
    }

    function bukaIdCardSiswaByNis(nis, fotoOverride = '') {
        const s = daftarSiswa.find(item => item[1] === nis);
        if (!s) return;
        const [noAbsen, nisSiswa, namaLengkap, gender] = s;
        const bio = biodataSiswaPdf[nisSiswa] || {};
        const infoPengurus = petaJabatanStruktur[namaLengkap.toUpperCase()];
        const hariPiket = cariHariPiketSiswa(namaLengkap);

        const rows = [
            { label: 'Nomor Absen', value: `#${noAbsen}` },
            { label: 'NIS / NISN', value: `${nisSiswa} / ${bio.nisn || '-'}` },
            { label: 'Kelas / Jurusan', value: 'X TE 1 • Teknik Elektronika' },
            { label: 'Tempat, Tgl Lahir', value: bio.ttl || '-' },
            { label: 'Jenis Kelamin', value: bio.jk || (gender === 'P' ? 'Perempuan' : 'Laki-laki') },
            { label: 'Agama', value: bio.agama || '-' },
            { label: 'Anak Ke', value: bio.anakKe || '-' },
            { label: 'Sekolah Asal', value: bio.sekolahAsal || '-' },
            { label: 'Tanggal Diterima', value: bio.tanggalDiterima || '-' },
            { label: 'No. Telepon', value: bio.noTelp || '-' },
            { label: 'Orang Tua', value: (bio.ayah || bio.ibu) ? `${bio.ayah || '-'} & ${bio.ibu || '-'}` : '-' },
            { label: 'Jadwal Piket', value: hariPiket }
        ];

        tampilkanIdCard({
            nama: namaLengkap,
            jabatan: infoPengurus ? infoPengurus.jabatan : 'Siswa Aktif X TE 1',
            foto: fotoOverride || (infoPengurus ? infoPengurus.foto : ''),
            rows
        });
    }

    // Klik baris / nama di halaman Daftar Siswa
    if (bodySiswa) {
        bodySiswa.addEventListener('click', function(e) {
            const row = e.target.closest('tr.row-siswa-item');
            if (!row) return;
            const nis = row.getAttribute('data-nis');
            if (nis) bukaIdCardSiswaByNis(nis);
        });
    }

    // Klik kartu / nama di halaman Struktur Kelas
    document.querySelectorAll('#page-struktur .card').forEach(card => {
        card.addEventListener('click', function() {
            const h3 = this.querySelector('h3');
            const roleEl = this.querySelector('.role');
            const imgEl = this.querySelector('img.foto-profil');
            if (!h3) return;

            const teksNama = h3.textContent.trim();
            const teksRole = roleEl ? roleEl.textContent.trim() : 'Pengurus Kelas';
            const fotoSrc = imgEl ? imgEl.getAttribute('src') : '';

            // Kasus khusus Wali Kelas
            if (teksRole.toLowerCase().includes('wali kelas')) {
                tampilkanIdCard({
                    nama: teksNama,
                    jabatan: 'Wali Kelas X TE 1',
                    foto: fotoSrc || 'wali.jpg',
                    rows: [
                        { label: 'Instansi', value: 'SMK Negeri 1 Japara' },
                        { label: 'Kelas Binaan', value: 'X Teknik Elektronika 1' },
                        { label: 'Jumlah Siswa', value: '35 Siswa Aktif' }
                    ]
                });
                return;
            }

            // Kasus kartu gabungan (misal: "David Dwi Bagaskara & Abdul Roni Sihabudin")
            const namaPertama = teksNama.split('&')[0].trim().toUpperCase();
            const siswaCocok = daftarSiswa.find(s => s[2].toUpperCase() === namaPertama);
            if (siswaCocok) {
                bukaIdCardSiswaByNis(siswaCocok[1], fotoSrc);
            } else {
                tampilkanIdCard({
                    nama: teksNama,
                    jabatan: teksRole,
                    foto: fotoSrc,
                    rows: [
                        { label: 'Kelas / Jurusan', value: 'X TE 1 • Teknik Elektronika' },
                        { label: 'Sekolah', value: 'SMK Negeri 1 Japara' }
                    ]
                });
            }
        });
    });


    // =========================================================================
    // 22. SIMULATOR GERBANG LOGIKA DIGITAL (ALAT HITUNG)
    // =========================================================================
    let logicA = 0;
    let logicB = 0;

    function hitungGerbang(jenis, a, b) {
        switch (jenis) {
            case 'AND': return a & b;
            case 'OR': return a | b;
            case 'NOT': return a ? 0 : 1;
            case 'NAND': return (a & b) ? 0 : 1;
            case 'NOR': return (a | b) ? 0 : 1;
            case 'XOR': return a ^ b;
            case 'XNOR': return (a ^ b) ? 0 : 1;
            default: return 0;
        }
    }

    function updateSimulatorLogika() {
        const sel = document.getElementById('pilihGerbangLogika');
        const btnA = document.getElementById('btnInputA');
        const btnB = document.getElementById('btnInputB');
        const led = document.getElementById('logicLedOutput');
        const eqText = document.getElementById('logicPersamaanText');
        const tbody = document.getElementById('tbodyTruthTable');
        const thB = document.getElementById('thInputB');
        if (!sel || !btnA || !btnB || !led || !eqText || !tbody) return;

        const jenis = sel.value;
        const isNot = jenis === 'NOT';

        btnA.textContent = `Input A: ${logicA} (${logicA ? 'HIGH' : 'LOW'})`;
        btnA.classList.toggle('on', logicA === 1);

        btnB.style.display = isNot ? 'none' : 'inline-block';
        if (thB) thB.style.display = isNot ? 'none' : '';
        btnB.textContent = `Input B: ${logicB} (${logicB ? 'HIGH' : 'LOW'})`;
        btnB.classList.toggle('on', logicB === 1);

        const out = hitungGerbang(jenis, logicA, logicB);
        led.textContent = out;
        led.classList.toggle('on', out === 1);
        eqText.textContent = isNot
            ? `NOT ${logicA} = ${out}`
            : `${logicA} ${jenis} ${logicB} = ${out}`;

        const kombinasi = isNot ? [[0, 0], [1, 0]] : [[0, 0], [0, 1], [1, 0], [1, 1]];
        tbody.innerHTML = kombinasi.map(([ca, cb]) => {
            const y = hitungGerbang(jenis, ca, cb);
            const aktif = isNot ? (ca === logicA) : (ca === logicA && cb === logicB);
            return `<tr class="${aktif ? 'active-row' : ''}">
                <td>${ca}</td>
                ${isNot ? '' : `<td>${cb}</td>`}
                <td>${y}</td>
            </tr>`;
        }).join('');
    }

    const selGerbang = document.getElementById('pilihGerbangLogika');
    const btnInputA = document.getElementById('btnInputA');
    const btnInputB = document.getElementById('btnInputB');
    if (selGerbang) selGerbang.addEventListener('change', updateSimulatorLogika);
    if (btnInputA) btnInputA.addEventListener('click', () => { logicA = logicA ? 0 : 1; updateSimulatorLogika(); });
    if (btnInputB) btnInputB.addEventListener('click', () => { logicB = logicB ? 0 : 1; updateSimulatorLogika(); });
    updateSimulatorLogika();

    // =========================================================================
    // 23. SPEED GAME: TEBAK GELANG RESISTOR 30 DETIK (KUIS & GAME)
    // =========================================================================
    const warnaBandMap = [
        { nama: 'Hitam', val: 0, hex: '#000000' },
        { nama: 'Cokelat', val: 1, hex: '#8B4513' },
        { nama: 'Merah', val: 2, hex: '#ef4444' },
        { nama: 'Oranye', val: 3, hex: '#f97316' },
        { nama: 'Kuning', val: 4, hex: '#eab308' },
        { nama: 'Hijau', val: 5, hex: '#22c55e' },
        { nama: 'Biru', val: 6, hex: '#3b82f6' },
        { nama: 'Ungu', val: 7, hex: '#a855f7' }
    ];
    const pengaliBandMap = [
        { mult: 1, hex: '#000000' },
        { mult: 10, hex: '#8B4513' },
        { mult: 100, hex: '#ef4444' },
        { mult: 1000, hex: '#f97316' },
        { mult: 10000, hex: '#eab308' }
    ];

    function formatOhmRingkas(ohm) {
        if (ohm >= 1000000) return `${ohm / 1000000} MΩ`;
        if (ohm >= 1000) return `${ohm / 1000} kΩ`;
        return `${ohm} Ω`;
    }

    let speedTimer = null;
    let speedSisa = 30;
    let speedSkor = 0;

    function buatSoalSpeedResistor() {
        const vis = document.getElementById('speedResistorVisual');
        const grid = document.getElementById('speedOptionsGrid');
        if (!vis || !grid) return;

        const b1 = warnaBandMap[Math.floor(Math.random() * (warnaBandMap.length - 1)) + 1];
        const b2 = warnaBandMap[Math.floor(Math.random() * warnaBandMap.length)];
        const b3 = pengaliBandMap[Math.floor(Math.random() * pengaliBandMap.length)];
        const nilaiBenar = (b1.val * 10 + b2.val) * b3.mult;
        const teksBenar = formatOhmRingkas(nilaiBenar);

        vis.innerHTML = `
            <div style="display:flex;align-items:center;">
                <div style="width:32px;height:5px;background:#94a3b8;"></div>
                <div style="width:170px;height:46px;background:#e2c08d;border-radius:12px;display:flex;justify-content:space-evenly;align-items:center;padding:0 14px;">
                    <div style="width:11px;height:100%;background:${b1.hex};"></div>
                    <div style="width:11px;height:100%;background:${b2.hex};"></div>
                    <div style="width:11px;height:100%;background:${b3.hex};"></div>
                    <div style="width:11px;height:100%;background:#eab308;margin-left:12px;"></div>
                </div>
                <div style="width:32px;height:5px;background:#94a3b8;"></div>
            </div>
        `;

        const pilihanSet = new Set([teksBenar]);
        while (pilihanSet.size < 4) {
            const r1 = warnaBandMap[Math.floor(Math.random() * (warnaBandMap.length - 1)) + 1];
            const r2 = warnaBandMap[Math.floor(Math.random() * warnaBandMap.length)];
            const r3 = pengaliBandMap[Math.floor(Math.random() * pengaliBandMap.length)];
            pilihanSet.add(formatOhmRingkas((r1.val * 10 + r2.val) * r3.mult));
        }

        const opsiAcak = Array.from(pilihanSet).sort(() => Math.random() - 0.5);
        grid.innerHTML = '';
        opsiAcak.forEach(teks => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'quiz-opt-btn';
            btn.textContent = teks;
            btn.addEventListener('click', (e) => {
                if (speedSisa <= 0) return;
                if (teks === teksBenar) {
                    speedSkor += 15;
                    document.getElementById('speedScoreText').textContent = speedSkor;
                    buatPercikanListrik(e.clientX, e.clientY);
                    buatSoalSpeedResistor();
                } else {
                    btn.classList.add('wrong');
                    speedSkor = Math.max(0, speedSkor - 5);
                    document.getElementById('speedScoreText').textContent = speedSkor;
                }
            });
            grid.appendChild(btn);
        });
    }

    const btnStartSpeedGame = document.getElementById('btnStartSpeedGame');
    if (btnStartSpeedGame) {
        btnStartSpeedGame.addEventListener('click', () => {
            if (speedTimer) clearInterval(speedTimer);
            speedSisa = 30;
            speedSkor = 0;
            document.getElementById('speedTimerText').textContent = '30d';
            document.getElementById('speedScoreText').textContent = '0';
            btnStartSpeedGame.textContent = '⏱️ Sedang Berlangsung...';
            btnStartSpeedGame.disabled = true;
            buatSoalSpeedResistor();

            speedTimer = setInterval(() => {
                speedSisa--;
                document.getElementById('speedTimerText').textContent = `${speedSisa}d`;
                if (speedSisa <= 0) {
                    clearInterval(speedTimer);
                    speedTimer = null;
                    btnStartSpeedGame.disabled = false;
                    btnStartSpeedGame.textContent = '🔄 Main Lagi (30 Detik)';
                    document.getElementById('speedOptionsGrid').innerHTML =
                        `<div style="grid-column:1/-1; color:var(--primary); font-weight:700; padding:0.8rem;">🏁 Waktu Habis! Skor Akhir Kamu: ${speedSkor} Poin</div>`;
                    if (speedSkor > 0) simpanSkorLeaderboard(speedSkor);
                }
            }, 1000);
        });
    }

    // =========================================================================
    // 24. COUNTDOWN AGENDA KELAS & SUNTIKAN SEMANGAT (BERANDA)
    // =========================================================================
    const AGENDA_STORAGE_KEY = 'agenda_countdown_xte1';
    function muatAgendaTarget() {
        const saved = JSON.parse(localStorage.getItem(AGENDA_STORAGE_KEY) || 'null');
        if (saved && saved.waktu) return saved;
        const defaultDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        return { nama: 'Evaluasi Praktik Bengkel Elektronika', waktu: defaultDate.toISOString() };
    }

    function updateCountdownAgenda() {
        const titleEl = document.getElementById('countdownEventTitle');
        const hEl = document.getElementById('cdHari');
        const jEl = document.getElementById('cdJam');
        const mEl = document.getElementById('cdMenit');
        const dEl = document.getElementById('cdDetik');
        if (!titleEl || !hEl) return;

        const agenda = muatAgendaTarget();
        titleEl.textContent = agenda.nama;
        const diff = new Date(agenda.waktu).getTime() - Date.now();
        if (diff <= 0) {
            hEl.textContent = '00'; jEl.textContent = '00'; mEl.textContent = '00'; dEl.textContent = '00';
            return;
        }
        const hari = Math.floor(diff / (1000 * 60 * 60 * 24));
        const jam = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const menit = Math.floor((diff / (1000 * 60)) % 60);
        const detik = Math.floor((diff / 1000) % 60);
        hEl.textContent = String(hari).padStart(2, '0');
        jEl.textContent = String(jam).padStart(2, '0');
        mEl.textContent = String(menit).padStart(2, '0');
        dEl.textContent = String(detik).padStart(2, '0');
    }
    setInterval(updateCountdownAgenda, 1000);
    updateCountdownAgenda();

    const btnSimpanAgenda = document.getElementById('btnSimpanAgenda');
    if (btnSimpanAgenda) {
        btnSimpanAgenda.addEventListener('click', () => {
            if (!isAdmin) return alert('Hanya pengurus yang dapat mengatur countdown!');
            const nama = document.getElementById('inputNamaAgenda').value.trim();
            const waktu = document.getElementById('inputWaktuAgenda').value;
            if (!nama || !waktu) return alert('Isi nama agenda dan target waktu!');
            localStorage.setItem(AGENDA_STORAGE_KEY, JSON.stringify({ nama, waktu }));
            updateCountdownAgenda();
            tampilkanToast('⏳ Agenda hitung mundur diperbarui!');
        });
    }

    const CHEER_KEY = 'cheer_counter_xte1';
    let cheerCount = parseInt(localStorage.getItem(CHEER_KEY) || '128', 10);
    const cheerTextEl = document.getElementById('cheerCounterText');
    const btnKirimSemangat = document.getElementById('btnKirimSemangat');
    if (cheerTextEl) cheerTextEl.textContent = cheerCount;
    if (btnKirimSemangat) {
        btnKirimSemangat.addEventListener('click', (e) => {
            cheerCount++;
            localStorage.setItem(CHEER_KEY, String(cheerCount));
            if (cheerTextEl) cheerTextEl.textContent = cheerCount;
            buatPercikanListrik(e.clientX, e.clientY);
            tampilkanToast('⚡ +1 Energi untuk X TE 1!');
        });
    }

    // =========================================================================
    // 25. FILTER JENIS KELAMIN DI HALAMAN DAFTAR SISWA
    // =========================================================================
    let filterGenderAktif = 'ALL';
    function terapkanFilterSiswa() {
        const keyword = (document.getElementById('searchSiswa')?.value || '').toLowerCase();
        document.querySelectorAll('#tabelSiswa tbody tr').forEach(tr => {
            const cocokTeks = tr.textContent.toLowerCase().includes(keyword);
            const kolomGender = tr.children[3] ? tr.children[3].textContent.trim() : '';
            const cocokGender = filterGenderAktif === 'ALL' || kolomGender === filterGenderAktif;
            tr.style.display = (cocokTeks && cocokGender) ? '' : 'none';
        });
    }

    document.querySelectorAll('.filter-pill-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.filter-pill-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            filterGenderAktif = this.getAttribute('data-gender') || 'ALL';
            terapkanFilterSiswa();
        });
    });

    if (searchInput) {
        searchInput.addEventListener('input', terapkanFilterSiswa);
        searchInput.addEventListener('keyup', terapkanFilterSiswa);
    }


    // =========================================================================
    // 26. KALKULATOR PEMBAGI TEGANGAN (VOLTAGE DIVIDER)
    // =========================================================================
    const btnHitungVD = document.getElementById('btnHitungVD');
    const btnResetVD = document.getElementById('btnResetVD');
    if (btnHitungVD) {
        btnHitungVD.addEventListener('click', () => {
            const vin = parseFloat(document.getElementById('vdVin').value);
            const r1 = parseFloat(document.getElementById('vdR1').value);
            const r2 = parseFloat(document.getElementById('vdR2').value);
            if (isNaN(vin) || isNaN(r1) || isNaN(r2) || (r1 + r2) === 0 || r1 < 0 || r2 < 0) {
                return alert('Isi V_in, R1, dan R2 dengan nilai valid (R1 + R2 tidak boleh 0).');
            }
            const vout = vin * (r2 / (r1 + r2));
            const arusMa = ((vin / (r1 + r2)) * 1000);
            document.getElementById('hasilVD').innerHTML =
                `V<sub>out</sub> = ${parseFloat(vout.toFixed(4))} Volt <small style="color:var(--text-muted); font-weight:400;">(Arus seri: ${parseFloat(arusMa.toFixed(3))} mA)</small>`;
        });
    }
    if (btnResetVD) {
        btnResetVD.addEventListener('click', () => {
            document.getElementById('vdVin').value = '';
            document.getElementById('vdR1').value = '';
            document.getElementById('vdR2').value = '';
            document.getElementById('hasilVD').innerHTML = 'V<sub>out</sub> = - Volt';
        });
    }

    // =========================================================================
    // 27. KONVERTER SATUAN ELEKTRONIKA
    // =========================================================================
    const opsiSatuanMap = {
        tegangan: [
            { val: 'V', label: 'Volt (V)', faktor: 1 },
            { val: 'mV', label: 'Milivolt (mV)', faktor: 0.001 },
            { val: 'kV', label: 'Kilovolt (kV)', faktor: 1000 }
        ],
        arus: [
            { val: 'A', label: 'Ampere (A)', faktor: 1 },
            { val: 'mA', label: 'Miliampere (mA)', faktor: 0.001 },
            { val: 'uA', label: 'Mikroampere (µA)', faktor: 0.000001 }
        ],
        hambatan: [
            { val: 'Ohm', label: 'Ohm (Ω)', faktor: 1 },
            { val: 'kOhm', label: 'Kilo-ohm (kΩ)', faktor: 1000 },
            { val: 'MOhm', label: 'Mega-ohm (MΩ)', faktor: 1000000 }
        ]
    };

    const selKategoriKonv = document.getElementById('kategoriKonversi');
    const selSatuanAsal = document.getElementById('satuanAsalKonversi');

    function isiPilihanSatuanAsal() {
        if (!selKategoriKonv || !selSatuanAsal) return;
        const daftar = opsiSatuanMap[selKategoriKonv.value] || opsiSatuanMap.tegangan;
        selSatuanAsal.innerHTML = daftar.map(s => `<option value="${s.val}">${s.label}</option>`).join('');
    }

    if (selKategoriKonv) {
        selKategoriKonv.addEventListener('change', isiPilihanSatuanAsal);
        isiPilihanSatuanAsal();
    }

    const btnKonversiSatuan = document.getElementById('btnKonversiSatuan');
    if (btnKonversiSatuan) {
        btnKonversiSatuan.addEventListener('click', () => {
            const kat = selKategoriKonv.value;
            const asal = selSatuanAsal.value;
            const angka = parseFloat(document.getElementById('nilaiKonversi').value);
            const hasilBox = document.getElementById('hasilKonversiList');
            if (isNaN(angka)) return alert('Masukkan angka yang ingin dikonversi!');

            const daftar = opsiSatuanMap[kat];
            const itemAsal = daftar.find(d => d.val === asal) || daftar[0];
            const nilaiDasar = angka * itemAsal.faktor;

            hasilBox.innerHTML = daftar.map(d => {
                const terkonversi = nilaiDasar / d.faktor;
                const fmt = Number(terkonversi.toPrecision(6));
                return `<div style="padding: 2px 0;">• <strong>${d.label}:</strong> <span style="color: var(--primary); font-weight: 700;">${fmt}</span></div>`;
            }).join('');
        });
    }

    // =========================================================================
    // 28. POMODORO TIMER 25 MENIT & SALIN RINGKASAN INFO KELAS
    // =========================================================================
    let pomodoroDetik = 25 * 60;
    let pomodoroInterval = null;

    function updateTampilanPomodoro() {
        const el = document.getElementById('pomodoroTimerDisplay');
        if (!el) return;
        const m = String(Math.floor(pomodoroDetik / 60)).padStart(2, '0');
        const d = String(pomodoroDetik % 60).padStart(2, '0');
        el.textContent = `${m}:${d}`;
    }

    const btnStartPom = document.getElementById('btnStartPomodoro');
    const btnPausePom = document.getElementById('btnPausePomodoro');
    const btnResetPom = document.getElementById('btnResetPomodoro');

    if (btnStartPom) {
        btnStartPom.addEventListener('click', () => {
            if (pomodoroInterval) return;
            pomodoroInterval = setInterval(() => {
                if (pomodoroDetik > 0) {
                    pomodoroDetik--;
                    updateTampilanPomodoro();
                } else {
                    clearInterval(pomodoroInterval);
                    pomodoroInterval = null;
                    alert('🍅 Waktu fokus 25 menit selesai! Saatnya istirahat sebentar.');
                }
            }, 1000);
        });
    }

    if (btnPausePom) {
        btnPausePom.addEventListener('click', () => {
            clearInterval(pomodoroInterval);
            pomodoroInterval = null;
        });
    }

    if (btnResetPom) {
        btnResetPom.addEventListener('click', () => {
            clearInterval(pomodoroInterval);
            pomodoroInterval = null;
            pomodoroDetik = 25 * 60;
            updateTampilanPomodoro();
        });
    }

    const btnSalinInfoKelas = document.getElementById('btnSalinInfoKelas');
    if (btnSalinInfoKelas) {
        btnSalinInfoKelas.addEventListener('click', () => {
            const saldoTeks = document.getElementById('totalSaldo')?.textContent || 'Rp 0';
            const ringkasan = `Portal Kelas X TE 1 - SMKN 1 Japara\nJumlah Siswa: 35 Siswa\nSaldo Kas Terkini: ${saldoTeks}`;
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(ringkasan).then(() => {
                    tampilkanToast('📋 Ringkasan info kelas disalin!');
                }).catch(() => {
                    alert(ringkasan);
                });
            } else {
                alert(ringkasan);
            }
        });
    }

    // =========================================================================
    // 29. SPOTLIGHT KOMPONEN & FAQ ACCORDION DI LANDING PAGE
    // =========================================================================
    const spotlightData = {
        resistor: {
            judul: 'Resistor (Penghambat Arus)',
            deskripsi: 'Membatasi kuat arus listrik dan membagi tegangan pada rangkaian. Nilai hambatannya dapat dibaca dari gelang warna atau kode angka.',
            tags: ['Satuan: Ohm (Ω)', 'Hukum Ohm: V = I × R', 'Gelang 4 & 5 Warna']
        },
        kapasitor: {
            judul: 'Kapasitor (Penyimpan Muatan Listrik)',
            deskripsi: 'Menyimpan energi sementara dalam medan listrik, menyaring riak tegangan (filtering), serta menjaga kestabilan catu daya.',
            tags: ['Satuan: Farad (pF / nF / µF)', 'Perhatikan Polaritas Elco (+/-)', 'Kode 3 Digit']
        },
        multimeter: {
            judul: 'Multimeter (Alat Ukur Utama Bengkel)',
            deskripsi: 'Dipakai untuk mengukur tegangan (AC/DC), kuat arus, hambatan, serta mengecek kontinuitas jalur dan kondisi komponen.',
            tags: ['Cek Skala Sebelum Ukur', 'Probe Merah (+) & Hitam (-)', 'Wajib Kalibrasi/Zero']
        },
        k3: {
            judul: 'K3 & Keselamatan Kerja Bengkel',
            deskripsi: 'Menjaga keamanan diri dan peralatan selama praktik elektronika, otomasi, dan perakitan rangkaian di bengkel maupun laboratorium.',
            tags: ['Gunakan Wearpack & APD', 'Matikan Daya Saat Merakit', 'Rapikan Alat Usai Praktik']
        }
    };

    const spotlightPanel = document.getElementById('landingSpotlightContent');
    function renderSpotlight(topicKey = 'resistor') {
        if (!spotlightPanel) return;
        const item = spotlightData[topicKey] || spotlightData.resistor;
        spotlightPanel.innerHTML = `
            <h3>${item.judul}</h3>
            <p>${item.deskripsi}</p>
            <div class="spotlight-meta">
                ${item.tags.map(t => `<span class="student-pill">${t}</span>`).join('')}
            </div>
        `;
    }

    document.querySelectorAll('.spotlight-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            document.querySelectorAll('.spotlight-tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            renderSpotlight(this.getAttribute('data-topic'));
        });
    });
    renderSpotlight('resistor');

    document.querySelectorAll('.faq-question').forEach(btn => {
        btn.addEventListener('click', function() {
            const item = this.closest('.faq-item');
            if (!item) return;
            const isOpen = item.classList.toggle('open');
            const icon = this.querySelector('.faq-icon');
            if (icon) icon.textContent = isOpen ? '−' : '+';
        });
    });

    // Delegasi cadangan untuk tombol landing agar tetap merespons di semua browser
    document.addEventListener('click', function(e) {
        const landingBtn = e.target.closest('#btnLandingLogin');
        if (landingBtn) {
            e.preventDefault();
            bukaModalLogin();
            return;
        }

        const spotTab = e.target.closest('.spotlight-tab');
        if (spotTab) {
            document.querySelectorAll('.spotlight-tab').forEach(t => t.classList.remove('active'));
            spotTab.classList.add('active');
            renderSpotlight(spotTab.getAttribute('data-topic'));
            return;
        }

        const faqBtn = e.target.closest('.faq-question');
        if (faqBtn) {
            const item = faqBtn.closest('.faq-item');
            if (item) {
                const isOpen = item.classList.toggle('open');
                const icon = faqBtn.querySelector('.faq-icon');
                if (icon) icon.textContent = isOpen ? '−' : '+';
            }
        }
    });

});

function buatLaporanPDF() {
    const nama = document.getElementById('lapNama').value.trim();
    const nis = document.getElementById('lapNis').value.trim();
    const tanggal = document.getElementById('lapTanggal').value;
    const judul = document.getElementById('lapJudul').value.trim();
    const alat = document.getElementById('lapAlat').value.trim();
    const dataRaw = document.getElementById('lapData').value.trim();
    const kesimpulan = document.getElementById('lapKesimpulan').value.trim();

    if (!nama || !judul || !dataRaw) {
        alert('⚠️ Harap isi minimal Nama Siswa, Judul Praktikum, dan Data Hasil Pengukuran!');
        return;
    }

    if (typeof html2pdf === 'undefined') {
        alert('⚠️ Library PDF sedang dimuat atau koneksi terputus. Coba ulangi beberapa detik lagi.');
        return;
    }

    document.getElementById('outNama').innerText = nama;
    document.getElementById('outTtdNama').innerText = nama;
    document.getElementById('outNis').innerText = nis || '-';
    document.getElementById('outTanggal').innerText = tanggal || '-';
    document.getElementById('outJudul').innerText = judul;
    document.getElementById('outAlat').innerText = alat || '-';
    document.getElementById('outKesimpulan').innerText = kesimpulan || '-';

    const tbody = document.getElementById('outTabelData');
    tbody.innerHTML = '';
    const barisData = dataRaw.split('\n');

    barisData.forEach((baris, index) => {
        if (baris.trim() !== '') {
            const kolom = baris.split('|');
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td style="text-align: center;">${index + 1}</td>
                <td>${(kolom[0] || '-').trim()}</td>
                <td>${(kolom[1] || '-').trim()}</td>
                <td>${(kolom[2] || '-').trim()}</td>
            `;
            tbody.appendChild(tr);
        }
    });

    const elemen = document.getElementById('template-pdf');
    const opsi = {
        margin: 10,
        filename: `Laporan_Praktik_${nama.replace(/\s+/g, '_')}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    html2pdf().set(opsi).from(elemen).save();
}

function eksporKasKeCSV() {
    const daftarRiwayat = document.getElementById('riwayatKas');
    const totalSaldoEl = document.getElementById('totalSaldo');

    if (!daftarRiwayat) {
        alert('⚠️ Elemen riwayat kas tidak ditemukan!');
        return;
    }

    const itemList = daftarRiwayat.querySelectorAll('li:not(.kosong-info)');
    if (itemList.length === 0) {
        alert('⚠️ Riwayat transaksi kas masih kosong untuk diekspor.');
        return;
    }

    let isiCSV = ['"No";"Detail Transaksi"'];
    itemList.forEach((item, index) => {
        let teksItem = item.innerText
            .replace(/🗑️|Hapus|×/g, '')
            .replace(/(\r\n|\n|\r)/gm, ' - ')
            .replace(/\s+/g, ' ')
            .trim()
            .replace(/"/g, '""');
        isiCSV.push(`"${index + 1}";"${teksItem}"`);
    });

    const saldoSekarang = totalSaldoEl ? totalSaldoEl.innerText.trim() : 'Rp 0';
    isiCSV.push('""');
    isiCSV.push(`"Total Saldo Saat Ini";"${saldoSekarang}"`);

    const hasilTeks = isiCSV.join('\n');

    try {
        const blob = new Blob(['\uFEFF' + hasilTeks], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Rekap_Kas_X_TE_1_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    } catch (e) {
        console.error(e);
    }

    if (navigator.clipboard) {
        navigator.clipboard.writeText(hasilTeks).then(() => {
            alert('✅ Data rekap kas berhasil diproses!\n\nJika file tidak otomatis terunduh, data juga sudah otomatis DISALIN ke clipboard dan siap ditempel (Paste) ke Excel / Google Sheets / WA.');
        }).catch(() => {});
    }
}

function tutupLightbox(e) {
    if (e.target.id === 'galleryLightbox') {
        e.target.style.display = 'none';
    }
}

window.addEventListener('scroll', () => {
    const btnTop = document.getElementById('btnScrollTop');
    if (!btnTop) return;

    if (document.body.scrollTop > 250 || document.documentElement.scrollTop > 250) {
        btnTop.style.display = 'block';
    } else {
        btnTop.style.display = 'none';
    }
});

function scrollToTop() {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

// =========================================================================
// 30. VALIDASI LOKASI GPS SEKOLAH & OTOMATIS HADIR (H) SAAT SISWA DI SEKOLAH
// =========================================================================
document.addEventListener('DOMContentLoaded', function() {
    const LOKASI_SEKOLAH_KEY = 'lokasi_sekolah_xte1_v1';
    const DEFAULT_LOKASI_SEKOLAH = {
        lat: -6.8452,
        lng: 108.5156,
        radiusMeter: 150
    };

    let configLokasiSekolah = muatConfigLokasiSekolahLocal();
    let posisiPenggunaSaatIni = null; // { lat, lng, accuracy, jarakMeter, diDalamArea, timestamp }

    function muatConfigLokasiSekolahLocal() {
        try {
            const saved = JSON.parse(localStorage.getItem(LOKASI_SEKOLAH_KEY) || 'null');
            if (saved && typeof saved.lat === 'number' && typeof saved.lng === 'number' && typeof saved.radiusMeter === 'number') {
                return saved;
            }
        } catch (e) {}
        return { ...DEFAULT_LOKASI_SEKOLAH };
    }

    async function muatConfigLokasiSekolahOnline() {
        try {
            const res = await fetch('https://web-xte1-default-rtdb.firebaseio.com/pengaturan/lokasi_sekolah.json');
            if (res.ok) {
                const data = await res.json();
                if (data && typeof data.lat === 'number' && typeof data.lng === 'number') {
                    configLokasiSekolah = {
                        lat: Number(data.lat),
                        lng: Number(data.lng),
                        radiusMeter: Math.max(20, Number(data.radiusMeter) || 150)
                    };
                    localStorage.setItem(LOKASI_SEKOLAH_KEY, JSON.stringify(configLokasiSekolah));
                    perbaruiJarakPosisiSaatIni();
                    renderInfoLokasiSekolah();
                    kunciTombolHadirBerdasarkanLokasi();
                    await prosesAutoHadirSiswaJikaDiSekolah(false);
                }
            }
        } catch (e) {
            console.warn('Menggunakan konfigurasi lokasi sekolah lokal:', e);
        }
    }

    async function simpanConfigLokasiSekolah(baru) {
        configLokasiSekolah = {
            lat: Number(baru.lat),
            lng: Number(baru.lng),
            radiusMeter: Math.max(20, Number(baru.radiusMeter) || 150)
        };
        localStorage.setItem(LOKASI_SEKOLAH_KEY, JSON.stringify(configLokasiSekolah));

        const token = sessionStorage.getItem('fb_id_token') || '';
        if (token) {
            try {
                await fetch(`https://web-xte1-default-rtdb.firebaseio.com/pengaturan/lokasi_sekolah.json?auth=${encodeURIComponent(token)}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(configLokasiSekolah)
                });
            } catch (e) {
                console.warn('Gagal menyinkronkan lokasi sekolah ke Firebase:', e);
            }
        }

        perbaruiJarakPosisiSaatIni();
        renderInfoLokasiSekolah();
        kunciTombolHadirBerdasarkanLokasi();
        await prosesAutoHadirSiswaJikaDiSekolah(false);
    }

    function perbaruiJarakPosisiSaatIni() {
        if (!posisiPenggunaSaatIni) return;
        const jarak = hitungJarakMeter(
            posisiPenggunaSaatIni.lat,
            posisiPenggunaSaatIni.lng,
            configLokasiSekolah.lat,
            configLokasiSekolah.lng
        );
        posisiPenggunaSaatIni.jarakMeter = jarak;
        posisiPenggunaSaatIni.diDalamArea = jarak <= configLokasiSekolah.radiusMeter;
    }

    function hitungJarakMeter(lat1, lon1, lat2, lon2) {
        const R = 6371000;
        const toRad = (deg) => (deg * Math.PI) / 180;
        const dLat = toRad(lat2 - lat1);
        const dLon = toRad(lon2 - lon1);
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    function cekStatusSekretarisAktif() {
        return sessionStorage.getItem('sekretaris_xte1') === 'true' && !!(sessionStorage.getItem('fb_id_token') || '');
    }

    function getSesiSiswaAktif() {
        try {
            const sesi = JSON.parse(sessionStorage.getItem('user_login_xte1') || 'null');
            if (sesi && sesi.role === 'siswa' && sesi.nis) return sesi;
        } catch (e) {}
        return null;
    }

    // Jika siswa login & berada di area sekolah, status absensinya otomatis diubah menjadi Hadir (H)
    async function prosesAutoHadirSiswaJikaDiSekolah(tampilkanInfoSudahHadir = false) {
        if (!posisiPenggunaSaatIni || !posisiPenggunaSaatIni.diDalamArea) return false;
        const sesiSiswa = getSesiSiswaAktif();
        if (!sesiSiswa || !window.absensiXte1) return false;

        try {
            const hasil = await window.absensiXte1.setStatusSiswaOtomatisHadir(sesiSiswa.nis);
            if (hasil && hasil.ok) {
                if (!hasil.already) {
                    tampilkanToast(`✅ Kehadiran otomatis tercatat: ${hasil.nama} (Hadir)`);
                } else if (tampilkanInfoSudahHadir) {
                    tampilkanToast(`✅ ${hasil.nama} sudah tercatat Hadir (H) hari ini.`);
                }
                return true;
            }
        } catch (err) {
            console.error('Gagal mencatat hadir otomatis:', err);
        }
        return false;
    }

    function renderInfoLokasiSekolah() {
        const statusEl = document.getElementById('statusLokasiSekolah');
        const detailEl = document.getElementById('detailJarakSekolah');
        const panelAdminEl = document.getElementById('pengaturanLokasiSekolah');
        const inputLat = document.getElementById('inputLatSekolah');
        const inputLng = document.getElementById('inputLngSekolah');
        const inputRad = document.getElementById('inputRadiusSekolah');

        if (panelAdminEl) {
            panelAdminEl.style.display = cekStatusSekretarisAktif() ? 'block' : 'none';
        }
        if (inputLat && document.activeElement !== inputLat) inputLat.value = configLokasiSekolah.lat;
        if (inputLng && document.activeElement !== inputLng) inputLng.value = configLokasiSekolah.lng;
        if (inputRad && document.activeElement !== inputRad) inputRad.value = configLokasiSekolah.radiusMeter;

        if (!statusEl || !detailEl) return;

        const sesiSiswa = getSesiSiswaAktif();

        if (!posisiPenggunaSaatIni) {
            statusEl.textContent = sesiSiswa
                ? '📍 Klik "Cek Lokasi GPS" untuk verifikasi kehadiran otomatis saat berada di sekolah.'
                : '📍 Lokasi belum diverifikasi. Klik "Cek Lokasi GPS" sebelum menandai status Hadir (H).';
            statusEl.style.color = '#fbbf24';
            detailEl.innerHTML = `Koordinat Sekolah: ${configLokasiSekolah.lat.toFixed(6)}, ${configLokasiSekolah.lng.toFixed(6)} • Radius: <strong>${configLokasiSekolah.radiusMeter}m</strong>`;
            return;
        }

        const jarakBulat = Math.round(posisiPenggunaSaatIni.jarakMeter);
        const akurasiBulat = Math.round(posisiPenggunaSaatIni.accuracy || 0);

        if (posisiPenggunaSaatIni.diDalamArea) {
            statusEl.textContent = sesiSiswa
                ? `✅ Terverifikasi di area sekolah (${jarakBulat}m). Status kehadiran Anda otomatis Hadir (H).`
                : `✅ Terverifikasi di area sekolah (${jarakBulat}m dari titik sekolah). Status Hadir (H) diizinkan.`;
            statusEl.style.color = '#34d399';
        } else {
            statusEl.textContent = `❌ Di luar area sekolah (${jarakBulat}m dari titik sekolah, batas ${configLokasiSekolah.radiusMeter}m). Status Hadir (H) dikunci.`;
            statusEl.style.color = '#fda4af';
        }
        detailEl.innerHTML = `Akurasi GPS: ±${akurasiBulat}m • Target: ${configLokasiSekolah.lat.toFixed(6)}, ${configLokasiSekolah.lng.toFixed(6)} • Radius: <strong>${configLokasiSekolah.radiusMeter}m</strong>`;
    }

    function kunciTombolHadirBerdasarkanLokasi() {
        const aktifSekretaris = cekStatusSekretarisAktif();
        const bolehHadirLokasi = !!(posisiPenggunaSaatIni && posisiPenggunaSaatIni.diDalamArea);

        document.querySelectorAll('#bodyAbsensi .btn-status[data-st="H"]').forEach(btn => {
            if (!aktifSekretaris) return;
            if (!bolehHadirLokasi) {
                btn.disabled = true;
                btn.style.opacity = '0.45';
                btn.style.cursor = 'not-allowed';
                btn.title = 'Status Hadir (H) hanya bisa dipilih saat berada di lokasi sekolah (klik Cek Lokasi GPS)';
            } else {
                btn.disabled = false;
                btn.style.opacity = '1';
                btn.style.cursor = 'pointer';
                btn.title = 'Tandai Hadir (Terverifikasi di lokasi sekolah)';
            }
        });
    }

    function cekLokasiGpsSekolah(tampilkanPesan = true) {
        return new Promise((resolve) => {
            if (!navigator.geolocation) {
                if (tampilkanPesan) alert('Browser atau perangkat ini tidak mendukung GPS / Geolocation.');
                resolve(null);
                return;
            }

            const btnCek = document.getElementById('btnCekLokasiSekolah');
            const btnPakai = document.getElementById('btnPakaiPosisiSekarang');
            if (btnCek) {
                btnCek.disabled = true;
                btnCek.textContent = '⏳ Mendeteksi...';
            }
            if (btnPakai) {
                btnPakai.disabled = true;
                btnPakai.textContent = '⏳ Mengambil GPS...';
            }

            navigator.geolocation.getCurrentPosition(
                async (pos) => {
                    const lat = pos.coords.latitude;
                    const lng = pos.coords.longitude;
                    const accuracy = pos.coords.accuracy || 0;
                    const jarakMeter = hitungJarakMeter(lat, lng, configLokasiSekolah.lat, configLokasiSekolah.lng);
                    const diDalamArea = jarakMeter <= configLokasiSekolah.radiusMeter;

                    posisiPenggunaSaatIni = {
                        lat,
                        lng,
                        accuracy,
                        jarakMeter,
                        diDalamArea,
                        timestamp: Date.now()
                    };

                    renderInfoLokasiSekolah();
                    kunciTombolHadirBerdasarkanLokasi();

                    const terabsenOtomatis = await prosesAutoHadirSiswaJikaDiSekolah(tampilkanPesan);

                    if (btnCek) {
                        btnCek.disabled = false;
                        btnCek.textContent = '📡 Cek Lokasi GPS';
                    }
                    if (btnPakai) {
                        btnPakai.disabled = false;
                        btnPakai.textContent = '📌 Pakai Lokasi Saya';
                    }

                    if (tampilkanPesan) {
                        if (diDalamArea) {
                            if (!terabsenOtomatis) {
                                tampilkanToast(`✅ Berada di area sekolah (${Math.round(jarakMeter)}m)`);
                            }
                        } else {
                            alert(`⚠️ Lokasi Anda berjarak sekitar ${Math.round(jarakMeter)}m dari titik sekolah (batas ${configLokasiSekolah.radiusMeter}m). Status Hadir (H) hanya berlaku di area sekolah.`);
                        }
                    }
                    resolve(posisiPenggunaSaatIni);
                },
                (err) => {
                    if (btnCek) {
                        btnCek.disabled = false;
                        btnCek.textContent = '📡 Cek Lokasi GPS';
                    }
                    if (btnPakai) {
                        btnPakai.disabled = false;
                        btnPakai.textContent = '📌 Pakai Lokasi Saya';
                    }

                    let pesanErr = 'Gagal mengambil lokasi GPS.';
                    if (err && err.code === 1) pesanErr = 'Izin lokasi GPS ditolak. Aktifkan izin lokasi browser lalu coba lagi.';
                    else if (err && err.code === 2) pesanErr = 'Sinyal GPS tidak tersedia. Pastikan GPS / Lokasi HP aktif.';
                    else if (err && err.code === 3) pesanErr = 'Waktu deteksi GPS habis. Silakan coba lagi.';

                    if (tampilkanPesan) alert(`⚠️ ${pesanErr}`);
                    resolve(null);
                },
                { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
            );
        });
    }

    const btnCekLokasiSekolah = document.getElementById('btnCekLokasiSekolah');
    if (btnCekLokasiSekolah) {
        btnCekLokasiSekolah.addEventListener('click', () => cekLokasiGpsSekolah(true));
    }

    const btnPakaiPosisiSekarang = document.getElementById('btnPakaiPosisiSekarang');
    if (btnPakaiPosisiSekarang) {
        btnPakaiPosisiSekarang.addEventListener('click', async () => {
            if (!cekStatusSekretarisAktif()) {
                return alert('Hanya sekretaris / pengurus yang dapat mengatur koordinat sekolah!');
            }
            const pos = await cekLokasiGpsSekolah(false);
            if (!pos) return;

            const inputLat = document.getElementById('inputLatSekolah');
            const inputLng = document.getElementById('inputLngSekolah');
            if (inputLat) inputLat.value = pos.lat.toFixed(6);
            if (inputLng) inputLng.value = pos.lng.toFixed(6);

            tampilkanToast(`📌 Lokasi terdeteksi (${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}). Klik "Simpan Lokasi" untuk menerapkan.`);
        });
    }

    const btnSimpanLokasiSekolah = document.getElementById('btnSimpanLokasiSekolah');
    if (btnSimpanLokasiSekolah) {
        btnSimpanLokasiSekolah.addEventListener('click', async () => {
            if (!cekStatusSekretarisAktif()) {
                return alert('Hanya sekretaris / pengurus yang dapat menyimpan lokasi sekolah!');
            }
            const latVal = parseFloat(document.getElementById('inputLatSekolah')?.value);
            const lngVal = parseFloat(document.getElementById('inputLngSekolah')?.value);
            const radVal = parseFloat(document.getElementById('inputRadiusSekolah')?.value);

            if (isNaN(latVal) || latVal < -90 || latVal > 90 || isNaN(lngVal) || lngVal < -180 || lngVal > 180) {
                return alert('Masukkan nilai Latitude (-90 s.d. 90) dan Longitude (-180 s.d. 180) yang valid!');
            }
            if (isNaN(radVal) || radVal < 20) {
                return alert('Radius sekolah minimal 20 meter!');
            }

            btnSimpanLokasiSekolah.disabled = true;
            btnSimpanLokasiSekolah.textContent = '⏳ Menyimpan...';
            try {
                await simpanConfigLokasiSekolah({ lat: latVal, lng: lngVal, radiusMeter: radVal });
                alert('✅ Koordinat dan radius lokasi sekolah berhasil disimpan!');
            } finally {
                btnSimpanLokasiSekolah.disabled = false;
                btnSimpanLokasiSekolah.textContent = '💾 Simpan Lokasi';
            }
        });
    }

    // Otomatis cek GPS saat siswa berhasil login atau membuka menu Absensi
    const formLoginSiswaEl = document.getElementById('formLoginSiswa');
    if (formLoginSiswaEl) {
        formLoginSiswaEl.addEventListener('submit', () => {
            setTimeout(() => {
                if (getSesiSiswaAktif()) {
                    cekLokasiGpsSekolah(false);
                }
            }, 400);
        });
    }

    document.querySelectorAll('[data-page="absensi"]').forEach(navEl => {
        navEl.addEventListener('click', () => {
            if (getSesiSiswaAktif()) {
                cekLokasiGpsSekolah(false);
            }
        });
    });

    const bodyAbsensiEl = document.getElementById('bodyAbsensi');
    if (bodyAbsensiEl) {
        const observerAbsensi = new MutationObserver(() => {
            renderInfoLokasiSekolah();
            kunciTombolHadirBerdasarkanLokasi();
        });
        observerAbsensi.observe(bodyAbsensiEl, { childList: true });
    }

    const btnToggleSek = document.getElementById('btnToggleSekretaris');
    if (btnToggleSek) {
        btnToggleSek.addEventListener('click', () => {
            setTimeout(() => {
                renderInfoLokasiSekolah();
                kunciTombolHadirBerdasarkanLokasi();
            }, 300);
        });
    }

    renderInfoLokasiSekolah();
    kunciTombolHadirBerdasarkanLokasi();
    muatConfigLokasiSekolahOnline().then(() => {
        if (getSesiSiswaAktif()) {
            cekLokasiGpsSekolah(false);
        }
    });
});

function tampilkanToast(pesan, durasi = 3000) {
    const toast = document.getElementById('toastNotif');
    if (!toast) return;

    toast.innerText = pesan;
    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
    }, durasi);
}

function tutupBannerAdmin() {
    const banner = document.getElementById('adminStatusBanner');
    if (banner) banner.style.display = 'none';
}

function konfirmasiModern(pesan, callbackYa) {
    const overlay = document.getElementById('customConfirmOverlay');
    const msgEl = document.getElementById('customConfirmMessage');
    const btnYes = document.getElementById('customConfirmYes');
    const btnNo = document.getElementById('customConfirmNo');

    if (!overlay) {
        if (confirm(pesan)) callbackYa();
        return;
    }

    msgEl.innerText = pesan;
    overlay.style.display = 'flex';

    btnYes.onclick = function() {
        overlay.style.display = 'none';
        if (typeof callbackYa === 'function') callbackYa();
    };

    btnNo.onclick = function() {
        overlay.style.display = 'none';
    };
}


function tutupModalIdCard(e) {
    if (e.target.id === 'idCardModalOverlay') {
        e.target.style.display = 'none';
    }
}
