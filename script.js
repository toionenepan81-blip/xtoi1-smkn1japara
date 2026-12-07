'use strict';

/* =========================================================
   Portal Kelas X TE 1 — SMKN 1 Japara
   ---------------------------------------------------------
   Daftar isi:
    1. Konfigurasi
    2. Data (siswa, jadwal, warna resistor)
    3. Helper
    4. State
    5. Navigasi & tab
    6. Daftar siswa & jadwal
    7. Kas kelas
    8. Tugas & PR
    9. Saran anonim
   10. Inventaris & peminjaman alat
   11. Absensi harian
   12. Kalkulator (resistor, Ohm, kapasitor)
   13. Generator kelompok praktik
   14. Login & hak akses
   15. Inisialisasi

   Catatan keamanan: seluruh PIN di bawah ini tersimpan di sisi
   klien sehingga bisa dilihat siapa saja lewat "View Source".
   Cocok untuk pembatas tampilan kelas, bukan untuk melindungi
   data penting. Untuk keamanan sungguhan butuh server/back-end.
   ========================================================= */


/* ---------- 1. Konfigurasi ---------- */
const PIN_PENGURUS = '181';   // Sekretaris / pengurus
const PIN_BENDAHARA = '1234'; // Bendahara (mode admin kas)
const NO_WA_KETUA = '6285643830478';

const KEY = {
    kas: 'kas_xte1',
    tugas: 'tugas_xte1',
    saran: 'saran_xte1',
    pinjam: 'pinjam_xte1',
    absen: 'absen_xte1'
};

const SESI = {
    login: 'user_login_xte1',
    admin: 'admin_xte1',
    sekretaris: 'sekretaris_xte1'
};

const FORMAT_WAKTU_PENDEK = { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' };
const FORMAT_WAKTU_PANJANG = { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };
const FORMAT_TANGGAL = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };


/* ---------- 2. Data ---------- */
const daftarSiswa = [
    ['01', '262725254', "A'IM IBROHIM", 'L'],
    ['02', '262725255', 'ABDUL RONI SIHABUDIN', 'L'],
    ['03', '262725256', 'ADELIA PUTRI FEBRIANI', 'P'],
    ['04', '262725257', 'ALIF ALIYUDIN', 'L'],
    ['05', '262725258', 'AZKIYA SAHRUL FITRIYAH', 'P'],
    ['06', '262725259', 'DAVID DWI BAGASKARA', 'L'],
    ['07', '262725260', 'FAIZAL AL-FARIZI', 'L'],
    ['08', '262725261', 'FIXRI MAULANA', 'L'],
    ['09', '262725262', 'HAIKAL KEANU PUTRA IRAWAN', 'L'],
    ['10', '262725263', 'JESSIKA AULIA EPINA', 'P'],
    ['11', '262725264', "JIAN NUR 'ALIF", 'L'],
    ['12', '262725265', 'KAKA PRATAMA SAPUTRA', 'L'],
    ['13', '262725266', 'KAYSA AZHAR RANDI', 'L'],
    ['14', '262725267', 'LINTANG WIDIYANSYAH', 'L'],
    ['15', '262725268', 'LUIS VIDIK NURKHALIK', 'L'],
    ['16', '262725269', 'MAMUR JAYA HARTONO', 'L'],
    ['17', '262725270', 'MUHAMAD ALDO PERNANDO', 'L'],
    ['18', '262725271', 'MUHAMAD ARDIANSYAHBANA', 'L'],
    ['19', '262725272', 'MUHAMAD FADILLAH NURIZKI', 'L'],
    ['20', '262725273', 'MUHAMAD FIRLI', 'L'],
    ['21', '262725274', 'MUHAMAD RAFA ALFARIZI', 'L'],
    ['22', '262725275', 'MUHAMAD RAMADANI', 'L'],
    ['23', '262725276', 'MUHAMAD ZIBRIL', 'L'],
    ['24', '262725277', 'MUHAMMAD AIDIL FITRA ALFACHRIZA', 'L'],
    ['25', '262725279', 'NADIEN SULISTIA', 'P'],
    ['26', '262725280', 'NAZILA ZAHER SAPUTRA', 'L'],
    ['27', '262725281', 'NAZRIL NOVIANA PUTRA', 'L'],
    ['28', '262725282', 'PIKRI SEPTIAN', 'L'],
    ['29', '262725283', 'RADITIA PUTRA', 'L'],
    ['30', '262725284', 'RAHMAT HIDAYAT', 'L'],
    ['31', '262725285', 'RAMADAN', 'L'],
    ['32', '262725286', 'REFAN', 'L'],
    ['33', '262725287', 'TUBAGUS JAYA RASPATI', 'L'],
    ['34', '262725288', 'WISNU PANJI DINATA', 'L'],
    ['35', '262725289', 'YAFI ZUBAIR ADITYA', 'L']
].map(([no, nis, nama, jk]) => ({ no, nis, nama, jk }));

