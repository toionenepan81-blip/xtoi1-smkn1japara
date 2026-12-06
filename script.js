document.addEventListener('DOMContentLoaded', function() {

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
    // 5. KAS KELAS + MODE ADMIN BENDAHARA
const PIN_HASH = 'MTIzNA=='; // Base64 dari '1234' agar tidak langsung terbaca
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
        // Tombol Hapus hanya dirender jika isAdmin bernilai true
        const tombolHapus = isAdmin ? `<button type="button" class="btn-hapus-item" data-idx="${idx}">Hapus</button>` : '';
        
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
        b.addEventListener('click', function() {
            if (!isAdmin) return;
            if (confirm('Hapus transaksi ini?')) {
                dataKas.splice(parseInt(this.getAttribute('data-idx') || '0'), 1);
                renderKas();
            }
        });
    });
}

const btnSimpan = document.getElementById('btnSimpanKas');
if (btnSimpan) {
    btnSimpan.addEventListener('click', function() {
        if (!isAdmin) return alert('Akses ditolak!');
        const nom = parseInt(document.getElementById('nominalKas').value);
        const ket = document.getElementById('keteranganKas').value.trim();

        if (!nom || nom <= 0 || !ket) return alert('Lengkapi nominal dan keterangan!');

        const sekarang = new Date().toLocaleDateString('id-ID', {
            day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });

        dataKas.unshift({
            jenis: document.getElementById('jenisTransaksi').value,
            nominal: nom,
            keterangan: ket,
            waktu: sekarang
        });

        document.getElementById('nominalKas').value = '';
        document.getElementById('keteranganKas').value = '';
        renderKas();
        alert('Transaksi berhasil disimpan!');
    });
}

const btnReset = document.getElementById('btnResetKas');
if (btnReset) {
    btnReset.addEventListener('click', function() {
        if (!isAdmin) return;
        if (confirm('Yakin ingin menghapus seluruh riwayat kas?')) {
            dataKas = [];
            renderKas();
        }
    });
}

cekStatusAdmin();
renderKas();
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

    // 6. FITUR DAFTAR TUGAS & PR (PIN: 181)
    const PIN_PENGURUS = '181';
    let dataTugas = [];
    try { dataTugas = JSON.parse(localStorage.getItem('tugas_xte1') || '[]'); } catch (e) {}

    function renderTugas() {
        const listEl = document.getElementById('listTugas');
        if (!listEl) return;
        listEl.innerHTML = dataTugas.length ? '' : '<li class="kosong-info">Hore! Belum ada tugas atau PR aktif.</li>';

        dataTugas.forEach((item, idx) => {
            const li = document.createElement('li');
            li.style.alignItems = 'flex-start';
            li.innerHTML = `
                <div>
                    <span style="color: var(--primary); font-weight: 600;">${item.mapel}</span>
                    <div class="ket-kas" style="color: var(--text-light); margin-top: 4px;">${item.deskripsi}</div>
                    <small style="color: #fbbf24;">⏰ Deadline: ${item.deadline}</small>
                </div>
                <button type="button" class="btn-hapus-tugas btn-hapus-item" data-idx="${idx}">Selesai</button>
            `;
            listEl.appendChild(li);
        });

        try { localStorage.setItem('tugas_xte1', JSON.stringify(dataTugas)); } catch (e) {}

        document.querySelectorAll('.btn-hapus-tugas').forEach(b => {
            b.addEventListener('click', function() {
                if (prompt('Masukkan PIN Pengurus untuk menghapus tugas:') !== PIN_PENGURUS) return alert('PIN salah!');
                dataTugas.splice(parseInt(this.getAttribute('data-idx') || '0'), 1);
                renderTugas();
            });
        });
    }

    const btnTambahTugas = document.getElementById('btnTambahTugas');
    if (btnTambahTugas) {
        btnTambahTugas.addEventListener('click', function() {
            const mapel = document.getElementById('mapelTugas').value.trim();
            const desc = document.getElementById('deskripsiTugas').value.trim();
            const deadline = document.getElementById('deadlineTugas').value;
            const pin = document.getElementById('pinPengurus').value.trim();

            if (!mapel || !desc || !deadline) return alert('Lengkapi mata pelajaran, detail tugas, dan tanggal deadline!');
            if (pin !== PIN_PENGURUS) return alert('PIN Pengurus salah!');

            dataTugas.unshift({ mapel, deskripsi: desc, deadline });
            document.getElementById('mapelTugas').value = '';
            document.getElementById('deskripsiTugas').value = '';
            document.getElementById('deadlineTugas').value = '';
            document.getElementById('pinPengurus').value = '';
            renderTugas();
            alert('Tugas berhasil ditambahkan!');
        });
    }
    renderTugas();
    // 7. FITUR SARAN ANONIM (PAPAN & WHATSAPP)
    const NO_WA_KETUA = '6285643830478';
    let dataSaran = [];
    try { dataSaran = JSON.parse(localStorage.getItem('saran_xte1') || '[]'); } catch (e) {}

    function renderSaran() {
        const listEl = document.getElementById('listSaran');
        if (!listEl) return;
        listEl.innerHTML = dataSaran.length ? '' : '<li class="kosong-info">Belum ada saran masuk. Jadilah yang pertama!</li>';

        dataSaran.forEach((item) => {
            const li = document.createElement('li');
            li.style.flexDirection = 'column';
            li.style.alignItems = 'flex-start';
            li.innerHTML = `
                <span style="font-size: 0.78rem; color: var(--primary); font-weight: 600;">${item.kategori} • ${item.waktu}</span>
                <div class="ket-kas" style="color: var(--text-light); margin-top: 4px;">"${item.pesan}"</div>
            `;
            listEl.appendChild(li);
        });

        try { localStorage.setItem('saran_xte1', JSON.stringify(dataSaran)); } catch (e) {}
    }

    const btnKirimSaran = document.getElementById('btnKirimSaran');
    if (btnKirimSaran) {
        btnKirimSaran.addEventListener('click', function() {
            const kat = document.getElementById('kategoriSaran').value;
            const pesan = document.getElementById('isiSaran').value.trim();
            if (!pesan) return alert('Tulis pesan saran terlebih dahulu!');

            const waktu = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
            dataSaran.unshift({ kategori: kat, pesan, waktu });
            document.getElementById('isiSaran').value = '';
            renderSaran();
            alert('Saran anonim berhasil diposting!');
        });
    }

    const btnKirimWaSaran = document.getElementById('btnKirimWaSaran');
    if (btnKirimWaSaran) {
        btnKirimWaSaran.addEventListener('click', function() {
            const kat = document.getElementById('kategoriSaran').value;
            const pesan = document.getElementById('isiSaran').value.trim();
            if (!pesan) return alert('Tulis pesan saran terlebih dahulu!');

            const teksWa = encodeURIComponent(`*SARAN ANONIM WEB X TE 1*\nKategori: ${kat}\n\nPesan:\n"${pesan}"`);
            window.open(`https://wa.me{NO_WA_KETUA}?text=${teksWa}`, '_blank');
        });
    }
    renderSaran();

    // 8. KALKULATOR RESISTOR 4-GELANG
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

    // 9. KALKULATOR HUKUM OHM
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

});
