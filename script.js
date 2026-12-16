document.addEventListener('DOMContentLoaded', function() {
    window.PORTAL_XTE1_VERSION = 'v8.2';
    console.log('Portal X TE 1 v8.2 aktif');

    const FIREBASE_DB_URL = 'https://web-xte1-default-rtdb.firebaseio.com';
    const FIREBASE_API_KEY = 'AIzaSyAXURScWjUXx_e_No5qjG9rSSOZGHshmKE';
    const WORKER_TELEGRAM_URL = 'https://we-xte1.kaysarandi14.workers.dev/';

    function getAuthToken() {
        return sessionStorage.getItem('fb_id_token') || '';
    }

    let isAdmin = sessionStorage.getItem('admin_xte1') === 'true' && !!getAuthToken();
    let isSekretaris = sessionStorage.getItem('sekretaris_xte1') === 'true' && !!getAuthToken();
    const circuitCanvases = [];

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
    };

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

    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.tab-btn, .tab-content').forEach(el => el.classList.remove('active'));
            this.classList.add('active');
            const tabTarget = document.getElementById(this.getAttribute('data-tab'));
            if (tabTarget) tabTarget.classList.add('active');
        });
    });

    const searchInput = document.getElementById("searchSiswa");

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

    const loginOverlay = document.getElementById('loginOverlay');
    const labelUserAktif = document.getElementById('labelUserAktif');
    const btnLogout = document.getElementById('btnLogout');
    const btnOpenLogin = document.getElementById('btnOpenLogin');
    const btnCloseLogin = document.getElementById('btnCloseLogin');

    function bukaModalLogin() {
        if (!loginOverlay) return;
        loginOverlay.classList.remove('hidden');
        loginOverlay.style.display = 'flex';
    }

    function tutupModalLogin() {
        if (!loginOverlay) return;
        loginOverlay.classList.add('hidden');
        loginOverlay.style.display = 'none';
    }

    if (btnOpenLogin && loginOverlay) {
        btnOpenLogin.addEventListener('click', function(e) {
            e.preventDefault();
            bukaModalLogin();
        });
    }

    if (btnCloseLogin && loginOverlay) {
        btnCloseLogin.addEventListener('click', function(e) {
            e.preventDefault();
            tutupModalLogin();
        });
        loginOverlay.addEventListener('click', function(e) {
            if (e.target === loginOverlay) {
                tutupModalLogin();
            }
        });
    }

    const btnLandingLogin = document.getElementById('btnLandingLogin');
    if (btnLandingLogin && loginOverlay) {
        btnLandingLogin.addEventListener('click', function(e) {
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
            const emailInput = document.getElementById('inputUserAdmin').value.trim();
            const passInput = document.getElementById('inputPinAdmin').value.trim();

            if (!emailInput || !passInput) {
                return alert('Lengkapi Email dan Password pengurus!');
            }

            const submitBtn = formLoginAdmin.querySelector('button[type="submit"]');
            if (submitBtn) submitBtn.disabled = true;

            try {
                await loginFirebaseAuth(emailInput, passInput);
                const namaBagian = emailInput.split('@')[0] || 'Pengurus';
                sessionStorage.setItem('user_login_xte1', JSON.stringify({
                    role: 'admin',
                    email: emailInput,
                    nama: namaBagian
                }));
                document.getElementById('inputUserAdmin').value = '';
                document.getElementById('inputPinAdmin').value = '';
                terapkanSesiLogin();
                alert('Login Pengurus Berhasil!');
            } catch (err) {
                alert(err.message);
            } finally {
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    }

    if (btnLogout) {
        btnLogout.addEventListener('click', function(e) {
            e.preventDefault();
            sessionStorage.removeItem('user_login_xte1');
            sessionStorage.removeItem('admin_xte1');
            sessionStorage.removeItem('sekretaris_xte1');
            sessionStorage.removeItem('fb_id_token');
            sessionStorage.removeItem('fb_refresh_token');
            tutupBannerAdmin();
            terapkanSesiLogin();
            alert('Anda telah keluar dari akun.');
        });
    }

    terapkanSesiLogin();
    muatSoalKuis();

    window.addEventListener('scroll', function() {
        const btnTop = document.getElementById('btnScrollTop');
        if (btnTop) {
            btnTop.style.display = (window.scrollY > 300) ? 'block' : 'none';
        }
    });

    window.scrollToTop = function() {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.tampilkanToast = function(pesan) {
        const toast = document.getElementById('toastNotif');
        if (!toast) return;
        toast.textContent = pesan;
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
        }, 2800);
    };

    window.konfirmasiModern = function(pesan, onYa) {
        const overlay = document.getElementById('customConfirmOverlay');
        const msgEl = document.getElementById('customConfirmMessage');
        const btnYes = document.getElementById('customConfirmYes');
        const btnNo = document.getElementById('customConfirmNo');

        if (!overlay) {
            if (confirm(pesan) && typeof onYa === 'function') onYa();
            return;
        }

        msgEl.textContent = pesan;
        overlay.style.display = 'flex';

        const tutup = () => { overlay.style.display = 'none'; };

        btnYes.onclick = function() {
            tutup();
            if (typeof onYa === 'function') onYa();
        };

        btnNo.onclick = tutup;
        overlay.onclick = function(e) {
            if (e.target === overlay) tutup();
        };
    };

    window.tutupBannerAdmin = function() {
        const banner = document.getElementById('adminStatusBanner');
        if (banner) banner.style.display = 'none';
    };

    window.tutupLightbox = function(e) {
        const lb = document.getElementById('galleryLightbox');
        if (e.target === lb && lb) {
            lb.style.display = 'none';
        }
    };

    const topikElektronikaLanding = {
        resistor: {
            judul: '🎨 Resistor (Hambatan Tetap & Gelang Warna)',
            deskripsi: 'Digunakan untuk membatasi arus listrik dan membagi tegangan pada rangkaian. Nilai hambatannya dibaca melalui kode gelang warna (Satuan Ohm / Ω) beserta batas toleransinya.',
            poin: ['Satuan: Ohm (Ω), kΩ, MΩ', 'Contoh 4 Gelang: Cokelat-Hitam-Merah-Emas = 1 kΩ ±5%', 'Tidak berpolaritas']
        },
        kapasitor: {
            judul: '🔋 Kapasitor (Penyimpan Muatan Listrik)',
            deskripsi: 'Menyimpan energi listrik sementara dalam medan listrik, menyaring riak tegangan (filtering), dan meneruskan sinyal AC sambil memblokir komponen DC.',
            poin: ['Satuan: Farad (F), µF, nF, pF', 'Elco memiliki polaritas (+ / -)', 'Kode 104 = 100.000 pF = 100 nF']
        },
        multimeter: {
            judul: '🎛️ Multimeter (Alat Ukur Utama Bengkel)',
            deskripsi: 'Mengukur tegangan DC/AC (Volt), arus listrik (Ampere), dan hambatan (Ohm), serta mengecek kontinuitas jalur kabel dan kondisi komponen.',
            poin: ['Ukur Tegangan: diparalel', 'Ukur Arus: diserikan', 'Selalu cek batas ukur sebelum menyentuh probe']
        },
        k3: {
            judul: '🦺 Keselamatan & Kesehatan Kerja (K3 Bengkel)',
            deskripsi: 'Keselamatan saat praktik di laboratorium/bengkel adalah prioritas utama agar terhindar dari sengatan listrik, panas solder, maupun kecelakaan kerja.',
            poin: ['Gunakan wearpack & sepatu tertutup', 'Jaga area kerja tetap kering & rapi', 'Matikan sumber daya sebelum mengubah rangkaian']
        }
    };

    function renderSpotlightTopik(topikKey) {
        const panel = document.getElementById('landingSpotlightContent');
        const data = topikElektronikaLanding[topikKey];
        if (!panel || !data) return;

        panel.innerHTML = `
            <h3>${data.judul}</h3>
            <p>${data.deskripsi}</p>
            <div class="spotlight-meta">
                ${data.poin.map(item => `<span class="student-pill">${item}</span>`).join('')}
            </div>
        `;
    }

    document.querySelectorAll('.spotlight-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            document.querySelectorAll('.spotlight-tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            renderSpotlightTopik(this.getAttribute('data-topic'));
        });
    });
    renderSpotlightTopik('resistor');

    document.querySelectorAll('.faq-question').forEach(btn => {
        btn.addEventListener('click', function() {
            const item = this.closest('.faq-item');
            if (!item) return;
            const isOpen = item.classList.contains('open');
            item.classList.toggle('open', !isOpen);
            const icon = item.querySelector('.faq-icon');
            if (icon) icon.textContent = !isOpen ? '−' : '+';
        });
    });

    const LOKASI_DEFAULT_SEKOLAH = {
        lat: -6.8450,
        lng: 108.5150,
        radiusMeter: 150
    };

    let lokasiSekolah = { ...LOKASI_DEFAULT_SEKOLAH };
    let posisiPenggunaSaatIni = {
        lat: null,
        lng: null,
        jarakMeter: null,
        diDalamArea: false,
        sudahDicek: false
    };

    function muatLokasiSekolah() {
        try {
            const tersimpan = JSON.parse(localStorage.getItem('lokasi_sekolah_xte1') || 'null');
            if (tersimpan && typeof tersimpan.lat === 'number' && typeof tersimpan.lng === 'number') {
                lokasiSekolah = {
                    lat: tersimpan.lat,
                    lng: tersimpan.lng,
                    radiusMeter: Number(tersimpan.radiusMeter) > 0 ? Number(tersimpan.radiusMeter) : LOKASI_DEFAULT_SEKOLAH.radiusMeter
                };
            }
        } catch (e) {
            console.warn('Gagal memuat lokasi sekolah tersimpan:', e);
        }

        const inputLat = document.getElementById('inputLatSekolah');
        const inputLng = document.getElementById('inputLngSekolah');
        const inputRad = document.getElementById('inputRadiusSekolah');
        const labelRad = document.getElementById('labelRadiusSekolah');

        if (inputLat) inputLat.value = lokasiSekolah.lat;
        if (inputLng) inputLng.value = lokasiSekolah.lng;
        if (inputRad) inputRad.value = lokasiSekolah.radiusMeter;
        if (labelRad) labelRad.textContent = lokasiSekolah.radiusMeter;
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
        return Math.round(R * c);
    }

    function kunciTombolHadirBerdasarkanLokasi() {
        const tombolHadir = document.querySelectorAll('.btn-status[data-st="H"]');
        tombolHadir.forEach(btn => {
            if (!isSekretaris) {
                btn.disabled = true;
                btn.style.opacity = '0.65';
                btn.style.cursor = 'not-allowed';
                btn.title = 'Aktifkan Mode Sekretaris terlebih dahulu';
                return;
            }
            if (!posisiPenggunaSaatIni.diDalamArea) {
                btn.disabled = true;
                btn.style.opacity = '0.45';
                btn.style.cursor = 'not-allowed';
                btn.title = 'Status Hadir (H) terkunci: Anda harus berada di area sekolah';
            } else {
                btn.disabled = false;
                btn.style.opacity = '1';
                btn.style.cursor = 'pointer';
                btn.title = 'Tandai Hadir (Di dalam area sekolah)';
            }
        });
    }

    function perbaruiTampilanStatusLokasi() {
        const statusEl = document.getElementById('statusLokasiSekolah');
        const detailEl = document.getElementById('detailJarakSekolah');
        const panelAdminEl = document.getElementById('pengaturanLokasiSekolah');
        const labelRad = document.getElementById('labelRadiusSekolah');

        if (labelRad) labelRad.textContent = lokasiSekolah.radiusMeter;
        if (panelAdminEl) panelAdminEl.style.display = isSekretaris ? 'block' : 'none';

        if (!statusEl || !detailEl) return;

        if (!posisiPenggunaSaatIni.sudahDicek) {
            statusEl.textContent = '⚠️ Lokasi belum divalidasi. Klik "Cek Lokasi GPS" untuk membuka tombol Hadir (H).';
            statusEl.style.color = '#fbbf24';
            detailEl.textContent = `Koordinat Sekolah: ${lokasiSekolah.lat.toFixed(5)}, ${lokasiSekolah.lng.toFixed(5)} • Radius: ${lokasiSekolah.radiusMeter}m`;
        } else if (posisiPenggunaSaatIni.diDalamArea) {
            statusEl.textContent = `✅ Di dalam area sekolah (Jarak ±${posisiPenggunaSaatIni.jarakMeter}m dari titik sekolah). Tombol Hadir (H) aktif.`;
            statusEl.style.color = '#10b981';
            detailEl.textContent = `Batas Radius: ${lokasiSekolah.radiusMeter}m • Status Validasi: Terverifikasi`;
        } else {
            statusEl.textContent = `❌ Di luar area sekolah (Jarak ±${posisiPenggunaSaatIni.jarakMeter}m, batas ${lokasiSekolah.radiusMeter}m). Tombol Hadir (H) dikunci.`;
            statusEl.style.color = '#f43f5e';
            detailEl.textContent = `Koordinat Anda: ${posisiPenggunaSaatIni.lat.toFixed(5)}, ${posisiPenggunaSaatIni.lng.toFixed(5)}`;
        }

        kunciTombolHadirBerdasarkanLokasi();
    }

    function cekLokasiGPS(callbackSelesai) {
        const statusEl = document.getElementById('statusLokasiSekolah');
        if (!navigator.geolocation) {
            if (statusEl) {
                statusEl.textContent = '❌ Browser/perangkat tidak mendukung Geolocation GPS.';
                statusEl.style.color = '#f43f5e';
            }
            posisiPenggunaSaatIni.sudahDicek = true;
            posisiPenggunaSaatIni.diDalamArea = false;
            kunciTombolHadirBerdasarkanLokasi();
            if (typeof callbackSelesai === 'function') callbackSelesai(false);
            return;
        }

        if (statusEl) {
            statusEl.textContent = '📡 Sedang mengambil koordinat GPS Anda...';
            statusEl.style.color = '#38bdf8';
        }

        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const userLat = pos.coords.latitude;
                const userLng = pos.coords.longitude;
                const jarak = hitungJarakMeter(userLat, userLng, lokasiSekolah.lat, lokasiSekolah.lng);
                const diDalam = jarak <= lokasiSekolah.radiusMeter;

                posisiPenggunaSaatIni = {
                    lat: userLat,
                    lng: userLng,
                    jarakMeter: jarak,
                    diDalamArea: diDalam,
                    sudahDicek: true
                };

                perbaruiTampilanStatusLokasi();
                if (typeof callbackSelesai === 'function') callbackSelesai(diDalam);
            },
            (err) => {
                posisiPenggunaSaatIni.sudahDicek = true;
                posisiPenggunaSaatIni.diDalamArea = false;
                if (statusEl) {
                    const pesanErr = err.code === 1
                        ? '❌ Izin lokasi GPS ditolak. Izinkan akses lokasi di browser untuk absen Hadir (H).'
                        : '❌ Gagal mendapatkan lokasi GPS. Pastikan GPS aktif lalu coba lagi.';
                    statusEl.textContent = pesanErr;
                    statusEl.style.color = '#f43f5e';
                }
                kunciTombolHadirBerdasarkanLokasi();
                if (typeof callbackSelesai === 'function') callbackSelesai(false);
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
    }

    const _renderAbsensiAsli = renderAbsensi;
    renderAbsensi = function() {
        _renderAbsensiAsli();
        kunciTombolHadirBerdasarkanLokasi();
        perbaruiTampilanStatusLokasi();
    };

    function pastikanSekretarisAktif() {
        if (!isSekretaris) {
            alert('Aktifkan Mode Sekretaris terlebih dahulu untuk mengubah koordinat sekolah!');
            return false;
        }
        return true;
    }

    const btnCekLokasiSekolah = document.getElementById('btnCekLokasiSekolah');
    if (btnCekLokasiSekolah) {
        btnCekLokasiSekolah.addEventListener('click', function() {
            cekLokasiGPS(function(diDalam) {
                if (typeof window.tampilkanToast === 'function') {
                    window.tampilkanToast(
                        diDalam
                            ? '✅ Lokasi terverifikasi di area sekolah'
                            : '⚠️ Di luar radius sekolah'
                    );
                }
            });
        });
    }

    const btnPakaiPosisiSekarang = document.getElementById('btnPakaiPosisiSekarang');
    if (btnPakaiPosisiSekarang) {
        btnPakaiPosisiSekarang.addEventListener('click', function() {
            if (!pastikanSekretarisAktif()) return;
            if (!navigator.geolocation) {
                return alert('Browser/perangkat tidak mendukung fitur Geolocation GPS.');
            }

            const teksAsli = this.textContent;
            this.disabled = true;
            this.textContent = '📡 Mengambil...';

            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    const inputLat = document.getElementById('inputLatSekolah');
                    const inputLng = document.getElementById('inputLngSekolah');
                    if (inputLat) inputLat.value = pos.coords.latitude.toFixed(6);
                    if (inputLng) inputLng.value = pos.coords.longitude.toFixed(6);
                    this.disabled = false;
                    this.textContent = teksAsli;
                    if (typeof window.tampilkanToast === 'function') {
                        window.tampilkanToast('📌 Koordinat lokasi saat ini berhasil diisi');
                    }
                },
                (err) => {
                    this.disabled = false;
                    this.textContent = teksAsli;
                    const pesan = err.code === 1
                        ? 'Izin lokasi ditolak. Aktifkan izin lokasi browser untuk memakai posisi saat ini.'
                        : 'Gagal membaca koordinat GPS. Pastikan GPS aktif dan coba lagi.';
                    alert(pesan);
                },
                { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
            );
        });
    }

    const btnSimpanLokasiSekolah = document.getElementById('btnSimpanLokasiSekolah');
    if (btnSimpanLokasiSekolah) {
        btnSimpanLokasiSekolah.addEventListener('click', function() {
            if (!pastikanSekretarisAktif()) return;

            const elLat = document.getElementById('inputLatSekolah');
            const elLng = document.getElementById('inputLngSekolah');
            const elRad = document.getElementById('inputRadiusSekolah');

            const latVal = elLat ? parseFloat(elLat.value) : NaN;
            const lngVal = elLng ? parseFloat(elLng.value) : NaN;
            const radVal = elRad ? parseFloat(elRad.value) : NaN;

            if (isNaN(latVal) || latVal < -90 || latVal > 90) {
                return alert('Latitude tidak valid (harus di antara -90 dan 90).');
            }
            if (isNaN(lngVal) || lngVal < -180 || lngVal > 180) {
                return alert('Longitude tidak valid (harus di antara -180 dan 180).');
            }
            if (isNaN(radVal) || radVal < 20) {
                return alert('Radius minimal 20 meter.');
            }

            lokasiSekolah = {
                lat: latVal,
                lng: lngVal,
                radiusMeter: Math.round(radVal)
            };

            try {
                localStorage.setItem('lokasi_sekolah_xte1', JSON.stringify(lokasiSekolah));
            } catch (e) {
                console.warn('Gagal menyimpan ke localStorage:', e);
            }

            posisiPenggunaSaatIni.sudahDicek = false;
            posisiPenggunaSaatIni.diDalamArea = false;
            perbaruiTampilanStatusLokasi();
            alert('Koordinat & radius sekolah berhasil disimpan! Klik "Cek Lokasi GPS" untuk memverifikasi posisi.');
        });
    }

    muatLokasiSekolah();
    renderAbsensi();

    const _setStatusSiswaOtomatisHadirAsli = window.absensiXte1.setStatusSiswaOtomatisHadir;
    window.absensiXte1.setStatusSiswaOtomatisHadir = async function(nisSiswa) {
        if (!posisiPenggunaSaatIni.diDalamArea) {
            return { ok: false, reason: 'outside_school_area' };
        }
        return await _setStatusSiswaOtomatisHadirAsli(nisSiswa);
    };

    const btnHitungSP = document.getElementById('btnHitungSeriParalel');
    if (btnHitungSP) {
        btnHitungSP.addEventListener('click', function() {
            const jenis = document.getElementById('jenisKomponenSP').value;
            const a = parseFloat(document.getElementById('nilaiCompA').value);
            const b = parseFloat(document.getElementById('nilaiCompB').value);

            if (isNaN(a) || isNaN(b) || a <= 0 || b <= 0) {
                return alert('Masukkan dua nilai komponen positif yang valid!');
            }

            const fmt = (num) => {
                if (jenis === 'resistor') {
                    if (num >= 1000000) return (num / 1000000).toFixed(3).replace(/\.?0+$/, '') + ' MΩ';
                    if (num >= 1000) return (num / 1000).toFixed(3).replace(/\.?0+$/, '') + ' kΩ';
                    return num.toFixed(2).replace(/\.?0+$/, '') + ' Ω';
                }
                return num.toFixed(4).replace(/\.?0+$/, '') + ' µF';
            };

            let seri, paralel;
            if (jenis === 'resistor') {
                seri = a + b;
                paralel = (a * b) / (a + b);
            } else {
                seri = (a * b) / (a + b);
                paralel = a + b;
            }

            document.getElementById('hasilSeri').textContent = fmt(seri);
            document.getElementById('hasilParalel').textContent = fmt(paralel);
        });
    }

    let inputAVal = 0;
    let inputBVal = 0;
    const pilihGerbangEl = document.getElementById('pilihGerbangLogika');
    const btnInputA = document.getElementById('btnInputA');
    const btnInputB = document.getElementById('btnInputB');

    function evaluasiGerbang(gate, a, b) {
        switch (gate) {
            case 'AND': return (a & b) ? 1 : 0;
            case 'OR': return (a | b) ? 1 : 0;
            case 'NOT': return a ? 0 : 1;
            case 'NAND': return (a & b) ? 0 : 1;
            case 'NOR': return (a | b) ? 0 : 1;
            case 'XOR': return (a ^ b) ? 1 : 0;
            case 'XNOR': return (a ^ b) ? 0 : 1;
            default: return 0;
        }
    }

    function updateSimulatorLogika() {
        if (!pilihGerbangEl) return;
        const gate = pilihGerbangEl.value;
        const isUnary = gate === 'NOT';

        if (btnInputA) {
            btnInputA.textContent = `Input A: ${inputAVal} (${inputAVal ? 'HIGH' : 'LOW'})`;
            btnInputA.classList.toggle('on', inputAVal === 1);
        }
        if (btnInputB) {
            btnInputB.style.display = isUnary ? 'none' : 'inline-block';
            btnInputB.textContent = `Input B: ${inputBVal} (${inputBVal ? 'HIGH' : 'LOW'})`;
            btnInputB.classList.toggle('on', inputBVal === 1);
        }
        const thB = document.getElementById('thInputB');
        if (thB) thB.style.display = isUnary ? 'none' : '';

        const outY = evaluasiGerbang(gate, inputAVal, inputBVal);
        const ledEl = document.getElementById('logicLedOutput');
        const eqEl = document.getElementById('logicPersamaanText');
        if (ledEl) {
            ledEl.textContent = String(outY);
            ledEl.classList.toggle('on', outY === 1);
        }
        if (eqEl) {
            eqEl.textContent = isUnary
                ? `NOT(${inputAVal}) = ${outY}`
                : `${inputAVal} ${gate} ${inputBVal} = ${outY}`;
        }

        const tbody = document.getElementById('tbodyTruthTable');
        if (tbody) {
            const rows = isUnary
                ? [[0], [1]]
                : [[0, 0], [0, 1], [1, 0], [1, 1]];
            tbody.innerHTML = rows.map(r => {
                const a = r[0];
                const b = isUnary ? 0 : r[1];
                const y = evaluasiGerbang(gate, a, b);
                const isCurrent = isUnary ? (a === inputAVal) : (a === inputAVal && b === inputBVal);
                return `
                    <tr class="${isCurrent ? 'active-row' : ''}">
                        <td>${a}</td>
                        ${isUnary ? '' : `<td>${b}</td>`}
                        <td>${y}</td>
                    </tr>
                `;
            }).join('');
        }
    }

    if (pilihGerbangEl) pilihGerbangEl.addEventListener('change', updateSimulatorLogika);
    if (btnInputA) {
        btnInputA.addEventListener('click', () => {
            inputAVal = inputAVal ? 0 : 1;
            updateSimulatorLogika();
        });
    }
    if (btnInputB) {
        btnInputB.addEventListener('click', () => {
            inputBVal = inputBVal ? 0 : 1;
            updateSimulatorLogika();
        });
    }
    updateSimulatorLogika();

    const btnHitungVD = document.getElementById('btnHitungVD');
    const btnResetVD = document.getElementById('btnResetVD');
    if (btnHitungVD) {
        btnHitungVD.addEventListener('click', () => {
            const vin = parseFloat(document.getElementById('vdVin').value);
            const r1 = parseFloat(document.getElementById('vdR1').value);
            const r2 = parseFloat(document.getElementById('vdR2').value);
            if (isNaN(vin) || isNaN(r1) || isNaN(r2) || (r1 + r2) === 0 || r1 < 0 || r2 < 0) {
                return alert('Masukkan nilai Vin, R1, dan R2 yang valid!');
            }
            const vout = vin * (r2 / (r1 + r2));
            const rasio = ((r2 / (r1 + r2)) * 100).toFixed(1);
            document.getElementById('hasilVD').innerHTML = `V<sub>out</sub> = ${vout.toFixed(3).replace(/\.?0+$/, '')} Volt (${rasio}% dari V<sub>in</sub>)`;
        });
    }
    if (btnResetVD) {
        btnResetVD.addEventListener('click', () => {
            ['vdVin', 'vdR1', 'vdR2'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });
            document.getElementById('hasilVD').innerHTML = 'V<sub>out</sub> = - Volt';
        });
    }

    const kategoriKonversiEl = document.getElementById('kategoriKonversi');
    const satuanAsalEl = document.getElementById('satuanAsalKonversi');
    const btnKonversiSatuan = document.getElementById('btnKonversiSatuan');

    const opsiKonversiMap = {
        tegangan: [
            { val: 'V', label: 'Volt (V)', factor: 1 },
            { val: 'mV', label: 'Milivolt (mV)', factor: 0.001 },
            { val: 'kV', label: 'Kilovolt (kV)', factor: 1000 }
        ],
        arus: [
            { val: 'A', label: 'Ampere (A)', factor: 1 },
            { val: 'mA', label: 'Miliampere (mA)', factor: 0.001 },
            { val: 'uA', label: 'Mikroampere (µA)', factor: 0.000001 }
        ],
        hambatan: [
            { val: 'Ohm', label: 'Ohm (Ω)', factor: 1 },
            { val: 'kOhm', label: 'Kilo-ohm (kΩ)', factor: 1000 },
            { val: 'MOhm', label: 'Mega-ohm (MΩ)', factor: 1000000 }
        ]
    };

    function syncSatuanKonversiOptions() {
        if (!kategoriKonversiEl || !satuanAsalEl) return;
        const kat = kategoriKonversiEl.value;
        const list = opsiKonversiMap[kat] || opsiKonversiMap.tegangan;
        satuanAsalEl.innerHTML = list.map(item => `<option value="${item.val}">${item.label}</option>`).join('');
    }

    if (kategoriKonversiEl) kategoriKonversiEl.addEventListener('change', syncSatuanKonversiOptions);
    syncSatuanKonversiOptions();

    if (btnKonversiSatuan) {
        btnKonversiSatuan.addEventListener('click', () => {
            const kat = kategoriKonversiEl.value;
            const asal = satuanAsalEl.value;
            const angka = parseFloat(document.getElementById('nilaiKonversi').value);
            if (isNaN(angka)) return alert('Masukkan nilai angka yang ingin dikonversi!');

            const list = opsiKonversiMap[kat];
            const itemAsal = list.find(x => x.val === asal) || list[0];
            const nilaiDasar = angka * itemAsal.factor;

            const hasilHtml = list.map(target => {
                const konv = nilaiDasar / target.factor;
                const formatted = Number(konv.toPrecision(6)).toString();
                return `<div style="padding: 0.25rem 0;"><strong>${target.label}:</strong> <span style="color: var(--accent-cyan);">${formatted}</span></div>`;
            }).join('');

            document.getElementById('hasilKonversiList').innerHTML = hasilHtml;
        });
    }

    let pomodoroSeconds = 25 * 60;
    let pomodoroInterval = null;
    const pomodoroDisplay = document.getElementById('pomodoroTimerDisplay');

    function renderPomodoro() {
        if (!pomodoroDisplay) return;
        const m = String(Math.floor(pomodoroSeconds / 60)).padStart(2, '0');
        const s = String(pomodoroSeconds % 60).padStart(2, '0');
        pomodoroDisplay.textContent = `${m}:${s}`;
    }

    const btnStartPomodoro = document.getElementById('btnStartPomodoro');
    const btnPausePomodoro = document.getElementById('btnPausePomodoro');
    const btnResetPomodoro = document.getElementById('btnResetPomodoro');

    if (btnStartPomodoro) {
        btnStartPomodoro.addEventListener('click', () => {
            if (pomodoroInterval) return;
            pomodoroInterval = setInterval(() => {
                if (pomodoroSeconds > 0) {
                    pomodoroSeconds--;
                    renderPomodoro();
                } else {
                    clearInterval(pomodoroInterval);
                    pomodoroInterval = null;
                    alert('⏰ Waktu fokus 25 menit selesai! Istirahat sejenak ya.');
                }
            }, 1000);
            tampilkanToast('▶️ Timer fokus dimulai');
        });
    }

    if (btnPausePomodoro) {
        btnPausePomodoro.addEventListener('click', () => {
            if (pomodoroInterval) {
                clearInterval(pomodoroInterval);
                pomodoroInterval = null;
                tampilkanToast('⏸️ Timer dijeda');
            }
        });
    }

    if (btnResetPomodoro) {
        btnResetPomodoro.addEventListener('click', () => {
            clearInterval(pomodoroInterval);
            pomodoroInterval = null;
            pomodoroSeconds = 25 * 60;
            renderPomodoro();
            tampilkanToast('↺ Timer direset ke 25:00');
        });
    }
    renderPomodoro();

    let genderFilterAktif = 'ALL';
    function filterDaftarSiswa() {
        const keyword = (searchInput ? searchInput.value : '').toLowerCase().trim();
        document.querySelectorAll('#bodySiswa .row-siswa-item').forEach(tr => {
            const teks = tr.textContent.toLowerCase();
            const cols = tr.querySelectorAll('td');
            const jk = cols[3] ? cols[3].textContent.trim() : '';
            const cocokGender = (genderFilterAktif === 'ALL') || (jk === genderFilterAktif);
            const cocokCari = !keyword || teks.includes(keyword);
            tr.style.display = (cocokGender && cocokCari) ? '' : 'none';
        });
    }

    if (searchInput) {
        searchInput.removeEventListener('keyup', function() {});
        searchInput.addEventListener('input', filterDaftarSiswa);
    }

    document.querySelectorAll('.filter-pill-btn[data-gender]').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.filter-pill-btn[data-gender]').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            genderFilterAktif = this.getAttribute('data-gender') || 'ALL';
            filterDaftarSiswa();
        });
    });

    const fotoStrukturMap = {
        "RUKAYAH, S.PD.": "wali.jpg",
        "RAMADAN": "ketua.jpg",
        "YAFI ZUBAIR ADITYA": "wakil.jpg",
        "RAHMAT HIDAYAT": "sekretaris1.jpg",
        "AZKIYA SAHRUL FITRIYAH": "sekretaris2.jpg",
        "JESSIKA AULIA EPINA": "bendahara1.jpg",
        "ADELIA PUTRI FEBRIANI": "bendahara2.jpg",
        "NADIEN SULISTIA": "keamanan.jpg",
        "TUBAGUS JAYA RASPATI": "kebersihan.jpg",
        "KAYSA AZHAR RANDI": "kerohanian.jpg",
        "HAIKAL KEANU PUTRA IRAWAN": "olahraga.jpg",
        "LINTANG WIDIYANSYAH": "humas.jpg",
        "DAVID DWI BAGASKARA": "perpus1.jpg",
        "ABDUL RONI SIHABUDIN": "perpus2.jpg"
    };

    const jabatanStrukturMap = {
        "RUKAYAH, S.PD.": "Wali Kelas X TE 1",
        "RAMADAN": "Ketua Kelas X TE 1",
        "YAFI ZUBAIR ADITYA": "Wakil Ketua Kelas X TE 1",
        "RAHMAT HIDAYAT": "Sekretaris 1",
        "AZKIYA SAHRUL FITRIYAH": "Sekretaris 2",
        "JESSIKA AULIA EPINA": "Bendahara 1",
        "ADELIA PUTRI FEBRIANI": "Bendahara 2",
        "NADIEN SULISTIA": "Sekbid Keamanan",
        "TUBAGUS JAYA RASPATI": "Sekbid Kebersihan",
        "KAYSA AZHAR RANDI": "Sekbid Kerohanian",
        "HAIKAL KEANU PUTRA IRAWAN": "Sekbid Olahraga",
        "LINTANG WIDIYANSYAH": "Sekbid Humas",
        "DAVID DWI BAGASKARA": "Sekbid Perpustakaan",
        "ABDUL RONI SIHABUDIN": "Sekbid Perpustakaan"
    };

    window.bukaModalIdCard = function(dataSiswa, overrideJabatan = '', overrideFoto = '') {
        const modal = document.getElementById('idCardModalOverlay');
        if (!modal || !dataSiswa) return;

        const [noAbsen, nis, nama, jk] = dataSiswa;
        const bio = biodataSiswaPdf[nis] || {};
        const namaUpper = String(nama).toUpperCase();
        const foto = overrideFoto || fotoStrukturMap[namaUpper] || '';
        const jabatan = overrideJabatan || jabatanStrukturMap[namaUpper] || 'Anggota Kelas X TE 1';

        const avatarWrap = document.getElementById('idCardAvatarWrap');
        if (avatarWrap) {
            if (foto) {
                avatarWrap.innerHTML = `<img src="${foto}" alt="${nama}" class="idcard-avatar" onerror="this.outerHTML='<div class=\\'idcard-avatar-fallback\\'>${nama.charAt(0)}</div>'">`;
            } else {
                const inisial = nama.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
                avatarWrap.innerHTML = `<div class="idcard-avatar-fallback">${inisial}</div>`;
            }
        }

        document.getElementById('idCardNama').textContent = nama;
        document.getElementById('idCardJabatan').textContent = jabatan;

        const detailRows = [
            ['No. Absen', noAbsen],
            ['NIS', nis],
            ['NISN', bio.nisn || '-'],
            ['Kelas', 'X TE 1 (Teknik Elektronika)'],
            ['Jenis Kelamin', bio.jk || (jk === 'P' ? 'Perempuan' : 'Laki-Laki')],
            ['Tempat, Tgl Lahir', bio.ttl || '-'],
            ['Asal Sekolah', bio.sekolahAsal || '-'],
            ['No. HP / WA', bio.noTelp || '-']
        ];

        document.getElementById('idCardDetails').innerHTML = detailRows.map(([k, v]) => `
            <div class="idcard-info-row">
                <span>${k}</span>
                <strong>${v}</strong>
            </div>
        `).join('');

        modal.style.display = 'flex';
    };

    window.tutupModalIdCard = function(e) {
        const modal = document.getElementById('idCardModalOverlay');
        if (modal && e.target === modal) modal.style.display = 'none';
    };

    document.querySelectorAll('#bodySiswa .row-siswa-item').forEach(tr => {
        tr.addEventListener('click', function() {
            const nis = this.getAttribute('data-nis');
            const siswa = daftarSiswa.find(s => s[1] === nis);
            if (siswa) bukaModalIdCard(siswa);
        });
    });

    document.querySelectorAll('#page-struktur .card').forEach(card => {
        card.addEventListener('click', function() {
            const h3 = this.querySelector('h3');
            const roleEl = this.querySelector('.role');
            const imgEl = this.querySelector('img.foto-profil');
            if (!h3) return;

            const rawNama = h3.textContent.trim();
            const namaPertama = rawNama.split('&')[0].trim().toUpperCase();
            let siswa = daftarSiswa.find(s => s[2].toUpperCase() === namaPertama);

            if (!siswa) {
                siswa = ['—', '-', rawNama, '-'];
            }
            bukaModalIdCard(
                siswa,
                roleEl ? roleEl.textContent.trim() : 'Pengurus Kelas',
                imgEl ? imgEl.getAttribute('src') : ''
            );
        });
    });

    function renderStudentBadgeCard() {
        const sectionEl = document.getElementById('studentBadgeSection');
        const cardEl = document.getElementById('studentBadgeCard');
        if (!sectionEl || !cardEl) return;

        const sesi = JSON.parse(sessionStorage.getItem('user_login_xte1') || 'null');
        if (!sesi || sesi.role !== 'siswa' || !sesi.nis) {
            sectionEl.style.display = 'none';
            return;
        }

        const siswa = daftarSiswa.find(s => s[1] === sesi.nis);
        if (!siswa) {
            sectionEl.style.display = 'none';
            return;
        }

        const [noAbsen, nis, namaLengkap] = siswa;
        const namaHari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
        const hariIni = namaHari[new Date().getDay()];
        const adaPiket = (jadwalPiket[hariIni] || []).some(item =>
            item.toLowerCase().includes(namaLengkap.toLowerCase()) ||
            item.toLowerCase().includes(namaLengkap.split(' ')[0].toLowerCase())
        );

        sectionEl.style.display = 'block';
        cardEl.innerHTML = `
            <div>
                <div style="font-size: 0.78rem; color: var(--primary); font-weight: 700;">🎓 PROFIL AKTIF SISWA X TE 1</div>
                <h3 style="font-size: 1.2rem; margin-top: 0.15rem;">${namaLengkap}</h3>
                <div class="student-badge-meta">
                    <span class="student-pill">Absen #${noAbsen}</span>
                    <span class="student-pill">NIS: ${nis}</span>
                    <span class="student-pill" style="border-color: ${adaPiket ? 'var(--success)' : 'rgba(255,255,255,0.18)'}; color: ${adaPiket ? 'var(--success)' : 'var(--text-muted)'};">
                        ${adaPiket ? '🧹 Jadwal Piket Hari Ini!' : '📅 Bukan Jadwal Piket Hari Ini'}
                    </span>
                </div>
            </div>
            <button type="button" id="btnBukaKartuSaya" class="btn-primary" style="padding: 0.55rem 1rem; font-size: 0.84rem;">
                🪪 Lihat Kartu Pelajar
            </button>
        `;

        const btnKartu = document.getElementById('btnBukaKartuSaya');
        if (btnKartu) btnKartu.addEventListener('click', () => bukaModalIdCard(siswa));
    }

    const POLL_STORAGE_KEY = 'poll_xte1_v1';
    const POLL_VOTE_KEY = 'poll_voted_option_xte1';
    const opsiPollDefault = [
        { id: 'praktik-malam', label: '🔧 Sesi Belajar / Latihan Soal Bareng Sebelum Ujian' },
        { id: 'lomba-kelas', label: '🏆 Mini Kompetisi Perakitan & Kuis Elektronika Antar Kelompok' },
        { id: 'baksos-kelas', label: '🤝 Kegiatan Sosial / Bakti Kelas & Bersih-Bersih Bengkel' }
    ];

    function muatDataPoll() {
        try {
            const raw = JSON.parse(localStorage.getItem(POLL_STORAGE_KEY) || 'null');
            if (raw && typeof raw === 'object') return raw;
        } catch (e) {}
        const awal = {};
        opsiPollDefault.forEach(o => { awal[o.id] = 0; });
        return awal;
    }

    function renderPollingCepat() {
        const container = document.getElementById('pollOptionsContainer');
        const totalEl = document.getElementById('pollTotalVotes');
        if (!container) return;

        const suara = muatDataPoll();
        const pilihanSaya = localStorage.getItem(POLL_VOTE_KEY) || '';
        const totalSuara = opsiPollDefault.reduce((acc, o) => acc + (Number(suara[o.id]) || 0), 0);
        if (totalEl) totalEl.textContent = `${totalSuara} suara`;

        container.innerHTML = opsiPollDefault.map(opt => {
            const jumlah = Number(suara[opt.id]) || 0;
            const persen = totalSuara > 0 ? Math.round((jumlah / totalSuara) * 100) : 0;
            const isVoted = pilihanSaya === opt.id;
            return `
                <button type="button" class="poll-option-btn ${isVoted ? 'voted' : ''}" data-poll-id="${opt.id}">
                    <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 0.88rem; font-weight: 600;">
                        <span>${isVoted ? '✅ ' : ''}${opt.label}</span>
                        <span style="color: var(--primary); white-space: nowrap;">${persen}% (${jumlah})</span>
                    </div>
                    <div class="poll-bar-track">
                        <div class="poll-bar-fill" style="width: ${persen}%;"></div>
                    </div>
                </button>
            `;
        }).join('');

        container.querySelectorAll('.poll-option-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const idDipilih = this.getAttribute('data-poll-id');
                if (!idDipilih) return;
                const dataSuara = muatDataPoll();
                const sebelumnya = localStorage.getItem(POLL_VOTE_KEY);
                if (sebelumnya && dataSuara[sebelumnya] > 0) {
                    dataSuara[sebelumnya] -= 1;
                }
                dataSuara[idDipilih] = (Number(dataSuara[idDipilih]) || 0) + 1;
                localStorage.setItem(POLL_STORAGE_KEY, JSON.stringify(dataSuara));
                localStorage.setItem(POLL_VOTE_KEY, idDipilih);
                renderPollingCepat();
                tampilkanToast('🗳️ Suara polling kamu tercatat!');
            });
        });
    }

    const COUNTDOWN_KEY = 'agenda_countdown_xte1';
    function muatAgendaCountdown() {
        try {
            const saved = JSON.parse(localStorage.getItem(COUNTDOWN_KEY) || 'null');
            if (saved && saved.target) return saved;
        } catch (e) {}
        const defaultTarget = new Date();
        defaultTarget.setDate(defaultTarget.getDate() + 14);
        defaultTarget.setHours(8, 0, 0, 0);
        return {
            judul: 'Evaluasi & Praktik Bengkel Kelas X TE 1',
            target: defaultTarget.toISOString()
        };
    }

    let dataCountdown = muatAgendaCountdown();

    function updateCountdownDisplay() {
        const titleEl = document.getElementById('countdownEventTitle');
        const hEl = document.getElementById('cdHari');
        const jEl = document.getElementById('cdJam');
        const mEl = document.getElementById('cdMenit');
        const dEl = document.getElementById('cdDetik');
        const adminBox = document.getElementById('adminCountdownBox');
        if (adminBox) adminBox.style.display = isAdmin ? 'flex' : 'none';
        if (titleEl) titleEl.textContent = dataCountdown.judul || 'Agenda Kelas X TE 1';
        if (!hEl || !jEl || !mEl || !dEl) return;

        const selisih = new Date(dataCountdown.target).getTime() - Date.now();
        if (selisih <= 0) {
            hEl.textContent = '00';
            jEl.textContent = '00';
            mEl.textContent = '00';
            dEl.textContent = '00';
            return;
        }
        const hari = Math.floor(selisih / (1000 * 60 * 60 * 24));
        const jam = Math.floor((selisih / (1000 * 60 * 60)) % 24);
        const menit = Math.floor((selisih / (1000 * 60)) % 60);
        const detik = Math.floor((selisih / 1000) % 60);

        hEl.textContent = String(hari).padStart(2, '0');
        jEl.textContent = String(jam).padStart(2, '0');
        mEl.textContent = String(menit).padStart(2, '0');
        dEl.textContent = String(detik).padStart(2, '0');
    }

    const btnSimpanAgenda = document.getElementById('btnSimpanAgenda');
    if (btnSimpanAgenda) {
        btnSimpanAgenda.addEventListener('click', () => {
            if (!isAdmin) return alert('Hanya pengurus yang dapat mengatur agenda!');
            const judul = document.getElementById('inputNamaAgenda').value.trim();
            const waktuStr = document.getElementById('inputWaktuAgenda').value;
            if (!judul || !waktuStr) return alert('Isi nama agenda dan tanggal/jam target!');
            const waktuObj = new Date(waktuStr);
            if (isNaN(waktuObj.getTime())) return alert('Format waktu tidak valid!');
            dataCountdown = { judul, target: waktuObj.toISOString() };
            localStorage.setItem(COUNTDOWN_KEY, JSON.stringify(dataCountdown));
            updateCountdownDisplay();
            tampilkanToast('⏳ Target hitung mundur diperbarui!');
        });
    }
    setInterval(updateCountdownDisplay, 1000);
    updateCountdownDisplay();

    const CHEER_KEY = 'cheer_energy_xte1';
    let cheerCount = Number(localStorage.getItem(CHEER_KEY) || 128);
    const cheerTextEl = document.getElementById('cheerCounterText');
    if (cheerTextEl) cheerTextEl.textContent = cheerCount;

    const btnKirimSemangat = document.getElementById('btnKirimSemangat');
    if (btnKirimSemangat) {
        btnKirimSemangat.addEventListener('click', (e) => {
            cheerCount += 1;
            localStorage.setItem(CHEER_KEY, String(cheerCount));
            if (cheerTextEl) cheerTextEl.textContent = cheerCount;
            buatPercikanListrik(e.clientX, e.clientY);
            tampilkanToast('🔥 +1 Energi Semangat untuk X TE 1!');
        });
    }

    const btnSalinInfoKelas = document.getElementById('btnSalinInfoKelas');
    if (btnSalinInfoKelas) {
        btnSalinInfoKelas.addEventListener('click', async () => {
            const namaHari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
            const hariIni = namaHari[new Date().getDay()];
            const mapelHari = (jadwalPelajaran[hariIni] || ['Libur']).join(' | ');
            const piketHari = (jadwalPiket[hariIni] || ['-']).join(', ');
            const ringkasan = `⚡ *INFO KELAS X TE 1 (SMKN 1 JAPARA)*\n📅 Hari: ${hariIni}\n📚 Jadwal: ${mapelHari}\n🧹 Piket: ${piketHari}`;

            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(ringkasan);
                    tampilkanToast('📋 Ringkasan info hari ini disalin!');
                } else {
                    alert(ringkasan);
                }
            } catch (err) {
                alert(ringkasan);
            }
        });
    }

    const LEADERBOARD_KEY = 'quiz_leaderboard_xte1';
    let quizSecondsLeft = 20;
    let quizTimerInterval = null;

    function muatLeaderboard() {
        try {
            const list = JSON.parse(localStorage.getItem(LEADERBOARD_KEY) || '[]');
            return Array.isArray(list) ? list : [];
        } catch (e) {
            return [];
        }
    }

    function simpanSkorLeaderboard(skorBaru) {
        if (skorBaru <= 0) return;
        const sesi = JSON.parse(sessionStorage.getItem('user_login_xte1') || 'null');
        const namaPemain = (sesi && sesi.nama) ? sesi.nama : 'Siswa X TE 1';
        const list = muatLeaderboard();
        list.push({
            nama: namaPemain,
            skor: skorBaru,
            waktu: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })
        });
        list.sort((a, b) => b.skor - a.skor);
        localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(list.slice(0, 5)));
        renderLeaderboard();
    }

    function renderLeaderboard() {
        const ul = document.getElementById('quizLeaderboardList');
        if (!ul) return;
        const list = muatLeaderboard();
        if (!list.length) {
            ul.innerHTML = '<li style="color: var(--text-muted); justify-content: center;">Belum ada skor tercatat di perangkat ini.</li>';
            return;
        }
        const medali = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
        ul.innerHTML = list.map((item, idx) => `
            <li>
                <span>${medali[idx] || '⚡'} <strong>${item.nama}</strong> <small style="color: var(--text-muted);">(${item.waktu})</small></span>
                <strong style="color: var(--success);">${item.skor} Poin</strong>
            </li>
        `).join('');
    }

    function mulaiTimerSoalKuis() {
        clearInterval(quizTimerInterval);
        quizSecondsLeft = 20;
        const badge = document.getElementById('quizTimerBadge');
        if (badge) badge.textContent = `⏱️ Waktu: ${quizSecondsLeft}d`;

        quizTimerInterval = setInterval(() => {
            quizSecondsLeft--;
            if (badge) badge.textContent = `⏱️ Waktu: ${Math.max(0, quizSecondsLeft)}d`;
            if (quizSecondsLeft <= 0) {
                clearInterval(quizTimerInterval);
                const optBtns = document.querySelectorAll('#quizOptions button');
                if (optBtns.length && !optBtns[0].disabled) {
                    optBtns.forEach(b => { b.disabled = true; });
                    const fbEl = document.getElementById('quizFeedback');
                    if (fbEl) {
                        fbEl.style.color = '#fbbf24';
                        fbEl.textContent = '⏰ Waktu habis untuk soal ini!';
                    }
                    streakKuis = 0;
                    const streakEl = document.getElementById('quizStreak');
                    if (streakEl) streakEl.textContent = '0 🔥';
                    const btnNext = document.getElementById('btnNextQuestion');
                    if (btnNext) btnNext.style.display = 'block';
                }
            }
        }, 1000);
    }

    const _muatSoalKuisAsli = muatSoalKuis;
    muatSoalKuis = function() {
        _muatSoalKuisAsli();
        mulaiTimerSoalKuis();
        const optBtns = document.querySelectorAll('#quizOptions button');
        optBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                clearInterval(quizTimerInterval);
                simpanSkorLeaderboard(skorKuis);
            }, { once: true });
        });
    };

    const btnResetLeaderboard = document.getElementById('btnResetLeaderboard');
    if (btnResetLeaderboard) {
        btnResetLeaderboard.addEventListener('click', () => {
            localStorage.removeItem(LEADERBOARD_KEY);
            skorKuis = 0;
            streakKuis = 0;
            const sEl = document.getElementById('quizScore');
            const stEl = document.getElementById('quizStreak');
            if (sEl) sEl.textContent = '0';
            if (stEl) stEl.textContent = '0 🔥';
            renderLeaderboard();
            tampilkanToast('Papan skor direset');
        });
    }

    const soalSpeedResistor = [
        { warna: ['#8B4513', '#000000', '#10b981', '#eab308'], jawaban: '100 kΩ ±5%', opsi: ['10 kΩ ±5%', '100 kΩ ±5%', '1 kΩ ±5%', '1 MΩ ±5%'] },
        { warna: ['#ef4444', '#a855f7', '#ef4444', '#eab308'], jawaban: '27 kΩ ±5%', opsi: ['2.7 kΩ ±5%', '270 Ω ±5%', '27 kΩ ±5%', '270 kΩ ±5%'] },
        { warna: ['#10b981', '#3b82f6', '#8B4513', '#eab308'], jawaban: '560 Ω ±5%', opsi: ['560 Ω ±5%', '5.6 kΩ ±5%', '56 Ω ±5%', '56 kΩ ±5%'] },
        { warna: ['#f97316', '#f97316', '#ef4444', '#eab308'], jawaban: '33 kΩ ±5%', opsi: ['3.3 kΩ ±5%', '330 Ω ±5%', '33 kΩ ±5%', '330 kΩ ±5%'] },
        { warna: ['#3b82f6', '#000000', '#f97316', '#eab308'], jawaban: '60 kΩ ±5%', opsi: ['6 kΩ ±5%', '60 kΩ ±5%', '600 Ω ±5%', '600 kΩ ±5%'] }
    ];

    let speedInterval = null;
    let speedTimer = 30;
    let speedSkor = 0;
    let speedAktif = false;

    function tampilkanSoalSpeed() {
        const vis = document.getElementById('speedResistorVisual');
        const grid = document.getElementById('speedOptionsGrid');
        if (!vis || !grid) return;

        const item = soalSpeedResistor[Math.floor(Math.random() * soalSpeedResistor.length)];
        vis.innerHTML = `
            <div style="display:flex;align-items:center;">
                <div style="width:28px;height:5px;background:#94a3b8;"></div>
                <div style="width:160px;height:44px;background:#e2c08d;border-radius:10px;display:flex;justify-content:space-evenly;align-items:center;padding:0 12px;">
                    <div style="width:10px;height:100%;background:${item.warna[0]};"></div>
                    <div style="width:10px;height:100%;background:${item.warna[1]};"></div>
                    <div style="width:10px;height:100%;background:${item.warna[2]};"></div>
                    <div style="width:10px;height:100%;background:${item.warna[3]};margin-left:10px;"></div>
                </div>
                <div style="width:28px;height:5px;background:#94a3b8;"></div>
            </div>
        `;

        grid.innerHTML = item.opsi.map(op => `
            <button type="button" class="quiz-opt-btn speed-ans-btn" data-val="${op}">${op}</button>
        `).join('');

        grid.querySelectorAll('.speed-ans-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                if (!speedAktif) return;
                if (this.getAttribute('data-val') === item.jawaban) {
                    speedSkor += 15;
                    document.getElementById('speedScoreText').textContent = speedSkor;
                    tampilkanToast('⚡ Benar! +15');
                } else {
                    tampilkanToast(`❌ Jawabannya: ${item.jawaban}`);
                }
                tampilkanSoalSpeed();
            });
        });
    }

    const btnStartSpeedGame = document.getElementById('btnStartSpeedGame');
    if (btnStartSpeedGame) {
        btnStartSpeedGame.addEventListener('click', () => {
            clearInterval(speedInterval);
            speedTimer = 30;
            speedSkor = 0;
            speedAktif = true;
            document.getElementById('speedTimerText').textContent = '30d';
            document.getElementById('speedScoreText').textContent = '0';
            btnStartSpeedGame.disabled = true;
            tampilkanSoalSpeed();

            speedInterval = setInterval(() => {
                speedTimer--;
                document.getElementById('speedTimerText').textContent = `${Math.max(0, speedTimer)}d`;
                if (speedTimer <= 0) {
                    clearInterval(speedInterval);
                    speedAktif = false;
                    btnStartSpeedGame.disabled = false;
                    simpanSkorLeaderboard(speedSkor);
                    alert(`🏁 Waktu Habis! Skor Speed Resistor kamu: ${speedSkor} poin.`);
                }
            }, 1000);
        });
    }

    const _terapkanSesiAsli = terapkanSesiLogin;
    terapkanSesiLogin = function() {
        _terapkanSesiAsli();
        renderStudentBadgeCard();
        renderPollingCepat();
        updateCountdownDisplay();
        renderLeaderboard();
    };

    renderStudentBadgeCard();
    renderPollingCepat();
    renderLeaderboard();
    muatSoalKuis();

});