const jadwalPelajaran = {
    Senin: [
        'Jam 1: UPACARA',
        'Jam 2-5: IKKA (Lab Informatika • Nurul Annisa S.)',
        'Jam 6-8: IPAS (Lab TOI 3 • Cindy Pebrisintya)',
        'Jam 9-10: DPKI (Lab TOI 3 • Cindy Pebrisintya)'
    ],
    Selasa: [
        'Jam 1-4: DPK (Lab TOI 3 • Nurul Annisa S.)',
        'Jam 5-7: PJOK (Lap. 2 • Nana Suarna)',
        'Jam 8-10: IPAS (Lab TOI 3 • Cindy Pebrisintya)'
    ],
    Rabu: [
        'Jam 1-2: DPKM (Lab TOI 3 • Irfan M. Aripin)',
        'Jam 3-6: IPAS (Lab TOI 3 • Cindy Pebrisintya)',
        'Jam 7-10: DPK (Lab TOI 1 • Nurul Annisa S.)'
    ],
    Kamis: [
        'Jam 1-5: DPK (Lab TOI 3 • Irfan Saktiansyah)',
        'Jam 6-10: DPK (Lab TOI 3 • Irfan Saktiansyah)'
    ],
    Jumat: [
        'Jam 1: BINTAL',
        'Jam 2-5: IKKA (Lab Informatika • Nurul Annisa S.)',
        'Jam 6-7: DPKE (Lab TOI 3 • Rini Djunaedi)'
    ]
};

const jadwalPiket = {
    Senin: [
        'Faisal (Faizal Al-Farizi)', 'Luis (Luis Vidik Nurkhalik)', 'Ardi (Muhamad Ardiansyahbana)',
        'Septian (Pikri Septian)', 'Alip (Alif Aliyudin)', 'Nadin (Nadien Sulistia)',
        'Rafa (Muhamad Rafa Alfarizi)'
    ],
    Selasa: [
        'Mamat (Rahmat Hidayat)', 'Putra (Nazril Noviana Putra)', 'Firli (Muhamad Firli)',
        'Lia (Adelia Putri Febriani)', 'Randi (Kaysa Azhar Randi)', 'Ajil (Nazila Zaher Saputra)',
        'Zibril (Muhamad Zibril)'
    ],
    Rabu: [
        'Panji (Wisnu Panji Dinata)', 'Jaya (Mamur Jaya Hartono)', 'Aldo (Muhamad Aldo Pernando)',
        'Ramadan', 'Rizki (Muhamad Fadillah Nurizki)', "Aim (A'im Ibrohim)"
    ],
    Kamis: [
        'Kia (Azkiya Sahrul Fitriyah)', 'Bagus (Tubagus Jaya Raspati)', 'Yafi (Yafi Zubair Aditya)',
        'Radit (Raditia Putra)', 'David (David Dwi Bagaskara)', 'Haikal (Haikal Keanu Putra Irawan)',
        'Rama (Muhamad Ramadani)'
    ],
    Jumat: [
        'Aulia (Jessika Aulia Epina)', "Jian (Jian Nur 'Alif)", 'Fikri (Fixri Maulana)',
        'Aidil (Muhammad Aidil Fitra Alfachriza)', 'Lintang (Lintang Widiyansyah)',
        'Kaka (Kaka Pratama Saputra)', 'Roni (Abdul Roni Sihabudin)'
    ]
};

// Warna gelang resistor. Untuk gelang 1 & 2, urutan array = nilai digitnya.
const WARNA_ANGKA = [
    { nama: 'Hitam',    hex: '#000000' },
    { nama: 'Cokelat',  hex: '#8B4513' },
    { nama: 'Merah',    hex: '#ef4444' },
    { nama: 'Oranye',   hex: '#f97316' },
    { nama: 'Kuning',   hex: '#eab308' },
    { nama: 'Hijau',    hex: '#22c55e' },
    { nama: 'Biru',     hex: '#3b82f6' },
    { nama: 'Ungu',     hex: '#a855f7' },
    { nama: 'Abu-abu',  hex: '#64748b' },
    { nama: 'Putih',    hex: '#ffffff' }
];

const WARNA_PENGALI = [
    { nama: 'Hitam',   hex: '#000000', nilai: 1,       label: '×1Ω' },
    { nama: 'Cokelat', hex: '#8B4513', nilai: 10,      label: '×10Ω' },
    { nama: 'Merah',   hex: '#ef4444', nilai: 100,     label: '×100Ω' },
    { nama: 'Oranye',  hex: '#f97316', nilai: 1000,    label: '×1kΩ' },
    { nama: 'Kuning',  hex: '#eab308', nilai: 10000,   label: '×10kΩ' },
    { nama: 'Hijau',   hex: '#22c55e', nilai: 100000,  label: '×100kΩ' },
    { nama: 'Biru',    hex: '#3b82f6', nilai: 1000000, label: '×1MΩ' },
    { nama: 'Emas',    hex: '#eab308', nilai: 0.1,     label: '×0.1Ω' },
    { nama: 'Perak',   hex: '#cbd5e1', nilai: 0.01,    label: '×0.01Ω' }
];

const WARNA_TOLERANSI = [
    { nama: 'Cokelat', hex: '#8B4513', label: '±1%' },
    { nama: 'Merah',   hex: '#ef4444', label: '±2%' },
    { nama: 'Emas',    hex: '#eab308', label: '±5%' },
    { nama: 'Perak',   hex: '#cbd5e1', label: '±10%' }
];


