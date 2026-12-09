document.addEventListener('DOMContentLoaded', function() {
    const FIREBASE_DB_URL = 'https://web-xte1-default-rtdb.firebaseio.com';
    const FIREBASE_API_KEY = 'AIzaSyAXURScWjUXx_e_No5qjG9rSSOZGHshmKE';
    const WORKER_TELEGRAM_URL = 'https://we-xte1.kaysarandi14.workers.dev/';

    function getAuthToken() {
        return sessionStorage.getItem('fb_id_token') || '';
    }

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

    async function fbGet(path) { return await fbRequest(path, { method: 'GET' }, false); }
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

    const bodySiswa = document.getElementById('bodySiswa');
    if (bodySiswa) {
        bodySiswa.innerHTML = daftarSiswa.map(s => `<tr><td>${s[0]}</td><td>${s[1]}</td><td>${s[2]}</td><td>${s[3]}</td></tr>`).join('');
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
    }

    document.addEventListener('click', function(e) {
        const jumpEl = e.target.closest('.nav-jump');
        if (jumpEl) {
            e.preventDefault();
            bukaHalaman(jumpEl.getAttribute('data-page') || 'home');
        }
    });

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

    // Efek Percikan Listrik (Sparkles)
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
        let particles = [];

        function resize() {
            canvas.width = canvas.parentElement.offsetWidth;
            canvas.height = canvas.parentElement.offsetHeight;
        }
        window.addEventListener('resize', resize);
        resize();

        const count = Math.min(38, Math.floor(canvas.width / 28));
        for (let i = 0; i < count; i++) {
            particles.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                vx: (Math.random() - 0.5) * 0.7,
                vy: (Math.random() - 0.5) * 0.7,
                r: Math.random() * 2 + 1.5
            });
        }

        function draw() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                p.x += p.vx;
                p.y += p.vy;
                if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
                if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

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
            requestAnimationFrame(draw);
        }
        draw();
    }

    initCircuitCanvas('circuitCanvasLanding');
    initCircuitCanvas('circuitCanvasHome');

    // Jam Digital & Status Jadwal Otomatis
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

    // Papan Pengumuman Kelas
    const listPengumumanEl = document.getElementById('listPengumuman');
    const btnPostingPengumuman = document.getElementById('btnPostingPengumuman');
    let dataPengumuman = JSON.parse(localStorage.getItem('pengumuman_xte1') || '[]');

    function renderPengumuman() {
        if (!listPengumumanEl) return;
        const isAdm = sessionStorage.getItem('admin_xte1') === 'true';
        const boxAdm = document.getElementById('adminPengumumanBox');
        if (boxAdm) boxAdm.style.display = isAdm ? 'flex' : 'none';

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
                ${isAdm ? `<button type="button" class="btn-hapus-pengumuman btn-hapus-item" data-idx="${idx}">✕</button>` : ''}
            </li>
        `).join('');

        document.querySelectorAll('.btn-hapus-pengumuman').forEach(btn => {
            btn.addEventListener('click', function() {
                const i = parseInt(this.getAttribute('data-idx'));
                dataPengumuman.splice(i, 1);
                localStorage.setItem('pengumuman_xte1', JSON.stringify(dataPengumuman));
                renderPengumuman();
            });
        });
    }

    if (btnPostingPengumuman) {
        btnPostingPengumuman.addEventListener('click', () => {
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
    muatSoalKuis();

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

    // Jadwal & Piket Hari Ini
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
        const hariIni = namaHari[new Date().getDay()];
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

    // Sistem Login (Siswa & Pengurus)
    const loginOverlay = document.getElementById('loginOverlay');
    const labelUserAktif = document.getElementById('labelUserAktif');
    const btnLogout = document.getElementById('btnLogout');
    const btnOpenLogin = document.getElementById('btnOpenLogin');
    const btnCloseLogin = document.getElementById('btnCloseLogin');
    const btnLandingLogin = document.getElementById('btnLandingLogin');

    if (btnOpenLogin && loginOverlay) {
        btnOpenLogin.addEventListener('click', () => loginOverlay.classList.remove('hidden'));
    }
    if (btnLandingLogin && loginOverlay) {
        btnLandingLogin.addEventListener('click', () => loginOverlay.classList.remove('hidden'));
    }
    if (btnCloseLogin && loginOverlay) {
        btnCloseLogin.addEventListener('click', () => loginOverlay.classList.add('hidden'));
        loginOverlay.addEventListener('click', (e) => {
            if (e.target === loginOverlay) loginOverlay.classList.add('hidden');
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
        if (sesi) {
            if (loginOverlay) loginOverlay.classList.add('hidden');
            if (btnOpenLogin) btnOpenLogin.style.display = 'none';
            if (btnLogout && btnLogout.parentElement) btnLogout.parentElement.style.display = 'block';
            if (labelUserAktif) labelUserAktif.textContent = sesi.nama;

            if (sesi.role === 'admin' && getAuthToken()) {
                document.body.classList.remove('role-siswa', 'role-guest');
                document.body.classList.add('role-admin');
                sessionStorage.setItem('admin_xte1', 'true');
            } else {
                document.body.classList.remove('role-admin', 'role-guest');
                document.body.classList.add('role-siswa');
                tutupBannerAdmin();
                sessionStorage.removeItem('admin_xte1');
            }
            renderPengumuman();
            bukaHalaman('home');
        } else {
            if (loginOverlay) loginOverlay.classList.add('hidden');
            if (btnOpenLogin) btnOpenLogin.style.display = 'inline-flex';
            if (btnLogout && btnLogout.parentElement) btnLogout.parentElement.style.display = 'none';
            if (labelUserAktif) labelUserAktif.textContent = 'Guest';

            document.body.classList.remove('role-siswa', 'role-admin');
            document.body.classList.add('role-guest');
            tutupBannerAdmin();
            sessionStorage.removeItem('admin_xte1');
            renderPengumuman();
            bukaHalaman('landing');
        }
    }

    const formLoginSiswa = document.getElementById('formLoginSiswa');
    if (formLoginSiswa) {
        formLoginSiswa.addEventListener('submit', function(e) {
            e.preventDefault();
            const nisInput = document.getElementById('inputNisSiswa').value.trim();
            const siswaCocok = daftarSiswa.find(s => s[1] === nisInput);
            if (siswaCocok) {
                sessionStorage.setItem('user_login_xte1', JSON.stringify({
                    role: 'siswa',
                    nis: siswaCocok[1],
                    nama: siswaCocok[2].split(' ')[0]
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
                sessionStorage.removeItem('fb_id_token');
                sessionStorage.removeItem('fb_refresh_token');
                terapkanSesiLogin();
            });
        });
    }


    // 1. Tab Jadwal (Pelajaran / Piket)
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            this.classList.add('active');
            const targetTab = document.getElementById(tabId);
            if (targetTab) targetTab.classList.add('active');
        });
    });

    // 2. Pencarian Daftar Siswa
    const inputCariSiswa = document.getElementById('cariSiswa');
    if (inputCariSiswa && bodySiswa) {
        inputCariSiswa.addEventListener('input', function() {
            const q = this.value.trim().toLowerCase();
            const filtered = daftarSiswa.filter(s =>
                s[0].toLowerCase().includes(q) ||
                s[1].toLowerCase().includes(q) ||
                s[2].toLowerCase().includes(q) ||
                s[3].toLowerCase().includes(q)
            );
            bodySiswa.innerHTML = filtered.length
                ? filtered.map(s => `<tr><td>${s[0]}</td><td>${s[1]}</td><td>${s[2]}</td><td>${s[3]}</td></tr>`).join('')
                : `<tr><td colspan="4" style="text-align:center;color:var(--text-muted);">Siswa tidak ditemukan.</td></tr>`;
        });
    }

    // 3. Absensi Harian
    const tglAbsenEl = document.getElementById('tanggalAbsenHariIni');
    const bodyAbsensi = document.getElementById('bodyAbsensi');
    const todayKey = new Date().toISOString().slice(0, 10);
    if (tglAbsenEl) {
        tglAbsenEl.textContent = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
    }

    let dataAbsensi = JSON.parse(localStorage.getItem('absen_xte1_' + todayKey) || '{}');
    daftarSiswa.forEach(s => {
        if (!dataAbsensi[s[0]]) dataAbsensi[s[0]] = 'H';
    });

    function updateRekapAbsen() {
        let h = 0, s = 0, i = 0, a = 0;
        Object.values(dataAbsensi).forEach(st => {
            if (st === 'H') h++;
            else if (st === 'S') s++;
            else if (st === 'I') i++;
            else if (st === 'A') a++;
        });
        const cH = document.getElementById('countHadir');
        const cS = document.getElementById('countSakit');
        const cI = document.getElementById('countIzin');
        const cA = document.getElementById('countAlfa');
        if (cH) cH.textContent = h;
        if (cS) cS.textContent = s;
        if (cI) cI.textContent = i;
        if (cA) cA.textContent = a;
    }

    function renderAbsensi() {
        if (!bodyAbsensi) return;
        bodyAbsensi.innerHTML = daftarSiswa.map(s => {
            const no = s[0];
            const st = dataAbsensi[no] || 'H';
            return `
                <tr>
                    <td>${no}</td>
                    <td>${s[2]}</td>
                    <td>
                        <div class="absen-group">
                            <button type="button" class="btn-status ${st === 'H' ? 'active-H' : ''}" data-no="${no}" data-st="H">H</button>
                            <button type="button" class="btn-status ${st === 'S' ? 'active-S' : ''}" data-no="${no}" data-st="S">S</button>
                            <button type="button" class="btn-status ${st === 'I' ? 'active-I' : ''}" data-no="${no}" data-st="I">I</button>
                            <button type="button" class="btn-status ${st === 'A' ? 'active-A' : ''}" data-no="${no}" data-st="A">A</button>
                        </div>
                    </td>
                </tr>`;
        }).join('');

        bodyAbsensi.querySelectorAll('.btn-status').forEach(btn => {
            btn.addEventListener('click', function() {
                const no = this.getAttribute('data-no');
                const st = this.getAttribute('data-st');
                dataAbsensi[no] = st;
                localStorage.setItem('absen_xte1_' + todayKey, JSON.stringify(dataAbsensi));
                renderAbsensi();
                updateRekapAbsen();
            });
        });
        updateRekapAbsen();
    }
    renderAbsensi();

    const btnResetAbsen = document.getElementById('btnResetAbsen');
    if (btnResetAbsen) {
        btnResetAbsen.addEventListener('click', () => {
            konfirmasiModern('Reset seluruh status absen hari ini menjadi Hadir (H)?', () => {
                daftarSiswa.forEach(s => { dataAbsensi[s[0]] = 'H'; });
                localStorage.setItem('absen_xte1_' + todayKey, JSON.stringify(dataAbsensi));
                renderAbsensi();
                tampilkanToast('📋 Absensi hari ini direset ke Hadir.');
            });
        });
    }

    // 4. Kalkulator Gelang Resistor & Hukum Ohm
    function formatOhm(val) {
        if (val >= 1000000) return (val / 1000000).toFixed(2).replace(/\.00$/, '') + ' MΩ';
        if (val >= 1000) return (val / 1000).toFixed(2).replace(/\.00$/, '') + ' kΩ';
        return val + ' Ω';
    }

    const b1 = document.getElementById('band1');
    const b2 = document.getElementById('band2');
    const b3 = document.getElementById('band3');
    const b4 = document.getElementById('band4');
    const hasilResistor = document.getElementById('hasilResistor');

    function hitungResistor() {
        if (!b1 || !b2 || !b3 || !b4 || !hasilResistor) return;
        const angka = parseInt(b1.value, 10) * 10 + parseInt(b2.value, 10);
        const pengali = parseFloat(b3.value);
        const tol = b4.value;
        hasilResistor.textContent = `${formatOhm(angka * pengali)} ${tol}`;
    }

    [b1, b2, b3, b4].forEach(el => {
        if (el) el.addEventListener('change', hitungResistor);
    });
    hitungResistor();

    const btnHitungOhm = document.getElementById('btnHitungOhm');
    if (btnHitungOhm) {
        btnHitungOhm.addEventListener('click', () => {
            const vEl = document.getElementById('ohmV');
            const iEl = document.getElementById('ohmI');
            const rEl = document.getElementById('ohmR');
            const outEl = document.getElementById('hasilOhm');
            if (!vEl || !iEl || !rEl || !outEl) return;

            const v = vEl.value.trim() !== '' ? parseFloat(vEl.value) : null;
            const i = iEl.value.trim() !== '' ? parseFloat(iEl.value) : null;
            const r = rEl.value.trim() !== '' ? parseFloat(rEl.value) : null;

            const terisi = [v, i, r].filter(x => x !== null && !isNaN(x)).length;
            if (terisi < 2) {
                outEl.textContent = 'Isi minimal 2 nilai!';
                return;
            }

            if (v === null) {
                outEl.textContent = `V = ${(i * r).toFixed(2)} Volt`;
            } else if (i === null) {
                if (r === 0) { outEl.textContent = 'R tidak boleh 0'; return; }
                outEl.textContent = `I = ${(v / r).toFixed(3)} Ampere`;
            } else if (r === null) {
                if (i === 0) { outEl.textContent = 'I tidak boleh 0'; return; }
                outEl.textContent = `R = ${(v / i).toFixed(2)} Ohm`;
            } else {
                outEl.textContent = `V=${v}V • I=${i}A • R=${r}Ω`;
            }
        });
    }

    // 5. Papan Tugas Kelas
    let daftarTugasData = JSON.parse(localStorage.getItem('tugas_xte1') || '[]');
    const formTugas = document.getElementById('formTugas');
    const ulTugas = document.getElementById('daftarTugas');

    function renderTugas() {
        if (!ulTugas) return;
        if (!daftarTugasData.length) {
            ulTugas.innerHTML = `<li class="kosong-info">Belum ada tugas tercatat.</li>`;
            return;
        }
        ulTugas.innerHTML = daftarTugasData.map((t, idx) => `
            <li>
                <div>
                    <strong>[${t.mapel}] ${t.judul}</strong>
                    <div class="ket-kas">Deadline: ${t.deadline}</div>
                </div>
                <button type="button" class="btn-hapus-item btn-hapus-tugas" data-idx="${idx}" title="Hapus">🗑️</button>
            </li>
        `).join('');

        ulTugas.querySelectorAll('.btn-hapus-tugas').forEach(btn => {
            btn.addEventListener('click', function() {
                const idx = parseInt(this.getAttribute('data-idx'), 10);
                daftarTugasData.splice(idx, 1);
                localStorage.setItem('tugas_xte1', JSON.stringify(daftarTugasData));
                renderTugas();
            });
        });
    }

    if (formTugas) {
        formTugas.addEventListener('submit', function(e) {
            e.preventDefault();
            const mapel = document.getElementById('mapelTugas').value.trim();
            const judul = document.getElementById('judulTugas').value.trim();
            const deadline = document.getElementById('deadlineTugas').value;
            if (!mapel || !judul || !deadline) return;
            daftarTugasData.unshift({ mapel, judul, deadline });
            localStorage.setItem('tugas_xte1', JSON.stringify(daftarTugasData));
            this.reset();
            renderTugas();
            tampilkanToast('📌 Tugas berhasil ditambahkan!');
        });
    }
    renderTugas();

    // 6. Kelompok Praktik Bengkel (otomatis terbagi dari 35 siswa -> 7 kelompok)
    const gridKelompok = document.getElementById('gridKelompok');
    if (gridKelompok) {
        const chunks = [];
        for (let i = 0; i < daftarSiswa.length; i += 5) {
            chunks.push(daftarSiswa.slice(i, i + 5));
        }
        gridKelompok.innerHTML = chunks.map((grp, idx) => `
            <div class="jadwal-card">
                <h4>Kelompok ${idx + 1}</h4>
                <ul>${grp.map(s => `<li>• ${s[2]}</li>`).join('')}</ul>
            </div>
        `).join('');
    }

    // 7. Inventaris & Peminjaman Alat
    let dataInventaris = JSON.parse(localStorage.getItem('inventaris_xte1') || '[]');
    const formInventaris = document.getElementById('formInventaris');
    const ulInventaris = document.getElementById('daftarInventaris');

    function renderInventaris() {
        if (!ulInventaris) return;
        if (!dataInventaris.length) {
            ulInventaris.innerHTML = `<li class="kosong-info">Tidak ada alat yang sedang dipinjam.</li>`;
            return;
        }
        ulInventaris.innerHTML = dataInventaris.map((item, idx) => `
            <li>
                <div>
                    <strong>${item.alat} (${item.jumlah} unit)</strong>
                    <div class="ket-kas">Peminjam: ${item.peminjam} • ${item.waktu}</div>
                </div>
                <button type="button" class="btn-reset btn-kembali-alat" data-idx="${idx}">Dikembalikan</button>
            </li>
        `).join('');

        ulInventaris.querySelectorAll('.btn-kembali-alat').forEach(btn => {
            btn.addEventListener('click', function() {
                const idx = parseInt(this.getAttribute('data-idx'), 10);
                dataInventaris.splice(idx, 1);
                localStorage.setItem('inventaris_xte1', JSON.stringify(dataInventaris));
                renderInventaris();
                tampilkanToast('🔧 Alat ditandai sudah dikembalikan.');
            });
        });
    }

    if (formInventaris) {
        formInventaris.addEventListener('submit', function(e) {
            e.preventDefault();
            const peminjam = document.getElementById('namaPeminjam').value.trim();
            const alat = document.getElementById('namaAlat').value.trim();
            const jumlah = parseInt(document.getElementById('jumlahAlat').value, 10);
            if (!peminjam || !alat || !jumlah) return;
            const waktu = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
            dataInventaris.unshift({ peminjam, alat, jumlah, waktu });
            localStorage.setItem('inventaris_xte1', JSON.stringify(dataInventaris));
            this.reset();
            renderInventaris();
            tampilkanToast('🔧 Peminjaman alat dicatat!');
        });
    }
    renderInventaris();

    // 8. Kas Kelas
    let dataKas = JSON.parse(localStorage.getItem('kas_xte1') || '[]');
    const formKas = document.getElementById('formKas');
    const riwayatKas = document.getElementById('riwayatKas');
    const totalSaldoEl = document.getElementById('totalSaldo');
    const btnResetKas = document.getElementById('btnResetKas');

    function formatRupiah(num) {
        return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
    }

    function renderKas() {
        if (!riwayatKas || !totalSaldoEl) return;
        let saldo = 0;
        dataKas.forEach(t => {
            saldo += (t.jenis === 'masuk' ? Number(t.nominal) : -Number(t.nominal));
        });
        totalSaldoEl.textContent = formatRupiah(saldo);

        if (!dataKas.length) {
            riwayatKas.innerHTML = `<li class="kosong-info">Belum ada transaksi kas.</li>`;
            return;
        }

        riwayatKas.innerHTML = dataKas.map((t, idx) => {
            const isMasuk = t.jenis === 'masuk';
            return `
                <li>
                    <div>
                        <strong>${t.keterangan}</strong>
                        <div class="ket-kas">${t.tanggal}</div>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;">
                        <span class="${isMasuk ? 'plus' : 'minus'}">${isMasuk ? '+' : '-'} ${formatRupiah(t.nominal)}</span>
                        <button type="button" class="btn-hapus-item btn-hapus-kas" data-idx="${idx}" title="Hapus">✕</button>
                    </div>
                </li>`;
        }).join('');

        riwayatKas.querySelectorAll('.btn-hapus-kas').forEach(btn => {
            btn.addEventListener('click', function() {
                const idx = parseInt(this.getAttribute('data-idx'), 10);
                dataKas.splice(idx, 1);
                localStorage.setItem('kas_xte1', JSON.stringify(dataKas));
                renderKas();
            });
        });
    }

    if (formKas) {
        formKas.addEventListener('submit', function(e) {
            e.preventDefault();
            const jenis = document.getElementById('jenisTransaksi').value;
            const nominal = parseInt(document.getElementById('nominalKas').value, 10);
            const keterangan = document.getElementById('keteranganKas').value.trim();
            if (!nominal || !keterangan) return;
            const tanggal = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
            dataKas.unshift({ jenis, nominal, keterangan, tanggal });
            localStorage.setItem('kas_xte1', JSON.stringify(dataKas));
            this.reset();
            renderKas();
            tampilkanToast('💰 Transaksi kas tersimpan!');
        });
    }

    if (btnResetKas) {
        btnResetKas.addEventListener('click', () => {
            konfirmasiModern('Reset seluruh riwayat dan saldo kas kelas?', () => {
                dataKas = [];
                localStorage.setItem('kas_xte1', JSON.stringify(dataKas));
                renderKas();
                tampilkanToast('💰 Data kas telah direset.');
            });
        });
    }
    renderKas();

    // 9. Kotak Saran
    let dataSaran = JSON.parse(localStorage.getItem('saran_xte1') || '[]');
    const formSaran = document.getElementById('formSaran');
    const ulSaran = document.getElementById('daftarSaran');

    function renderSaran() {
        if (!ulSaran) return;
        if (!dataSaran.length) {
            ulSaran.innerHTML = `<li class="kosong-info">Belum ada saran terkirim.</li>`;
            return;
        }
        ulSaran.innerHTML = dataSaran.map(s => `
            <li style="flex-direction:column;align-items:flex-start;gap:4px;">
                <strong>${s.nama || 'Anonim'} <small style="color:var(--text-muted);font-weight:400;">• ${s.waktu}</small></strong>
                <div class="ket-kas" style="color:var(--text-light);">${s.pesan}</div>
            </li>
        `).join('');
    }

    if (formSaran) {
        formSaran.addEventListener('submit', function(e) {
            e.preventDefault();
            const nama = document.getElementById('namaSaran').value.trim();
            const pesan = document.getElementById('pesanSaran').value.trim();
            if (!pesan) return;
            const waktu = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
            dataSaran.unshift({ nama, pesan, waktu });
            localStorage.setItem('saran_xte1', JSON.stringify(dataSaran));
            this.reset();
            renderSaran();
            alert('Terima kasih! Saran kamu sudah terkirim.');
        });
    }
    renderSaran();

    terapkanSesiLogin();
});

function tutupLightbox(e) {
    if (e.target.id === 'galleryLightbox') {
        e.target.style.display = 'none';
    }
}

window.addEventListener('scroll', () => {
    const btnTop = document.getElementById('btnScrollTop');
    if (!btnTop) return;
    btnTop.style.display = (document.body.scrollTop > 250 || document.documentElement.scrollTop > 250) ? 'block' : 'none';
});

function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function tampilkanToast(pesan, durasi = 3000) {
    const toast = document.getElementById('toastNotif');
    if (!toast) return;
    toast.innerText = pesan;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), durasi);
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