function buatLaporanPDF() {
    const nama = document.getElementById('lapNama').value.trim();
    const nis = document.getElementById('lapNis').value.trim();
    const tanggal = document.getElementById('lapTanggal').value;
    const judul = document.getElementById('lapJudul').value.trim();
    const alat = document.getElementById('lapAlat').value.trim();
    const dataRaw = document.getElementById('lapData').value.trim();
    const kesimpulan = document.getElementById('lapKesimpulan').value.trim();

    if (!nama || !nis || !tanggal || !judul) {
        alert("⚠️ Harap lengkapi Nama, NIS/Absen, Tanggal Praktik, dan Judul Praktikum terlebih dahulu!");
        return;
    }

    document.getElementById('outNama').innerText = nama;
    document.getElementById('outNis').innerText = nis;
    document.getElementById('outTanggal').innerText = tanggal;
    document.getElementById('outJudul').innerText = judul;
    document.getElementById('outAlat').innerText = alat || "-";
    document.getElementById('outKesimpulan').innerText = kesimpulan || "-";
    document.getElementById('outTtdNama').innerText = nama;

    const tbody = document.getElementById('outTabelData');
    tbody.innerHTML = "";

    if (dataRaw) {
        const barisList = dataRaw.split('\n');
        let noUrut = 1;

        barisList.forEach(baris => {
            if (baris.trim() === "") return;
            const kolom = baris.split('|');
            const komponen = kolom[0] ? kolom[0].trim() : "-";
            const teori = kolom[1] ? kolom[1].trim() : "-";
            const ukur = kolom[2] ? kolom[2].trim() : "-";

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td style="text-align: center;">${noUrut++}</td>
                <td>${komponen}</td>
                <td>${teori}</td>
                <td>${ukur}</td>
            `;
            tbody.appendChild(tr);
        });
    } else {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align: center;">Tidak ada data pengukuran</td></tr>`;
    }

    const element = document.getElementById('template-pdf');
    const opt = {
        margin: 10,
        filename: `Laporan_Praktik_${nama.replace(/\s+/g, '_')}_XTE1.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(element).save();
}

function eksporKasKeCSV() {
    const listItems = document.querySelectorAll('#riwayatKas li');
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "No,Keterangan & Waktu,Nominal (Rp)\n";

    let adaData = false;
    let no = 1;

    listItems.forEach(li => {
        if (li.classList.contains('kosong-info')) return;
        adaData = true;

        const spanNominal = li.querySelector('span.plus, span.minus');
        const divKet = li.querySelector('.ket-kas');

        let nominalBersih = "0";
        if (spanNominal) {
            nominalBersih = spanNominal.innerText.replace(/[^0-9-]/g, '');
            if (spanNominal.classList.contains('minus') && !nominalBersih.startsWith('-')) {
                nominalBersih = '-' + nominalBersih;
            }
        }

        let ketBersih = divKet ? divKet.innerText.replace(/"/g, '""').trim() : "";

        csvContent += `${no++},"${ketBersih}",${nominalBersih}\n`;
    });

    if (!adaData) {
        alert("⚠️ Belum ada data transaksi kas yang bisa diekspor!");
        return;
    }

    const saldoTeks = document.getElementById('totalSaldo') ? document.getElementById('totalSaldo').innerText : "Rp 0";
    const saldoAngka = saldoTeks.replace(/[^0-9-]/g, '');
    csvContent += `\n,"TOTAL SALDO KAS SAAT INI",${saldoAngka}\n`;

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    const tglHariIni = new Date().toISOString().slice(0, 10);
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Rekap_Kas_XTE1_${tglHariIni}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