/* ---------- 3. Helper ---------- */
const $ = (id) => document.getElementById(id);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

/** Escape teks dari input pengguna sebelum disisipkan lewat innerHTML. */
function escapeHtml(nilai = '') {
    const peta = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(nilai).replace(/[&<>"']/g, (c) => peta[c]);
}

function muatJSON(key, fallback) {
    try {
        const mentah = localStorage.getItem(key);
        return mentah ? JSON.parse(mentah) : fallback;
    } catch (e) {
        return fallback;
    }
}

function simpanJSON(key, nilai) {
    try {
        localStorage.setItem(key, JSON.stringify(nilai));
    } catch (e) { /* penyimpanan penuh / diblokir: abaikan */ }
}

function muatSesiLogin() {
    try {
        return JSON.parse(sessionStorage.getItem(SESI.login) || 'null');
    } catch (e) {
        return null;
    }
}

const waktuSekarang = (format) => new Date().toLocaleDateString('id-ID', format);

function formatRupiah(angka = 0) {
    const awalan = angka < 0 ? '-Rp ' : 'Rp ';
    return awalan + Math.abs(angka).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

const bulatkan = (angka, desimal = 3) => parseFloat(Number(angka).toFixed(desimal));

function bukaWhatsApp(pesan, nomor = '') {
    window.open(`https://wa.me/${nomor}?text=${encodeURIComponent(pesan)}`, '_blank');
}

/** Pastikan tautan memakai http(s). Kembalikan '' bila tidak valid. */
function normalisasiUrl(url) {
    if (!url) return '';
    const lengkap = /^https?:\/\//i.test(url) ? url : 'https://' + url;
    try {
        const u = new URL(lengkap);
        return (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : '';
    } catch (e) {
        return '';
    }
}

function isiOpsi(select, daftar, dipilih) {
    select.innerHTML = daftar
        .map((item, i) => `<option value="${i}"${i === dipilih ? ' selected' : ''}>${escapeHtml(item)}</option>`)
        .join('');
}

const kosongHtml = (teks) => `<li class="kosong-info">${teks}</li>`;


/* ---------- 4. State ---------- */
const state = {
    isAdmin: sessionStorage.getItem(SESI.admin) === 'true',
    isSekretaris: sessionStorage.getItem(SESI.sekretaris) === 'true',
    kas: muatJSON(KEY.kas, []),
    tugas: muatJSON(KEY.tugas, []),
    saran: muatJSON(KEY.saran, []),
    pinjaman: muatJSON(KEY.pinjam, []),
    absen: {},
    kelompokTerakhir: []
};

const tanggalHariIni = waktuSekarang(FORMAT_TANGGAL);


/* ---------- 5. Navigasi & tab ---------- */
function bukaHalaman(nama = 'home') {
    $$('.page-view').forEach((p) => p.classList.remove('active'));
    $$('.nav-item').forEach((i) => i.classList.toggle('active', i.dataset.page === nama));

    const target = $('page-' + nama);
    if (target) target.classList.add('active');

    $('navLinks').classList.remove('active');
    window.scrollTo(0, 0);
}

function pasangNavigasi() {
    $('mobileMenu').addEventListener('click', () => $('navLinks').classList.toggle('active'));

    $$('.nav-item, .nav-jump, .logo').forEach((el) => {
        el.addEventListener('click', (e) => {
            e.preventDefault();
            bukaHalaman(el.dataset.page || 'home');
        });
    });

    $$('.tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            $$('.tab-btn, .tab-content').forEach((el) => el.classList.remove('active'));
            btn.classList.add('active');
            const target = $(btn.dataset.tab);
            if (target) target.classList.add('active');
        });
    });
}


/* ---------- 6. Daftar siswa & jadwal ---------- */
function renderDaftarSiswa() {
    $('bodySiswa').innerHTML = daftarSiswa
        .map((s) => `<tr><td>${s.no}</td><td>${s.nis}</td><td>${escapeHtml(s.nama)}</td><td>${s.jk}</td></tr>`)
        .join('');

    $$('.jumlah-siswa').forEach((el) => { el.textContent = daftarSiswa.length; });

    $('searchSiswa').addEventListener('input', (e) => {
        const kata = e.target.value.toLowerCase();
        $$('#tabelSiswa tbody tr').forEach((baris) => {
            baris.style.display = baris.textContent.toLowerCase().includes(kata) ? '' : 'none';
        });
    });
}

function kartuJadwal(hari, daftar) {
    const item = daftar.map((teks) => `<li>${escapeHtml(teks)}</li>`).join('');
    return `<div class="jadwal-card"><h4>${hari}</h4><ul>${item}</ul></div>`;
}

function renderJadwal() {
    $('gridPelajaran').innerHTML = Object.entries(jadwalPelajaran)
        .map(([hari, daftar]) => kartuJadwal(hari, daftar)).join('');

    $('gridPiket').innerHTML = Object.entries(jadwalPiket)
        .map(([hari, daftar]) => kartuJadwal(hari, daftar)).join('');
}

function renderHariIni() {
    const namaHari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const hariIni = namaHari[new Date().getDay()];
    const listMapel = $('pelajaranHariIni');
    const listPiket = $('piketHariIni');

    $('hariIniLabel').textContent = hariIni;

    if (jadwalPelajaran[hariIni]) {
        listMapel.innerHTML = jadwalPelajaran[hariIni].map((m) => `<li>${escapeHtml(m)}</li>`).join('');
        listPiket.innerHTML = jadwalPiket[hariIni].map((p) => `<li>• ${escapeHtml(p)}</li>`).join('');
    } else {
        listMapel.innerHTML = '<li class="text-primary">🎉 Hari Libur! Tidak ada jadwal pelajaran.</li>';
        listPiket.innerHTML = '<li class="text-muted">Tidak ada jadwal piket hari ini.</li>';
    }
}


/* ---------- 7. Kas kelas ---------- */
function terapkanModeAdmin() {
    $$('.admin-only').forEach((el) => { el.hidden = !state.isAdmin; });
    $('btnToggleAdmin').textContent = state.isAdmin ? '🔓 Keluar Admin' : '🔒 Mode Admin';
}

function renderKas() {
    const saldo = state.kas.reduce((total, t) => total + (t.jenis === 'masuk' ? t.nominal : -t.nominal), 0);

    $('riwayatKas').innerHTML = state.kas.length
        ? state.kas.map((item, idx) => {
            const masuk = item.jenis === 'masuk';
            const waktu = item.waktu ? `<small class="redup">(${escapeHtml(item.waktu)})</small>` : '';
            const tombolHapus = state.isAdmin
                ? `<button type="button" class="btn-hapus-item" data-idx="${idx}">Hapus</button>`
                : '';
            return `
                <li>
                    <div>
                        <span class="${masuk ? 'plus' : 'minus'}">${masuk ? '+' : '-'} ${formatRupiah(item.nominal)}</span>
                        <div class="ket-kas">${escapeHtml(item.keterangan)} ${waktu}</div>
                    </div>
                    ${tombolHapus}
                </li>`;
        }).join('')
        : kosongHtml('Belum ada riwayat transaksi.');

    $('totalSaldo').textContent = formatRupiah(saldo);
    $('lastUpdate').textContent = state.kas.length
        ? `Terakhir diperbarui: ${state.kas[0].waktu || 'Baru saja'}`
        : 'Belum ada transaksi';
}

function pasangKas() {
    $('btnToggleAdmin').addEventListener('click', () => {
        if (state.isAdmin) {
            state.isAdmin = false;
            sessionStorage.removeItem(SESI.admin);
            terapkanModeAdmin();
            renderKas();
            return;
        }

        const pin = prompt('Masukkan PIN Bendahara:');
        if (pin === PIN_BENDAHARA) {
            state.isAdmin = true;
            sessionStorage.setItem(SESI.admin, 'true');
            terapkanModeAdmin();
            renderKas();
            alert('Mode Admin Aktif!');
        } else if (pin !== null) {
            alert('PIN salah!');
        }
    });

    $('btnSimpanKas').addEventListener('click', () => {
        if (!state.isAdmin) return alert('Akses ditolak!');

        const nominal = parseInt($('nominalKas').value, 10);
        const keterangan = $('keteranganKas').value.trim();
        if (!nominal || nominal <= 0 || !keterangan) return alert('Lengkapi nominal dan keterangan!');

        state.kas.unshift({
            jenis: $('jenisTransaksi').value,
            nominal,
            keterangan,
            waktu: waktuSekarang(FORMAT_WAKTU_PANJANG)
        });
        simpanJSON(KEY.kas, state.kas);

        $('nominalKas').value = '';
        $('keteranganKas').value = '';
        renderKas();
        alert('Transaksi berhasil disimpan!');
    });

    $('btnResetKas').addEventListener('click', () => {
        if (!state.isAdmin) return;
        if (confirm('Yakin ingin menghapus seluruh riwayat kas?')) {
            state.kas = [];
            simpanJSON(KEY.kas, state.kas);
            renderKas();
        }
    });

    $('riwayatKas').addEventListener('click', (e) => {
        const tombol = e.target.closest('.btn-hapus-item');
        if (!tombol || !state.isAdmin) return;
        if (confirm('Hapus transaksi ini?')) {
            state.kas.splice(Number(tombol.dataset.idx), 1);
            simpanJSON(KEY.kas, state.kas);
            renderKas();
        }
    });
}


/* ---------- 8. Tugas & PR ---------- */
function renderTugas() {
    $('listTugas').innerHTML = state.tugas.length
        ? state.tugas.map((item, idx) => {
            const link = normalisasiUrl(item.linkDrive);
            const tombolDrive = link
                ? `<div><a class="btn-drive" href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">📂 Buka File di Google Drive</a></div>`
                : '';
            const tombolSelesai = state.isAdmin
                ? `<button type="button" class="btn-hapus-tugas btn-hapus-item" data-idx="${idx}">Selesai</button>`
                : '';
            return `
                <li class="rata-atas">
                    <div class="item-isi">
                        <span class="item-judul">${escapeHtml(item.mapel)}</span>
                        <div class="ket-kas terang-atas">${escapeHtml(item.deskripsi)}</div>
                        <small class="item-deadline">⏰ Deadline: ${escapeHtml(item.deadline)}</small>
                        ${tombolDrive}
                    </div>
                    ${tombolSelesai}
                </li>`;
        }).join('')
        : kosongHtml('Hore! Belum ada tugas atau PR aktif.');
}

function pasangTugas() {
    $('btnTambahTugas').addEventListener('click', () => {
        if (!state.isAdmin) return alert('Hanya Admin yang dapat menambah tugas!');

        const mapel = $('mapelTugas').value.trim();
        const deskripsi = $('deskripsiTugas').value.trim();
        const deadline = $('deadlineTugas').value;
        const linkMentah = $('linkDriveTugas').value.trim();

        if (!mapel || !deskripsi || !deadline) {
            return alert('Lengkapi mata pelajaran, detail tugas, dan tanggal deadline!');
        }

        const linkDrive = normalisasiUrl(linkMentah);
        if (linkMentah && !linkDrive) return alert('Link Google Drive tidak valid!');

        state.tugas.unshift({ mapel, deskripsi, deadline, linkDrive });
        simpanJSON(KEY.tugas, state.tugas);

        ['mapelTugas', 'deskripsiTugas', 'deadlineTugas', 'linkDriveTugas'].forEach((id) => { $(id).value = ''; });
        renderTugas();
        alert('Tugas berhasil ditambahkan!');
    });

    $('listTugas').addEventListener('click', (e) => {
        const tombol = e.target.closest('.btn-hapus-tugas');
        if (!tombol || !state.isAdmin) return;
        if (confirm('Tandai tugas ini sudah selesai dan hapus?')) {
            state.tugas.splice(Number(tombol.dataset.idx), 1);
            simpanJSON(KEY.tugas, state.tugas);
            renderTugas();
        }
    });
}


/* ---------- 9. Saran anonim ---------- */
function renderSaran() {
    $('listSaran').innerHTML = state.saran.length
        ? state.saran.map((item) => `
            <li class="kolom">
                <span class="saran-meta">${escapeHtml(item.kategori)} • ${escapeHtml(item.waktu)}</span>
                <div class="ket-kas terang-atas">"${escapeHtml(item.pesan)}"</div>
            </li>`).join('')
        : kosongHtml('Belum ada saran masuk. Jadilah yang pertama!');
}

function pasangSaran() {
    $('btnKirimSaran').addEventListener('click', () => {
        const kategori = $('kategoriSaran').value;
        const pesan = $('isiSaran').value.trim();
        if (!pesan) return alert('Tulis pesan saran terlebih dahulu!');

        state.saran.unshift({ kategori, pesan, waktu: waktuSekarang(FORMAT_WAKTU_PENDEK) });
        simpanJSON(KEY.saran, state.saran);

        $('isiSaran').value = '';
        renderSaran();
        alert('Saran anonim berhasil diposting!');
    });

    $('btnKirimWaSaran').addEventListener('click', () => {
        const kategori = $('kategoriSaran').value;
        const pesan = $('isiSaran').value.trim();
        if (!pesan) return alert('Tulis pesan saran terlebih dahulu!');

        bukaWhatsApp(`*SARAN ANONIM WEB X TE 1*\nKategori: ${kategori}\n\nPesan:\n"${pesan}"`, NO_WA_KETUA);
    });
}


/* ---------- 10. Inventaris & peminjaman alat ---------- */
function renderPinjaman() {
    $('listPinjaman').innerHTML = state.pinjaman.length
        ? state.pinjaman.map((item, idx) => {
            const tombolKembali = state.isAdmin
                ? `<button type="button" class="btn-kembali-alat btn-reset" data-idx="${idx}">Kembalikan</button>`
                : '';
            return `
                <li>
                    <div>
                        <span class="item-judul">${escapeHtml(item.alat)}</span>
                        <div class="ket-kas terang">Peminjam: <strong>${escapeHtml(item.peminjam)}</strong></div>
                        <small class="item-waktu">🕒 Dipinjam: ${escapeHtml(item.waktu)}</small>
                    </div>
                    ${tombolKembali}
                </li>`;
        }).join('')
        : kosongHtml('Semua alat bengkel lengkap di lemari.');
}

function pasangInventaris() {
    const select = $('pilihSiswaPinjam');
    daftarSiswa.forEach((s) => {
        const opsi = document.createElement('option');
        opsi.value = `${s.no} - ${s.nama}`;
        opsi.textContent = `${s.no}. ${s.nama}`;
        select.appendChild(opsi);
    });

    $('btnCatatPinjam').addEventListener('click', () => {
        if (!state.isAdmin) return alert('Hanya Admin yang dapat mencatat peminjaman alat!');

        const peminjam = select.value;
        const alat = $('namaAlatPinjam').value.trim();
        if (!peminjam || !alat) return alert('Pilih nama peminjam dan isi nama alat!');

        state.pinjaman.unshift({ peminjam, alat, waktu: waktuSekarang(FORMAT_WAKTU_PENDEK) });
        simpanJSON(KEY.pinjam, state.pinjaman);

        select.value = '';
        $('namaAlatPinjam').value = '';
        renderPinjaman();
        alert('Peminjaman alat berhasil dicatat!');
    });

    $('listPinjaman').addEventListener('click', (e) => {
        const tombol = e.target.closest('.btn-kembali-alat');
        if (!tombol || !state.isAdmin) return;
        if (confirm('Konfirmasi bahwa alat ini sudah dikembalikan?')) {
            state.pinjaman.splice(Number(tombol.dataset.idx), 1);
            simpanJSON(KEY.pinjam, state.pinjaman);
            renderPinjaman();
            alert('Alat berhasil dikembalikan!');
        }
    });
}


/* ---------- 11. Absensi harian ---------- */
function muatAbsen() {
    const tersimpan = muatJSON(KEY.absen, null);
    const data = (tersimpan && tersimpan.tanggal === tanggalHariIni && tersimpan.data) || {};

    // Status bawaan: Hadir (H). Data lama dari hari lain otomatis dibuang.
    daftarSiswa.forEach((s) => { if (!data[s.no]) data[s.no] = 'H'; });
    return data;
}

function simpanAbsen() {
    simpanJSON(KEY.absen, { tanggal: tanggalHariIni, data: state.absen });
}

function terapkanModeSekretaris() {
    const tombol = $('btnToggleSekretaris');
    tombol.textContent = state.isSekretaris ? '🔓 Keluar Sekretaris' : '🔒 Mode Sekretaris';
    tombol.classList.toggle('is-active', state.isSekretaris);
    $('btnResetAbsen').hidden = !state.isSekretaris;
}

function renderAbsensi() {
    const hitung = { H: 0, S: 0, I: 0, A: 0 };
    const kunci = state.isSekretaris ? '' : 'disabled';

    $('bodyAbsensi').innerHTML = daftarSiswa.map((s) => {
        const status = state.absen[s.no] || 'H';
        hitung[status]++;

        const tombol = ['H', 'S', 'I', 'A'].map((st) =>
            `<button type="button" class="btn-status ${status === st ? 'active-' + st : ''}" data-no="${s.no}" data-st="${st}" ${kunci}>${st}</button>`
        ).join('');

        return `
            <tr>
                <td>${s.no}</td>
                <td>${escapeHtml(s.nama)}</td>
                <td><div class="absen-group">${tombol}</div></td>
            </tr>`;
    }).join('');

    $('countHadir').textContent = hitung.H;
    $('countSakit').textContent = hitung.S;
    $('countIzin').textContent = hitung.I;
    $('countAlfa').textContent = hitung.A;
}

function susunLaporanAbsen() {
    const daftarNama = { S: [], I: [], A: [] };
    let hadir = 0;

    daftarSiswa.forEach((s) => {
        const status = state.absen[s.no];
        if (status === 'H') hadir++;
        else if (daftarNama[status]) daftarNama[status].push(`- ${s.nama}`);
    });

    const baris = (ikon, label, daftar) =>
        `${ikon} ${label}: ${daftar.length}\n${daftar.length ? daftar.join('\n') + '\n' : ''}`;

    return `*LAPORAN ABSENSI KELAS X TE 1*\n`
        + `📅 ${tanggalHariIni}\n`
        + `Total Siswa: ${daftarSiswa.length}\n\n`
        + `✅ Hadir: ${hadir}\n`
        + baris('🤒', 'Sakit', daftarNama.S)
        + baris('📩', 'Izin', daftarNama.I)
        + baris('❌', 'Alfa', daftarNama.A);
}

function pasangAbsensi() {
    $('tanggalAbsenHariIni').textContent = tanggalHariIni;
    state.absen = muatAbsen();

    $('btnToggleSekretaris').addEventListener('click', () => {
        if (state.isSekretaris) {
            state.isSekretaris = false;
            sessionStorage.removeItem(SESI.sekretaris);
            terapkanModeSekretaris();
            renderAbsensi();
            return;
        }

        const pin = prompt('Masukkan PIN Sekretaris:');
        if (pin === PIN_PENGURUS) {
            state.isSekretaris = true;
            sessionStorage.setItem(SESI.sekretaris, 'true');
            terapkanModeSekretaris();
            renderAbsensi();
            alert('Mode Sekretaris Aktif!');
        } else if (pin !== null) {
            alert('PIN Sekretaris salah!');
        }
    });

    $('bodyAbsensi').addEventListener('click', (e) => {
        const tombol = e.target.closest('.btn-status');
        if (!tombol || !state.isSekretaris) return;

        state.absen[tombol.dataset.no] = tombol.dataset.st;
        simpanAbsen();
        renderAbsensi();
    });

    $('btnResetAbsen').addEventListener('click', () => {
        if (!state.isSekretaris) return alert('Aktifkan Mode Sekretaris terlebih dahulu!');
        if (confirm('Reset semua status kehadiran menjadi Hadir (H)?')) {
            daftarSiswa.forEach((s) => { state.absen[s.no] = 'H'; });
            simpanAbsen();
            renderAbsensi();
        }
    });

    $('btnKirimWaAbsen').addEventListener('click', () => bukaWhatsApp(susunLaporanAbsen()));
}


/* ---------- 12. Kalkulator ---------- */

/* 12a. Resistor 4 gelang */
function hitungResistor() {
    const digit1 = WARNA_ANGKA[$('gelang1').value];
    const digit2 = WARNA_ANGKA[$('gelang2').value];
    const pengali = WARNA_PENGALI[$('gelang3').value];
    const toleransi = WARNA_TOLERANSI[$('gelang4').value];

    $('visGelang1').style.background = digit1.hex;
    $('visGelang2').style.background = digit2.hex;
    $('visGelang3').style.background = pengali.hex;
    $('visGelang4').style.background = toleransi.hex;

    const ohm = (WARNA_ANGKA.indexOf(digit1) * 10 + WARNA_ANGKA.indexOf(digit2)) * pengali.nilai;
    let tampil;

    if (ohm >= 1000000) tampil = `${bulatkan(ohm / 1000000, 2)} MΩ`;
    else if (ohm >= 1000) tampil = `${bulatkan(ohm / 1000, 2)} kΩ`;
    else tampil = `${bulatkan(ohm, 2)} Ω`;

    $('hasilResistor').textContent = `${tampil} ${toleransi.label}`;
}

function pasangResistor() {
    // Pilihan awal: Cokelat-Hitam-Merah-Emas = 1 kΩ ±5%
    isiOpsi($('gelang1'), WARNA_ANGKA.map((w, i) => `1: ${w.nama} (${i})`), 1);
    isiOpsi($('gelang2'), WARNA_ANGKA.map((w, i) => `2: ${w.nama} (${i})`), 0);
    isiOpsi($('gelang3'), WARNA_PENGALI.map((w) => `3: ${w.nama} (${w.label})`), 2);
    isiOpsi($('gelang4'), WARNA_TOLERANSI.map((w) => `4: ${w.nama} (${w.label})`), 2);

    ['gelang1', 'gelang2', 'gelang3', 'gelang4'].forEach((id) => {
        $(id).addEventListener('change', hitungResistor);
    });
    hitungResistor();
}

/* 12b. Hukum Ohm */
function hitungOhm() {
    let v = parseFloat($('ohmV').value);
    let i = parseFloat($('ohmI').value);
    let r = parseFloat($('ohmR').value);

    const terisi = [v, i, r].filter((n) => !isNaN(n)).length;
    if (terisi !== 2) return alert('Isi tepat 2 nilai (V, I, atau R) dan kosongkan 1 kolom yang dicari!');

    if (isNaN(v)) {
        v = i * r;
    } else if (isNaN(i)) {
        if (r === 0) return alert('Hambatan (R) tidak boleh 0!');
        i = v / r;
    } else {
        if (i === 0) return alert('Arus (I) tidak boleh 0!');
        r = v / i;
    }

    $('hasilOhm').textContent = `V = ${bulatkan(v)} V  |  I = ${bulatkan(i)} A  |  R = ${bulatkan(r)} Ω`;
    $('hasilDaya').textContent = `Daya Listrik (P): ${bulatkan(v * i)} Watt`;
}

function resetOhm() {
    ['ohmV', 'ohmI', 'ohmR'].forEach((id) => { $(id).value = ''; });
    $('hasilOhm').textContent = 'V = - | I = - | R = -';
    $('hasilDaya').textContent = 'Daya Listrik (P): - Watt';
}

/* 12c. Kode kapasitor 3 digit */
function hitungKapasitor() {
    const kode = $('kodeKapasitor').value.trim();
    const toleransi = $('toleransiKapasitor').value;

    if (!/^\d{3}$/.test(kode)) {
        return alert('Masukkan tepat 3 digit angka kode kapasitor (Contoh: 104, 223, 471)!');
    }

    const nilaiPf = (parseInt(kode[0], 10) * 10 + parseInt(kode[1], 10)) * Math.pow(10, parseInt(kode[2], 10));
    const nilaiNf = nilaiPf / 1000;
    const nilaiUf = nilaiPf / 1000000;

    const fmt = (angka) => parseFloat(angka.toPrecision(6)).toLocaleString('id-ID', { maximumFractionDigits: 6 });

    let utama;
    if (nilaiUf >= 1) utama = `${fmt(nilaiUf)} µF`;
    else if (nilaiNf >= 1) utama = `${fmt(nilaiNf)} nF (${fmt(nilaiUf)} µF)`;
    else utama = `${fmt(nilaiPf)} pF`;

    $('hasilKapasitorUtama').textContent = utama;
    $('hasilKapasitorDetail').textContent = `${fmt(nilaiPf)} pF  |  Toleransi: ${toleransi}`;
}

function pasangKalkulator() {
    pasangResistor();

    $('btnHitungOhm').addEventListener('click', hitungOhm);
    $('btnResetOhm').addEventListener('click', resetOhm);

    $('btnHitungKapasitor').addEventListener('click', hitungKapasitor);
    $('kodeKapasitor').addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/[^0-9]/g, '');
        if (e.target.value.length === 3) hitungKapasitor();
    });
}


