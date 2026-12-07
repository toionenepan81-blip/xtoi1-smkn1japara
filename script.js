document.addEventListener('DOMContentLoaded', function() {

    // =========================================================================
    // KONFIGURASI DATABASE ONLINE (FIREBASE REALTIME DATABASE) & TELEGRAM BOT
    // =========================================================================
    const FIREBASE_DB_URL = 'https://web-xte1-default-rtdb.asia-southeast1.firebasedatabase.app';
    const TELEGRAM_BOT_TOKEN = '9059795346:AAElnWnuvVHRaHWDqJIEEvg-mjpL8tkHAtY';
    const TELEGRAM_CHAT_ID = '9005873173';

    function isFirebaseReady() {
        return FIREBASE_DB_URL && FIREBASE_DB_URL.startsWith('https://') && !FIREBASE_DB_URL.includes('MASUKKAN_URL');
    }

    // Helper REST API Firebase
    async function fbGet(path) {
        if (!isFirebaseReady()) return null;
        const res = await fetch(`${FIREBASE_DB_URL}/${path}.json`);
        if (!res.ok) throw new Error('Gagal mengambil data dari Firebase');
        return await res.json();
    }

    async function fbPost(path, data) {
        if (!isFirebaseReady()) return null;
        const res = await fetch(`${FIREBASE_DB_URL}/${path}.json`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!res.ok) throw new Error('Gagal menyimpan data ke Firebase');
        return await res.json();
    }

    async function fbDelete(path) {
        if (!isFirebaseReady()) return null;
        const res = await fetch(`${FIREBASE_DB_URL}/${path}.json`, {
            method: 'DELETE'
        });
        if (!res.ok) throw new Error('Gagal menghapus data di Firebase');
        return true;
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

    const bodySiswa = document.getElementById('bodySiswa');
    if (bodySiswa) {
        bodySiswa.innerHTML = daftarSiswa.map(s => `<tr><td>${s[0]}</td><td>${s[1]}</td><td>${s[2]}</td><td>${s[3]}</td></tr>`).join('');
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
    }

    document.querySelectorAll('.nav-item, .nav-jump, .logo').forEach(el => {
        el.addEventListener('click', function(e) {
            e.preventDefault();
            bukaHalaman(this.getAttribute('data-page') || 'home');
        });
    });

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
    if (searchInput) {
        searchInput.addEventListener('keyup', function() {
            const f = this.value.toLowerCase();
            document.querySelectorAll("#tabelSiswa tbody tr").forEach(r => {
                r.style.display = r.textContent.toLowerCase().includes(f) ? "" : "none";
            });
        });
    }

    // 5. KAS KELAS + MODE ADMIN BENDAHARA (ONLINE FIREBASE)
    const PIN_HASH = 'MTIzNA=='; // Base64 dari '1234'
    let isAdmin = sessionStorage.getItem('admin_xte1') === 'true';
    let dataKas = [];
    try { dataKas = JSON.parse(localStorage.getItem('kas_xte1') || '[]'); } catch (e) {}

    function cekStatusAdmin() {
        const btnToggle = document.getElementById('btnToggleAdmin');
        document.querySelectorAll('.admin-only').forEach(el => {
            el.style.display = isAdmin ? (el.classList.contains('kas-form') ? 'flex' : 'inline-block') : 'none';
        });
        if (btnToggle) {
            btnToggle.textContent = isAdmin ? '🔓 Keluar Admin' : '🔒 Mode Admin';
        }
    }

    const btnToggleAdmin = document.getElementById('btnToggleAdmin');
    if (btnToggleAdmin) {
        btnToggleAdmin.addEventListener('click', function() {
            if (isAdmin) {
                isAdmin = false;
                sessionStorage.removeItem('admin_xte1');
                cekStatusAdmin();
                renderKas();
            } else {
                const inputPin = prompt('Masukkan PIN Bendahara:');
                if (inputPin && btoa(inputPin) === PIN_HASH) {
                    isAdmin = true;
                    sessionStorage.setItem('admin_xte1', 'true');
                    cekStatusAdmin();
                    renderKas();
                    alert('Mode Admin Aktif!');
                } else if (inputPin !== null) {
                    alert('PIN salah!');
                }
            }
        });
    }

    function formatRupiah(a = 0) {
        const prefix = a < 0 ? '-Rp ' : 'Rp ';
        return prefix + Math.abs(a).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    }

    async function muatKasOnline() {
        if (!isFirebaseReady()) return;
        try {
            const obj = await fbGet('kas');
            if (obj) {
                dataKas = Object.entries(obj).map(([id, val]) => ({ id, ...val })).reverse();
            } else {
                dataKas = [];
            }
            localStorage.setItem('kas_xte1', JSON.stringify(dataKas));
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

        dataKas.forEach((item, idx) => {
            saldo += item.jenis === 'masuk' ? item.nominal : -item.nominal;
            const li = document.createElement('li');
            const tombolHapus = isAdmin ? `<button type="button" class="btn-hapus-item" data-idx="${idx}" data-id="${item.id || ''}">Hapus</button>` : '';
            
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

        try { localStorage.setItem('kas_xte1', JSON.stringify(dataKas)); } catch (e) {}

        document.querySelectorAll('.btn-hapus-item').forEach(b => {
            b.addEventListener('click', async function() {
                if (!isAdmin) return;
                if (confirm('Hapus transaksi ini?')) {
                    const idx = parseInt(this.getAttribute('data-idx') || '0');
                    const fbId = this.getAttribute('data-id');
                    if (isFirebaseReady() && fbId) {
                        await fbDelete('kas/' + fbId);
                        await muatKasOnline();
                    } else {
                        dataKas.splice(idx, 1);
                        renderKas();
                    }
                }
            });
        });
    }

    const btnSimpan = document.getElementById('btnSimpanKas');
    if (btnSimpan) {
        btnSimpan.addEventListener('click', async function() {
            if (!isAdmin) return alert('Akses ditolak!');
            const nom = parseInt(document.getElementById('nominalKas').value);
            const ket = document.getElementById('keteranganKas').value.trim();

            if (!nom || nom <= 0 || !ket) return alert('Lengkapi nominal dan keterangan!');

            const sekarang = new Date().toLocaleDateString('id-ID', {
                day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
            });

            const itemBaru = {
                jenis: document.getElementById('jenisTransaksi').value,
                nominal: nom,
                keterangan: ket,
                waktu: sekarang
            };

            btnSimpan.disabled = true;
            try {
                if (isFirebaseReady()) {
                    await fbPost('kas', itemBaru);
                    await muatKasOnline();
                } else {
                    dataKas.unshift(itemBaru);
                    renderKas();
                }
                document.getElementById('nominalKas').value = '';
                document.getElementById('keteranganKas').value = '';
                alert('Transaksi berhasil disimpan!');
            } catch (e) {
                alert('Gagal menyimpan kas: ' + e.message);
            } finally {
                btnSimpan.disabled = false;
            }
        });
    }

    const btnReset = document.getElementById('btnResetKas');
    if (btnReset) {
        btnReset.addEventListener('click', async function() {
            if (!isAdmin) return;
            if (confirm('Yakin ingin menghapus seluruh riwayat kas?')) {
                if (isFirebaseReady()) {
                    await fbDelete('kas');
                    await muatKasOnline();
                } else {
                    dataKas = [];
                    renderKas();
                }
            }
        });
    }

    cekStatusAdmin();
    renderKas();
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

    // 7. FITUR DAFTAR TUGAS & PR + LINK GOOGLE DRIVE (ONLINE FIREBASE)
    const PIN_PENGURUS = '181';
    let dataTugas = [];
    try { dataTugas = JSON.parse(localStorage.getItem('tugas_xte1') || '[]'); } catch (e) {}

    async function muatTugasOnline() {
        if (!isFirebaseReady()) return;
        try {
            const obj = await fbGet('tugas');
            if (obj) {
                dataTugas = Object.entries(obj).map(([id, val]) => ({ id, ...val })).reverse();
            } else {
                dataTugas = [];
            }
            localStorage.setItem('tugas_xte1', JSON.stringify(dataTugas));
            renderTugas();
        } catch (e) {
            console.error('Gagal muat tugas online:', e);
        }
    }

    function renderTugas() {
        const listEl = document.getElementById('listTugas');
        if (!listEl) return;
        listEl.innerHTML = dataTugas.length ? '' : '<li class="kosong-info">Hore! Belum ada tugas atau PR aktif.</li>';

        dataTugas.forEach((item, idx) => {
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

            const btnSelesai = isAdmin ? `<button type="button" class="btn-hapus-tugas btn-hapus-item" data-idx="${idx}" data-id="${item.id || ''}">Selesai</button>` : '';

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

        try { localStorage.setItem('tugas_xte1', JSON.stringify(dataTugas)); } catch (e) {}

        document.querySelectorAll('.btn-hapus-tugas').forEach(b => {
            b.addEventListener('click', async function() {
                if (!isAdmin) return;
                if (confirm('Tandai tugas ini sudah selesai dan hapus?')) {
                    const idx = parseInt(this.getAttribute('data-idx') || '0');
                    const fbId = this.getAttribute('data-id');
                    if (isFirebaseReady() && fbId) {
                        await fbDelete('tugas/' + fbId);
                        await muatTugasOnline();
                    } else {
                        dataTugas.splice(idx, 1);
                        renderTugas();
                    }
                }
            });
        });
    }

    const btnTambahTugas = document.getElementById('btnTambahTugas');
    if (btnTambahTugas) {
        btnTambahTugas.addEventListener('click', async function() {
            if (!isAdmin) return alert('Hanya Admin yang dapat menambah tugas!');
            const mapel = document.getElementById('mapelTugas').value.trim();
            const desc = document.getElementById('deskripsiTugas').value.trim();
            const deadline = document.getElementById('deadlineTugas').value;
            let linkDrive = document.getElementById('linkDriveTugas').value.trim();

            if (!mapel || !desc || !deadline) return alert('Lengkapi mata pelajaran, detail tugas, dan tanggal deadline!');

            if (linkDrive && !/^https?:\/\//i.test(linkDrive)) {
                linkDrive = 'https://' + linkDrive;
            }

            const tugasBaru = { mapel, deskripsi: desc, deadline, linkDrive };
            btnTambahTugas.disabled = true;

            try {
                if (isFirebaseReady()) {
                    await fbPost('tugas', tugasBaru);
                    await muatTugasOnline();
                } else {
                    dataTugas.unshift(tugasBaru);
                    renderTugas();
                }
                document.getElementById('mapelTugas').value = '';
                document.getElementById('deskripsiTugas').value = '';
                document.getElementById('deadlineTugas').value = '';
                document.getElementById('linkDriveTugas').value = '';
                const pinEl = document.getElementById('pinPengurus');
                if (pinEl) pinEl.value = '';
                alert('Tugas berhasil ditambahkan!');
            } catch (e) {
                alert('Gagal menambah tugas: ' + e.message);
            } finally {
                btnTambahTugas.disabled = false;
            }
        });
    }
    renderTugas();
    muatTugasOnline();

    // 8. FITUR SARAN ANONIM (ONLINE FIREBASE + TELEGRAM BOT + MENU HAPUS)
    let dataSaran = [];
    try {
        dataSaran = JSON.parse(localStorage.getItem('saran_xte1') || '[]');
    } catch (e) {}

    function verifikasiAksesHapusSaran() {
        if (isAdmin) return true;
        const pinInput = prompt('Masukkan PIN Admin (181 / 1234) untuk menghapus saran:');
        if (pinInput === null) return false;
        if (pinInput === '181' || btoa(pinInput) === PIN_HASH) {
            isAdmin = true;
            sessionStorage.setItem('admin_xte1', 'true');
            cekStatusAdmin();
            return true;
        }
        alert('PIN Admin salah! Hanya pengurus yang dapat menghapus papan saran.');
        return false;
    }

    async function muatSaranOnline() {
        if (!isFirebaseReady()) return;
        try {
            const obj = await fbGet('saran');
            if (obj) {
                dataSaran = Object.entries(obj).map(([id, val]) => ({ id, ...val })).reverse();
            } else {
                dataSaran = [];
            }
            localStorage.setItem('saran_xte1', JSON.stringify(dataSaran));
            renderSaran();
        } catch (e) {
            console.error('Gagal muat saran online:', e);
        }
    }

    function renderSaran() {
        const listEl = document.getElementById('listSaran');
        if (!listEl) return;

        let toolbarEl = document.getElementById('toolbarSaran');
        if (!toolbarEl) {
            toolbarEl = document.createElement('div');
            toolbarEl.id = 'toolbarSaran';
            toolbarEl.style.cssText = 'display: flex; justify-content: flex-end; align-items: center; margin-bottom: 10px; gap: 8px;';
            listEl.parentNode.insertBefore(toolbarEl, listEl);
        }

        toolbarEl.innerHTML = '';
        if (dataSaran.length > 0) {
            const btnKosongkan = document.createElement('button');
            btnKosongkan.type = 'button';
            btnKosongkan.textContent = '🗑️ Kosongkan Papan Saran';
            btnKosongkan.style.cssText = 'background: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid #ef4444; padding: 6px 12px; border-radius: 8px; font-size: 0.78rem; font-weight: 600; cursor: pointer;';
            btnKosongkan.addEventListener('click', async function () {
                if (!verifikasiAksesHapusSaran()) return;
                if (confirm('Yakin ingin menghapus SEMUA saran di papan ini?')) {
                    if (isFirebaseReady()) {
                        await fbDelete('saran');
                        await muatSaranOnline();
                    } else {
                        dataSaran = [];
                        renderSaran();
                    }
                    alert('Papan saran berhasil dikosongkan!');
                }
            });
            toolbarEl.appendChild(btnKosongkan);
        }

        listEl.innerHTML = '';
        if (dataSaran.length === 0) {
            listEl.innerHTML = '<li class="kosong-info">Belum ada saran masuk. Jadilah yang pertama!</li>';
            return;
        }

        dataSaran.forEach((item, idx) => {
            const li = document.createElement('li');
            li.style.cssText = 'display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;';

            const kontenDiv = document.createElement('div');
            kontenDiv.style.flex = '1';

            const spanHeader = document.createElement('span');
            spanHeader.style.cssText = 'font-size: 0.78rem; color: var(--primary); font-weight: 600;';
            spanHeader.textContent = item.kategori + ' • ' + item.waktu;

            const divPesan = document.createElement('div');
            divPesan.className = 'ket-kas';
            divPesan.style.cssText = 'color: var(--text-light); margin-top: 4px;';
            divPesan.textContent = '"' + item.pesan + '"';

            kontenDiv.appendChild(spanHeader);
            kontenDiv.appendChild(divPesan);

            const btnHapusSatu = document.createElement('button');
            btnHapusSatu.type = 'button';
            btnHapusSatu.textContent = 'Hapus';
            btnHapusSatu.style.cssText = 'background: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid #ef4444; padding: 4px 10px; border-radius: 6px; font-size: 0.74rem; font-weight: 600; cursor: pointer; flex-shrink: 0;';
            btnHapusSatu.addEventListener('click', async function () {
                if (!verifikasiAksesHapusSaran()) return;
                if (confirm('Hapus saran ini dari papan?')) {
                    if (isFirebaseReady() && item.id) {
                        await fbDelete('saran/' + item.id);
                        await muatSaranOnline();
                    } else {
                        dataSaran.splice(idx, 1);
                        renderSaran();
                    }
                }
            });

            li.appendChild(kontenDiv);
            li.appendChild(btnHapusSatu);
            listEl.appendChild(li);
        });

        try {
            localStorage.setItem('saran_xte1', JSON.stringify(dataSaran));
        } catch (e) {}
    }

    async function kirimKeTelegram(kategori, pesan) {
        const teksTelegram = '📩 SARAN ANONIM WEB X TE 1\n\nKategori: ' + kategori + '\nPesan:\n"' + pesan + '"';
        const url = 'https://api.telegram.org/bot' + TELEGRAM_BOT_TOKEN + '/sendMessage';

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: TELEGRAM_CHAT_ID,
                text: teksTelegram
            })
        });

        const data = await response.json();
        if (!data.ok) {
            throw new Error(data.description || 'Gagal mengirim ke Telegram');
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
                await kirimKeTelegram(kat, pesan);

                const waktu = new Date().toLocaleDateString('id-ID', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit'
                });
                const saranBaru = { kategori: kat, pesan: pesan, waktu: waktu };

                if (isFirebaseReady()) {
                    await fbPost('saran', saranBaru);
                    await muatSaranOnline();
                } else {
                    dataSaran.unshift(saranBaru);
                    renderSaran();
                }

                inputPesan.value = '';
                alert('Saran anonim berhasil terkirim ke Ketua Kelas!');
            } catch (error) {
                console.error('Error:', error);
                alert('Gagal mengirim saran: ' + error.message);
            } finally {
                btnKirimSaran.disabled = false;
                btnKirimSaran.textContent = teksAsli;
            }
        });
    }

    renderSaran();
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

    // 11. FITUR INVENTARIS & PEMINJAMAN ALAT BENGKEL (ONLINE FIREBASE)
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
    try { dataPinjaman = JSON.parse(localStorage.getItem('pinjam_xte1') || '[]'); } catch (e) {}

    async function muatPinjamanOnline() {
        if (!isFirebaseReady()) return;
        try {
            const obj = await fbGet('pinjaman');
            if (obj) {
                dataPinjaman = Object.entries(obj).map(([id, val]) => ({ id, ...val })).reverse();
            } else {
                dataPinjaman = [];
            }
            localStorage.setItem('pinjam_xte1', JSON.stringify(dataPinjaman));
            renderPinjaman();
        } catch (e) {
            console.error('Gagal muat pinjaman online:', e);
        }
    }

    function renderPinjaman() {
        const listEl = document.getElementById('listPinjaman');
        if (!listEl) return;

        listEl.innerHTML = dataPinjaman.length ? '' : '<li class="kosong-info">Semua alat bengkel lengkap di lemari.</li>';

        dataPinjaman.forEach((item, idx) => {
            const li = document.createElement('li');
            const btnKembali = isAdmin ? `<button type="button" class="btn-kembali-alat btn-reset" data-idx="${idx}" data-id="${item.id || ''}">Kembalikan</button>` : '';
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

        try { localStorage.setItem('pinjam_xte1', JSON.stringify(dataPinjaman)); } catch (e) {}

        document.querySelectorAll('.btn-kembali-alat').forEach(btn => {
            btn.addEventListener('click', async function() {
                if (!isAdmin) return;
                if (confirm('Konfirmasi bahwa alat ini sudah dikembalikan?')) {
                    const idx = parseInt(this.getAttribute('data-idx') || '0');
                    const fbId = this.getAttribute('data-id');
                    if (isFirebaseReady() && fbId) {
                        await fbDelete('pinjaman/' + fbId);
                        await muatPinjamanOnline();
                    } else {
                        dataPinjaman.splice(idx, 1);
                        renderPinjaman();
                    }
                    alert('Alat berhasil dikembalikan!');
                }
            });
        });
    }

    const btnCatatPinjam = document.getElementById('btnCatatPinjam');
    if (btnCatatPinjam) {
        btnCatatPinjam.addEventListener('click', async function() {
            if (!isAdmin) return alert('Hanya Admin yang dapat mencatat peminjaman alat!');
            const peminjam = document.getElementById('pilihSiswaPinjam').value;
            const alat = document.getElementById('namaAlatPinjam').value.trim();

            if (!peminjam || !alat) return alert('Pilih nama peminjam dan isi nama alat!');

            const waktu = new Date().toLocaleDateString('id-ID', {
                day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
            });

            const pinjamBaru = { peminjam, alat, waktu };
            btnCatatPinjam.disabled = true;

            try {
                if (isFirebaseReady()) {
                    await fbPost('pinjaman', pinjamBaru);
                    await muatPinjamanOnline();
                } else {
                    dataPinjaman.unshift(pinjamBaru);
                    renderPinjaman();
                }
                document.getElementById('pilihSiswaPinjam').value = '';
                document.getElementById('namaAlatPinjam').value = '';
                const pinInvEl = document.getElementById('pinInventaris');
                if (pinInvEl) pinInvEl.value = '';
                alert('Peminjaman alat berhasil dicatat!');
            } catch (e) {
                alert('Gagal mencatat peminjaman: ' + e.message);
            } finally {
                btnCatatPinjam.disabled = false;
            }
        });
    }
    renderPinjaman();
    muatPinjamanOnline();

    // 12. FITUR ABSENSI HARIAN + PROTEKSI SEKRETARIS/ADMIN
    let isSekretaris = sessionStorage.getItem('sekretaris_xte1') === 'true';

    const tanggalAbsenEl = document.getElementById('tanggalAbsenHariIni');
    const opsiTanggal = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    const teksTanggalHariIni = new Date().toLocaleDateString('id-ID', opsiTanggal);
    if (tanggalAbsenEl) tanggalAbsenEl.textContent = teksTanggalHariIni;

    let dataAbsen = {};
    try {
        const saved = JSON.parse(localStorage.getItem('absen_xte1'));
        if (saved && saved.tanggal === teksTanggalHariIni) {
            dataAbsen = saved.data || {};
        }
    } catch (e) {}

    daftarSiswa.forEach(s => {
        if (!dataAbsen[s[0]]) dataAbsen[s[0]] = 'H';
    });

    function cekStatusSekretaris() {
        const btnToggle = document.getElementById('btnToggleSekretaris');
        const btnReset = document.getElementById('btnResetAbsen');

        if (btnToggle) {
            btnToggle.textContent = isSekretaris ? '🔓 Keluar Sekretaris' : '🔒 Mode Sekretaris';
            btnToggle.style.borderColor = isSekretaris ? 'var(--success)' : 'var(--primary)';
            btnToggle.style.color = isSekretaris ? 'var(--success)' : 'var(--primary)';
        }
        if (btnReset) {
            btnReset.style.display = isSekretaris ? 'inline-block' : 'none';
        }
    }

    const btnToggleSekretaris = document.getElementById('btnToggleSekretaris');
    if (btnToggleSekretaris) {
        btnToggleSekretaris.addEventListener('click', function() {
            if (isSekretaris) {
                isSekretaris = false;
                sessionStorage.removeItem('sekretaris_xte1');
                cekStatusSekretaris();
                renderAbsensi();
            } else {
                const inputPin = prompt('Masukkan PIN Sekretaris:');
                if (inputPin === PIN_PENGURUS) {
                    isSekretaris = true;
                    sessionStorage.setItem('sekretaris_xte1', 'true');
                    cekStatusSekretaris();
                    renderAbsensi();
                    alert('Mode Sekretaris Aktif!');
                } else if (inputPin !== null) {
                    alert('PIN Sekretaris salah!');
                }
            }
        });
    }

    function renderAbsensi() {
        const tbody = document.getElementById('bodyAbsensi');
        if (!tbody) return;

        let cH = 0, cS = 0, cI = 0, cA = 0;
        tbody.innerHTML = '';

        daftarSiswa.forEach(s => {
            const no = s[0];
            const nama = s[2];
            const status = dataAbsen[no] || 'H';

            if (status === 'H') cH++;
            else if (status === 'S') cS++;
            else if (status === 'I') cI++;
            else if (status === 'A') cA++;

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
        if (elH) elH.textContent = cH;
        if (elS) elS.textContent = cS;
        if (elI) elI.textContent = cI;
        if (elA) elA.textContent = cA;

        try {
            localStorage.setItem('absen_xte1', JSON.stringify({
                tanggal: teksTanggalHariIni,
                data: dataAbsen
            }));
        } catch (e) {}

        if (isSekretaris) {
            document.querySelectorAll('.btn-status').forEach(btn => {
                btn.addEventListener('click', function() {
                    const noSiswa = this.getAttribute('data-no');
                    const statusBaru = this.getAttribute('data-st');
                    dataAbsen[noSiswa] = statusBaru;
                    renderAbsensi();
                });
            });
        }
    }

    const btnResetAbsen = document.getElementById('btnResetAbsen');
    if (btnResetAbsen) {
        btnResetAbsen.addEventListener('click', function() {
            if (!isSekretaris) return alert('Aktifkan Mode Sekretaris terlebih dahulu!');
            if (confirm('Reset semua status kehadiran menjadi Hadir (H)?')) {
                daftarSiswa.forEach(s => { dataAbsen[s[0]] = 'H'; });
                renderAbsensi();
            }
        });
    }

    const btnKirimWaAbsen = document.getElementById('btnKirimWaAbsen');
    if (btnKirimWaAbsen) {
        btnKirimWaAbsen.addEventListener('click', function() {
            let sakitList = [], izinList = [], alfaList = [];
            let cH = 0;

            daftarSiswa.forEach(s => {
                const st = dataAbsen[s[0]];
                if (st === 'H') cH++;
                else if (st === 'S') sakitList.push(`- ${s[2]}`);
                else if (st === 'I') izinList.push(`- ${s[2]}`);
                else if (st === 'A') alfaList.push(`- ${s[2]}`);
            });

            let pesan = `*LAPORAN ABSENSI KELAS X TE 1*\n`;
            pesan += `📅 ${teksTanggalHariIni}\n`;
            pesan += `Total Siswa: ${daftarSiswa.length}\n\n`;
            pesan += `✅ Hadir: ${cH}\n`;
            pesan += `🤒 Sakit: ${sakitList.length}\n${sakitList.length ? sakitList.join('\n') + '\n' : ''}`;
            pesan += `📩 Izin: ${izinList.length}\n${izinList.length ? izinList.join('\n') + '\n' : ''}`;
            pesan += `❌ Alfa: ${alfaList.length}\n${alfaList.length ? alfaList.join('\n') + '\n' : ''}`;

            window.open('https://wa.me/?text=' + encodeURIComponent(pesan), '_blank');
        });
    }

    cekStatusSekretaris();
    renderAbsensi();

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

    // 15. SISTEM AUTENTIKASI LOGIN (ADMIN & SISWA - READ ONLY UNTUK SISWA)
    const loginOverlay = document.getElementById('loginOverlay');
    const labelUserAktif = document.getElementById('labelUserAktif');
    const btnLogout = document.getElementById('btnLogout');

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
        const boxTugas = document.getElementById('formTugasBox') || document.getElementById('mapelTugas')?.parentElement;
        const boxAlat = document.getElementById('formInventarisBox') || document.getElementById('pilihSiswaPinjam')?.parentElement;
        const pinTugas = document.getElementById('pinPengurus');
        const pinAlat = document.getElementById('pinInventaris');

        if (sesi && loginOverlay) {
            loginOverlay.classList.add('hidden');
            if (labelUserAktif) labelUserAktif.textContent = sesi.nama;

            if (sesi.role === 'admin') {
                document.body.classList.remove('role-siswa');
                document.body.classList.add('role-admin');
                isAdmin = true;
                isSekretaris = true;
                sessionStorage.setItem('admin_xte1', 'true');
                sessionStorage.setItem('sekretaris_xte1', 'true');

                if (boxTugas) boxTugas.style.display = 'flex';
                if (boxAlat) boxAlat.style.display = 'flex';
                if (pinTugas) pinTugas.style.display = 'none';
                if (pinAlat) pinAlat.style.display = 'none';
            } else {
                document.body.classList.remove('role-admin');
                document.body.classList.add('role-siswa');
                isAdmin = false;
                isSekretaris = false;
                sessionStorage.removeItem('admin_xte1');
                sessionStorage.removeItem('sekretaris_xte1');

                if (boxTugas) boxTugas.style.display = 'none';
                if (boxAlat) boxAlat.style.display = 'none';
            }

            cekStatusAdmin();
            renderKas();
            cekStatusSekretaris();
            renderAbsensi();
            renderTugas();
            renderPinjaman();
        } else if (loginOverlay) {
            document.body.classList.remove('role-siswa', 'role-admin');
            loginOverlay.classList.remove('hidden');
        }
    }

    // Proses Login Siswa (Cek NIS)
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

    // Proses Login Admin
    const formLoginAdmin = document.getElementById('formLoginAdmin');
    if (formLoginAdmin) {
        formLoginAdmin.addEventListener('submit', function(e) {
            e.preventDefault();
            const user = document.getElementById('inputUserAdmin').value.trim().toLowerCase();
            const pin = document.getElementById('inputPinAdmin').value.trim();

            if (user === 'admin' && (pin === '181' || btoa(pin) === 'MTIzNA==')) {
                sessionStorage.setItem('user_login_xte1', JSON.stringify({
                    role: 'admin',
                    nama: 'Admin'
                }));
                document.getElementById('inputUserAdmin').value = '';
                document.getElementById('inputPinAdmin').value = '';
                terapkanSesiLogin();
                alert('Login Admin Berhasil! Semua akses pengurus aktif.');
            } else {
                alert('Username atau PIN Admin salah!');
            }
        });
    }

    // Tombol Logout
    if (btnLogout) {
        btnLogout.addEventListener('click', function(e) {
            e.preventDefault();
            if (confirm('Yakin ingin keluar dari akun?')) {
                sessionStorage.removeItem('user_login_xte1');
                sessionStorage.removeItem('admin_xte1');
                sessionStorage.removeItem('sekretaris_xte1');
                terapkanSesiLogin();
            }
        });
    }

    terapkanSesiLogin();

});
