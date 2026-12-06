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

// 5. KAS KELAS + PIN BENDAHARA (1234)
const PIN_BENDAHARA = '1234';
let dataKas = [];
try { dataKas = JSON.parse(localStorage.getItem('kas_xte1') || '[]'); } catch (e) {}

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
        li.innerHTML = `
            <div>
                <span class="${item.jenis === 'masuk' ? 'plus' : 'minus'}">
                    ${item.jenis === 'masuk' ? '+' : '-'} ${formatRupiah(item.nominal)}
                </span>
                <div class="ket-kas">${item.keterangan} <small style="opacity:0.7">${item.waktu ? '(' + item.waktu + ')' : ''}</small></div>
            </div>
            <button type="button" class="btn-hapus-item" data-idx="${idx}">Hapus</button>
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
            if (prompt('Masukkan PIN Bendahara:') !== PIN_BENDAHARA) return alert('PIN salah!');
            dataKas.splice(parseInt(this.getAttribute('data-idx') || '0'), 1);
            renderKas();
        });
    });
}

const btnSimpan = document.getElementById('btnSimpanKas');
if (btnSimpan) {
    btnSimpan.addEventListener('click', function() {
        const nom = parseInt(document.getElementById('nominalKas').value);
        const ket = document.getElementById('keteranganKas').value.trim();
        const pin = document.getElementById('pinBendahara').value.trim();

        if (!nom || nom <= 0 || !ket) return alert('Lengkapi nominal dan keterangan!');
        if (pin !== PIN_BENDAHARA) return alert('PIN Bendahara salah!');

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
        document.getElementById('pinBendahara').value = '';
        renderKas();
        alert('Tersimpan!');
    });
}

const btnReset = document.getElementById('btnResetKas');
if (btnReset) {
    btnReset.addEventListener('click', function() {
        if (prompt('Masukkan PIN Bendahara untuk reset:') !== PIN_BENDAHARA) return alert('PIN salah!');
        dataKas = [];
        renderKas();
    });
}

renderKas();