/* ---------- 13. Generator kelompok praktik ---------- */
function acakKelompok() {
    const jumlah = parseInt($('jumlahKelompok').value, 10);
    const nama = daftarSiswa.map((s) => s.nama);

    // Fisher-Yates shuffle
    for (let i = nama.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [nama[i], nama[j]] = [nama[j], nama[i]];
    }

    state.kelompokTerakhir = Array.from({ length: jumlah }, () => []);
    nama.forEach((n, idx) => state.kelompokTerakhir[idx % jumlah].push(n));

    $('hasilKelompokGrid').innerHTML = state.kelompokTerakhir.map((anggota, index) => `
        <div class="jadwal-card">
            <h4>Kelompok ${index + 1} <small class="text-muted" style="font-weight: 400;">(${anggota.length} orang)</small></h4>
            <ul>${anggota.map((n, i) => `<li>${i + 1}. ${escapeHtml(n)}</li>`).join('')}</ul>
        </div>`).join('');

    $('btnShareKelompokWa').hidden = false;
}

function bagikanKelompok() {
    if (!state.kelompokTerakhir.length) return;

    let pesan = '*PEMBAGIAN KELOMPOK PRAKTIK X TE 1*\n\n';
    state.kelompokTerakhir.forEach((anggota, index) => {
        pesan += `*Kelompok ${index + 1}:*\n`;
        anggota.forEach((n, i) => { pesan += `${i + 1}. ${n}\n`; });
        pesan += '\n';
    });

    bukaWhatsApp(pesan);
}

function pasangKelompok() {
    $('btnAcakKelompok').addEventListener('click', acakKelompok);
    $('btnShareKelompokWa').addEventListener('click', bagikanKelompok);
}


/* ---------- 14. Login & hak akses ---------- */
function renderSemua() {
    terapkanModeAdmin();
    renderKas();
    terapkanModeSekretaris();
    renderAbsensi();
    renderTugas();
    renderPinjaman();
}

/**
 * Menerapkan sesi login yang tersimpan.
 * Tampilan khusus siswa (read-only) diatur lewat class `role-siswa` di <body>,
 * aturannya ada di bagian akhir style.css.
 */
function terapkanSesiLogin() {
    const sesi = muatSesiLogin();
    const overlay = $('loginOverlay');

    if (!sesi) {
        document.body.classList.remove('role-siswa', 'role-admin');
        overlay.classList.remove('hidden');
        return;
    }

    overlay.classList.add('hidden');
    $('labelUserAktif').textContent = sesi.nama;

    const admin = sesi.role === 'admin';
    document.body.classList.toggle('role-admin', admin);
    document.body.classList.toggle('role-siswa', !admin);

    state.isAdmin = admin;
    state.isSekretaris = admin;

    [SESI.admin, SESI.sekretaris].forEach((key) => {
        if (admin) sessionStorage.setItem(key, 'true');
        else sessionStorage.removeItem(key);
    });

    renderSemua();
}

function pasangLogin() {
    $$('.login-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
            $$('.login-tab, .login-form').forEach((el) => el.classList.remove('active'));
            tab.classList.add('active');
            $(tab.dataset.role === 'admin' ? 'formLoginAdmin' : 'formLoginSiswa').classList.add('active');
        });
    });

    // Login siswa: cocokkan NIS
    $('formLoginSiswa').addEventListener('submit', (e) => {
        e.preventDefault();
        const nis = $('inputNisSiswa').value.trim();
        const siswa = daftarSiswa.find((s) => s.nis === nis);

        if (!siswa) {
            return alert('NIS tidak ditemukan! Pastikan NIS sesuai data kelas X TE 1.');
        }

        sessionStorage.setItem(SESI.login, JSON.stringify({
            role: 'siswa',
            nis: siswa.nis,
            nama: siswa.nama.split(' ')[0]
        }));
        $('inputNisSiswa').value = '';
        terapkanSesiLogin();
        alert('Selamat datang, ' + siswa.nama + '!');
    });

    // Login admin: username + PIN pengurus/bendahara
    $('formLoginAdmin').addEventListener('submit', (e) => {
        e.preventDefault();
        const user = $('inputUserAdmin').value.trim().toLowerCase();
        const pin = $('inputPinAdmin').value.trim();

        if (user !== 'admin' || (pin !== PIN_PENGURUS && pin !== PIN_BENDAHARA)) {
            return alert('Username atau PIN Admin salah!');
        }

        sessionStorage.setItem(SESI.login, JSON.stringify({ role: 'admin', nama: 'Admin' }));
        $('inputUserAdmin').value = '';
        $('inputPinAdmin').value = '';
        terapkanSesiLogin();
        alert('Login Admin Berhasil! Semua akses pengurus aktif.');
    });

    $('btnLogout').addEventListener('click', (e) => {
        e.preventDefault();
        if (!confirm('Yakin ingin keluar dari akun?')) return;

        [SESI.login, SESI.admin, SESI.sekretaris].forEach((key) => sessionStorage.removeItem(key));
        terapkanSesiLogin();
    });
}


/* ---------- 15. Inisialisasi ---------- */
document.addEventListener('DOMContentLoaded', () => {
    pasangNavigasi();
    renderDaftarSiswa();
    renderJadwal();
    renderHariIni();

    pasangKas();
    pasangTugas();
    pasangSaran();
    pasangInventaris();
    pasangAbsensi();
    pasangKalkulator();
    pasangKelompok();
    pasangLogin();

    renderSaran();
    renderSemua();
    terapkanSesiLogin();
});
