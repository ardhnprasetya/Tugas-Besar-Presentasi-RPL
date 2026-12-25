// Admin pages: Dashboard, Jenis Sampah, Nasabah, Penjualan, Laporan

const AdminPages = (() => {
  function todayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function openModal({ title, bodyHtml, confirmText = 'Simpan', onConfirm }) {
    const backdrop = document.createElement('div');
    backdrop.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.5);display:flex;align-items:center;justify-content:center;padding:16px;z-index:9999;';
    backdrop.innerHTML = `
      <div class="card" style="width:100%;max-width:520px;margin:0;max-height:90vh;overflow:auto;background:#fff;box-shadow:0 20px 50px rgba(0,0,0,0.2);">
        <div class="card-header">
          <h3 style="margin:0;">${Utils.esc(title)}</h3>
          <button type="button" class="btn btn-secondary btn-sm" data-close>&times;</button>
        </div>
        <div class="card-body">
          <div id="am-error" class="alert alert-error hidden"></div>
          ${bodyHtml}
          <div class="form-actions" style="justify-content:flex-end;margin-top:18px;">
            <button type="button" class="btn btn-secondary" data-close>Batal</button>
            <button type="button" class="btn btn-primary" id="am-confirm">${Utils.esc(confirmText)}</button>
          </div>
        </div>
      </div>`;

    const errBox = backdrop.querySelector('#am-error');
    const btnConfirm = backdrop.querySelector('#am-confirm');

    function onEsc(e) { if (e.key === 'Escape') close(); }
    function close() { document.removeEventListener('keydown', onEsc); backdrop.remove(); }

    backdrop.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', close));
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
    document.addEventListener('keydown', onEsc);
    document.body.appendChild(backdrop);

    btnConfirm.addEventListener('click', async () => {
      errBox.classList.add('hidden');
      errBox.textContent = '';
      btnConfirm.disabled = true;
      try {
        const keepOpen = await onConfirm(backdrop, errBox);
        if (keepOpen !== false) close();
      } catch (err) {
        errBox.textContent = err.message || 'Terjadi kesalahan.';
        errBox.classList.remove('hidden');
      } finally {
        btnConfirm.disabled = false;
      }
    });
  }

  async function renderDashboard(container) {
    container.innerHTML = `<div class="empty-state"><p>Memuat dashboard admin...</p></div>`;
    try {
      const d = (await API.get('/api/dashboard')).data;
      container.innerHTML = `
        <div class="stats-grid">
          <div class="stat-card">
            <span class="stat-label">Total Nasabah</span>
            <span class="stat-value">${Utils.esc(d.totalNasabah || 0)}</span>
            <span class="stat-sub">Total saldo: ${Utils.formatRupiah(d.totalSaldoNasabah || 0)}</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">Total Stok Sampah</span>
            <span class="stat-value">${Utils.formatKg(d.totalStokGram || 0, 2)}</span>
            <span class="stat-sub">${Utils.esc(d.totalJenisSampah || 0)} jenis sampah</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">Setoran Bulan Ini</span>
            <span class="stat-value">${Utils.formatRupiah(d.setoranBulanIniNilai || 0)}</span>
            <span class="stat-sub">${Utils.esc(d.setoranBulanIniCount || 0)} kali &middot; ${Utils.formatKg(d.setoranBulanIniGram || 0, 2)}</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">Penjualan Bulan Ini</span>
            <span class="stat-value">${Utils.formatRupiah(d.penjualanBulanIniNilai || 0)}</span>
            <span class="stat-sub">${Utils.formatKg(d.penjualanBulanIniGram || 0, 2)} terjual</span>
          </div>
        </div>

        <div class="card">
          <div class="card-header" style="flex-wrap:wrap;gap:10px;">
            <h3>Approval &amp; Aksi Cepat</h3>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-primary btn-sm" data-goto="pengajuan-setoran">Pengajuan Jual (${Utils.esc(d.pengajuanMenungguCount || 0)})</button>
              <button type="button" class="btn btn-secondary btn-sm" data-goto="proses-penarikan">Penarikan (${Utils.esc(d.penarikanMenungguCount || 0)})</button>
              <button type="button" class="btn btn-secondary btn-sm" data-goto="penjualan">Penjualan</button>
              <button type="button" class="btn btn-secondary btn-sm" data-goto="laporan">Laporan</button>
            </div>
          </div>
        </div>

        <div class="card-grid-2">
          <div class="card">
            <div class="card-header">
              <h3>Stok Sampah Saat Ini</h3>
              <button type="button" class="btn btn-secondary btn-sm" data-goto="jenis-sampah">Kelola Jenis</button>
            </div>
            ${!d.stokList || d.stokList.length === 0
              ? Utils.emptyState('Belum ada jenis sampah')
              : `<div class="table-wrap"><table>
                  <thead><tr><th>Jenis Sampah</th><th class="num">Harga/kg</th><th class="num">Stok</th></tr></thead>
                  <tbody>${d.stokList.map(j => `<tr>
                    <td><strong>${Utils.esc(j.namaJenis)}</strong></td>
                    <td class="num">${Utils.formatRupiah(j.hargaPerKg)}</td>
                    <td class="num"><strong>${Utils.formatKg(j.stokGram, 2)}</strong></td>
                  </tr>`).join('')}</tbody>
                </table></div>`}
          </div>

          <div class="card">
            <div class="card-header">
              <h3>Setoran Terbaru</h3>
              <button type="button" class="btn btn-secondary btn-sm" data-goto="riwayat-setoran">Lihat Semua</button>
            </div>
            ${!d.recentSetoran || d.recentSetoran.length === 0
              ? Utils.emptyState('Belum ada setoran')
              : `<div class="table-wrap"><table>
                  <thead><tr><th>Tanggal</th><th>Nasabah</th><th>Jenis</th><th class="num">Nilai</th></tr></thead>
                  <tbody>${d.recentSetoran.map(s => `<tr>
                    <td>${Utils.esc(Utils.formatTanggal(s.tanggal))}</td>
                    <td>${Utils.esc(s.namaNasabah)}</td>
                    <td>${Utils.esc(s.namaJenis)}</td>
                    <td class="num"><strong>${Utils.formatRupiah(s.nilaiSetoran)}</strong></td>
                  </tr>`).join('')}</tbody>
                </table></div>`}
          </div>
        </div>`;

      container.querySelectorAll('[data-goto]').forEach(btn => {
        btn.addEventListener('click', () => App.navigate(btn.getAttribute('data-goto')));
      });
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${Utils.esc(err.message)}</div>`;
    }
  }

  async function renderJenisSampah(container) {
    const state = { q: '', page: 1, limit: 10 };
    container.innerHTML = `
      <div class="card">
        <div class="card-header" style="flex-wrap:wrap;gap:10px;">
          <h3>Kelola Jenis &amp; Harga Sampah</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <form id="js-search-form" style="display:flex;gap:8px;">
              <input type="text" id="js-search" placeholder="Cari jenis / kategori..." style="max-width:200px;">
              <button type="submit" class="btn btn-secondary btn-sm">Cari</button>
            </form>
            <button type="button" class="btn btn-primary btn-sm" id="js-add-btn">+ Tambah Jenis</button>
          </div>
        </div>
        <div id="js-table-area"></div>
        <div id="js-pagination"></div>
      </div>`;

    function openFormModal(existing = null) {
      openModal({
        title: existing ? `Edit Jenis Sampah` : 'Tambah Jenis Sampah',
        confirmText: existing ? 'Simpan Perubahan' : 'Tambahkan',
        bodyHtml: `
          <div class="form-group">
            <label for="am-nama">Nama Jenis Sampah <span class="required">*</span></label>
            <input type="text" id="am-nama" value="${Utils.esc(existing?.namaJenis || '')}" placeholder="Contoh: Botol PET Bening">
          </div>
          <div class="form-group">
            <label for="am-kategori">Kategori</label>
            <input type="text" id="am-kategori" list="am-kat-list" value="${Utils.esc(existing?.kategori || 'Plastik')}">
            <datalist id="am-kat-list">
              <option value="Plastik"></option><option value="Kertas"></option>
              <option value="Logam"></option><option value="Kaca"></option>
              <option value="Organik"></option><option value="Lainnya"></option>
            </datalist>
          </div>
          <div class="form-group">
            <label for="am-harga">Harga Beli per kg (Rp) <span class="required">*</span></label>
            <input type="number" id="am-harga" min="1" step="1" value="${existing ? Utils.esc(existing.hargaPerKg) : ''}" placeholder="Contoh: 3500">
          </div>`,
        onConfirm: async (el, errBox) => {
          const namaJenis = el.querySelector('#am-nama').value.trim();
          const kategori = el.querySelector('#am-kategori').value.trim() || 'Lainnya';
          const hargaPerKg = Math.round(Number(el.querySelector('#am-harga').value) || 0);
          if (!namaJenis || hargaPerKg <= 0) {
            errBox.textContent = 'Nama jenis wajib diisi dan harga harus lebih dari Rp 0.';
            errBox.classList.remove('hidden');
            return false;
          }
          const res = existing
            ? await API.put(`/api/jenis-sampah/${existing.idJenis}`, { namaJenis, kategori, hargaPerKg })
            : await API.post('/api/jenis-sampah', { namaJenis, kategori, hargaPerKg });
          Utils.toast(res.message || 'Tersimpan.', 'success');
          load();
        }
      });
    }

    async function load() {
      const area = container.querySelector('#js-table-area');
      const pgArea = container.querySelector('#js-pagination');
      area.innerHTML = `<div class="empty-state"><p>Memuat data...</p></div>`;
      try {
        const res = await API.get(`/api/jenis-sampah?q=${encodeURIComponent(state.q)}&page=${state.page}&limit=${state.limit}`);
        const { items, total, page, limit, totalPages } = res.data;
        if (!items || items.length === 0) {
          area.innerHTML = Utils.emptyState('Belum ada jenis sampah');
          pgArea.innerHTML = '';
          return;
        }
        area.innerHTML = `<div class="table-wrap"><table>
          <thead><tr><th>ID</th><th>Jenis Sampah</th><th>Kategori</th><th class="num">Harga/kg</th><th class="num">Stok</th><th>Aksi</th></tr></thead>
          <tbody>${items.map(j => `<tr>
            <td>#${Utils.esc(j.idJenis)}</td>
            <td><strong>${Utils.esc(j.namaJenis)}</strong></td>
            <td><span class="badge badge-green">${Utils.esc(j.kategori || 'Lainnya')}</span></td>
            <td class="num"><strong>${Utils.formatRupiah(j.hargaPerKg)}</strong></td>
            <td class="num">${Utils.formatKg(j.stokGram, 2)}</td>
            <td style="white-space:nowrap;">
              <button type="button" class="btn btn-secondary btn-sm" data-edit="${j.idJenis}">Edit</button>
              <button type="button" class="btn btn-outline-danger btn-sm" data-del="${j.idJenis}">Hapus</button>
            </td>
          </tr>`).join('')}</tbody>
        </table></div>`;
        pgArea.innerHTML = '';
        const pg = Utils.renderPagination({ total, page, limit, totalPages }, (p) => { state.page = p; load(); });
        if (pg) pgArea.appendChild(pg);

        area.querySelectorAll('[data-edit]').forEach(btn => {
          btn.addEventListener('click', () => {
            const item = items.find(x => String(x.idJenis) === btn.getAttribute('data-edit'));
            if (item) openFormModal(item);
          });
        });
        area.querySelectorAll('[data-del]').forEach(btn => {
          btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-del');
            const ok = await Utils.confirmModal({
              title: 'Hapus Jenis Sampah',
              message: `Hapus jenis sampah <strong>#${Utils.esc(id)}</strong>?`,
              confirmText: 'Ya, Hapus',
              danger: true
            });
            if (!ok) return;
            try {
              const r = await API.del(`/api/jenis-sampah/${id}`);
              Utils.toast(r.message || 'Terhapus.', 'success');
              load();
            } catch (err) {
              Utils.toast(err.message, 'error', 5000);
            }
          });
        });
      } catch (err) {
        area.innerHTML = `<div class="card-body"><div class="alert alert-error">${Utils.esc(err.message)}</div></div>`;
      }
    }

    container.querySelector('#js-add-btn').addEventListener('click', () => openFormModal());
    container.querySelector('#js-search-form').addEventListener('submit', (e) => {
      e.preventDefault();
      state.q = container.querySelector('#js-search').value.trim();
      state.page = 1;
      load();
    });

    await load();
  }

  async function renderNasabah(container) {
    const state = { q: '', page: 1, limit: 10 };
    container.innerHTML = `
      <div class="card">
        <div class="card-header" style="flex-wrap:wrap;gap:10px;">
          <h3>Kelola Data Nasabah</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <form id="nsb-search-form" style="display:flex;gap:8px;">
              <input type="text" id="nsb-search" placeholder="Cari nama / rek / username..." style="max-width:210px;">
              <button type="submit" class="btn btn-secondary btn-sm">Cari</button>
            </form>
            <button type="button" class="btn btn-primary btn-sm" id="nsb-add-btn">+ Tambah Nasabah</button>
          </div>
        </div>
        <div id="nsb-table-area"></div>
        <div id="nsb-pagination"></div>
      </div>`;

    function openFormModal(existing = null) {
      openModal({
        title: existing ? `Edit Nasabah (${existing.noRekening})` : 'Tambah Nasabah Baru',
        confirmText: existing ? 'Simpan Perubahan' : 'Daftarkan',
        bodyHtml: `
          <div class="form-group">
            <label for="am-n-nama">Nama Lengkap <span class="required">*</span></label>
            <input type="text" id="am-n-nama" value="${Utils.esc(existing?.nama || '')}">
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label for="am-n-telp">No. Telepon</label>
              <input type="text" id="am-n-telp" value="${Utils.esc(existing?.noTelepon || '')}">
            </div>
            <div class="form-group">
              <label for="am-n-user">Username Login <span class="required">*</span></label>
              <input type="text" id="am-n-user" value="${Utils.esc(existing?.username || '')}" placeholder="Min. 3 karakter">
            </div>
          </div>
          <div class="form-group">
            <label for="am-n-alamat">Alamat</label>
            <input type="text" id="am-n-alamat" value="${Utils.esc(existing?.alamat || '')}">
          </div>
          <div class="form-group">
            <label for="am-n-pass">Password ${existing ? '<span class="field-hint">(opsional, ubah di Firebase Console)</span>' : '<span class="required">*</span>'}</label>
            <input type="password" id="am-n-pass" placeholder="${existing ? 'Kosongkan jika tidak diubah' : 'Minimal 6 karakter'}">
          </div>`,
        onConfirm: async (el, errBox) => {
          const nama = el.querySelector('#am-n-nama').value.trim();
          const noTelepon = el.querySelector('#am-n-telp').value.trim();
          const username = el.querySelector('#am-n-user').value.trim();
          const alamat = el.querySelector('#am-n-alamat').value.trim();
          const password = el.querySelector('#am-n-pass').value;
          if (!nama || username.length < 3 || (!existing && password.length < 6)) {
            errBox.textContent = existing
              ? 'Nama wajib diisi dan username minimal 3 karakter.'
              : 'Nama wajib diisi, username min. 3 karakter, dan password min. 6 karakter.';
            errBox.classList.remove('hidden');
            return false;
          }
          const res = existing
            ? await API.put(`/api/nasabah/${encodeURIComponent(existing.noRekening)}`, { nama, noTelepon, alamat, username, password })
            : await API.post('/api/nasabah', { nama, noTelepon, alamat, username, password });
          Utils.toast(res.message || 'Tersimpan.', 'success');
          load();
        }
      });
    }

    async function load() {
      const area = container.querySelector('#nsb-table-area');
      const pgArea = container.querySelector('#nsb-pagination');
      area.innerHTML = `<div class="empty-state"><p>Memuat data nasabah...</p></div>`;
      try {
        const res = await API.get(`/api/nasabah?q=${encodeURIComponent(state.q)}&page=${state.page}&limit=${state.limit}`);
        const { items, total, page, limit, totalPages } = res.data;
        if (!items || items.length === 0) {
          area.innerHTML = Utils.emptyState('Belum ada data nasabah');
          pgArea.innerHTML = '';
          return;
        }
        area.innerHTML = `<div class="table-wrap"><table>
          <thead><tr><th>No. Rek</th><th>Nama</th><th>Username</th><th>Telepon</th><th class="num">Saldo</th><th>Aksi</th></tr></thead>
          <tbody>${items.map(n => `<tr>
            <td><strong>${Utils.esc(n.noRekening)}</strong></td>
            <td>${Utils.esc(n.nama)}<br><small style="color:var(--text-muted)">${Utils.esc(n.alamat || '-')}</small></td>
            <td>${Utils.esc(n.username)}</td>
            <td>${Utils.esc(n.noTelepon || '-')}</td>
            <td class="num"><strong>${Utils.formatRupiah(n.saldo)}</strong></td>
            <td style="white-space:nowrap;">
              <button type="button" class="btn btn-secondary btn-sm" data-edit="${Utils.esc(n.noRekening)}">Edit</button>
              <button type="button" class="btn btn-outline-danger btn-sm" data-del="${Utils.esc(n.noRekening)}">Hapus</button>
            </td>
          </tr>`).join('')}</tbody>
        </table></div>`;
        pgArea.innerHTML = '';
        const pg = Utils.renderPagination({ total, page, limit, totalPages }, (p) => { state.page = p; load(); });
        if (pg) pgArea.appendChild(pg);

        area.querySelectorAll('[data-edit]').forEach(btn => {
          btn.addEventListener('click', () => {
            const item = items.find(x => x.noRekening === btn.getAttribute('data-edit'));
            if (item) openFormModal(item);
          });
        });
        area.querySelectorAll('[data-del]').forEach(btn => {
          btn.addEventListener('click', async () => {
            const rek = btn.getAttribute('data-del');
            const ok = await Utils.confirmModal({
              title: 'Hapus Nasabah',
              message: `Hapus data nasabah <strong>${Utils.esc(rek)}</strong>?`,
              confirmText: 'Ya, Hapus',
              danger: true
            });
            if (!ok) return;
            try {
              const r = await API.del(`/api/nasabah/${encodeURIComponent(rek)}`);
              Utils.toast(r.message || 'Terhapus.', 'success');
              load();
            } catch (err) {
              Utils.toast(err.message, 'error', 5000);
            }
          });
        });
      } catch (err) {
        area.innerHTML = `<div class="card-body"><div class="alert alert-error">${Utils.esc(err.message)}</div></div>`;
      }
    }

    container.querySelector('#nsb-add-btn').addEventListener('click', () => openFormModal());
    container.querySelector('#nsb-search-form').addEventListener('submit', (e) => {
      e.preventDefault();
      state.q = container.querySelector('#nsb-search').value.trim();
      state.page = 1;
      load();
    });

    await load();
  }

  async function renderPenjualan(container) {
    let jenisList = [];
    const state = { q: '', page: 1, limit: 10 };

    container.innerHTML = `
      <div class="card">
        <div class="card-header"><h3>Catat Penjualan ke Pengepul</h3></div>
        <div class="card-body">
          <div id="pj-alert" class="alert alert-error hidden"></div>
          <div id="pj-success" class="alert alert-success hidden"></div>
          <form id="pj-form" novalidate>
            <div class="form-grid">
              <div class="form-group">
                <label for="pj-jenis">Jenis Sampah <span class="required">*</span></label>
                <select id="pj-jenis" required><option value="">Memuat stok...</option></select>
                <span class="field-hint" id="pj-stok-hint"></span>
                <span class="field-error" id="err-pj-jenis"></span>
              </div>
              <div class="form-group">
                <label for="pj-berat">Berat Dijual (kg) <span class="required">*</span></label>
                <input type="number" id="pj-berat" min="0.001" step="0.001" placeholder="Contoh: 10">
                <span class="field-error" id="err-pj-berat"></span>
              </div>
              <div class="form-group">
                <label for="pj-pengepul">Nama Pengepul <span class="required">*</span></label>
                <input type="text" id="pj-pengepul" placeholder="Contoh: CV Daur Jaya">
                <span class="field-error" id="err-pj-pengepul"></span>
              </div>
              <div class="form-group">
                <label for="pj-harga">Harga Jual / kg (Rp) <span class="required">*</span></label>
                <input type="number" id="pj-harga" min="1" step="1" placeholder="Contoh: 4500">
                <span class="field-error" id="err-pj-harga"></span>
              </div>
            </div>
            <div class="calc-preview">
              <span>Total Pendapatan Penjualan</span>
              <span class="calc-total" id="pj-total">Rp 0</span>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary btn-lg" id="pj-submit-btn">Simpan Penjualan</button>
              <button type="reset" class="btn btn-secondary">Reset</button>
            </div>
          </form>
        </div>
      </div>

      <div class="card">
        <div class="card-header" style="flex-wrap:wrap;gap:10px;">
          <h3>Riwayat Penjualan ke Pengepul</h3>
          <form id="pj-search-form" style="display:flex;gap:8px;">
            <input type="text" id="pj-search" placeholder="Cari pengepul / jenis..." style="max-width:200px;">
            <button type="submit" class="btn btn-secondary btn-sm">Cari</button>
          </form>
        </div>
        <div id="pj-table-area"></div>
        <div id="pj-pagination"></div>
      </div>`;

    const selJenis = container.querySelector('#pj-jenis');
    const stokHint = container.querySelector('#pj-stok-hint');
    const inpBerat = container.querySelector('#pj-berat');
    const inpHarga = container.querySelector('#pj-harga');
    const inpPengepul = container.querySelector('#pj-pengepul');
    const outTotal = container.querySelector('#pj-total');
    const form = container.querySelector('#pj-form');
    const alertBox = container.querySelector('#pj-alert');
    const successBox = container.querySelector('#pj-success');

    function updatePreview() {
      const j = jenisList.find(x => x.idJenis === Number(selJenis.value));
      stokHint.textContent = j ? `Stok tersedia: ${Utils.formatKg(j.stokGram, 3)}` : '';
      outTotal.textContent = Utils.formatRupiah(Utils.calcNilai(Utils.kgInputToGram(inpBerat.value), Number(inpHarga.value) || 0));
    }

    async function loadJenis() {
      jenisList = (await API.get('/api/jenis-sampah?all=1')).data.items || [];
      selJenis.innerHTML = `<option value="">-- Pilih Jenis Sampah --</option>` +
        jenisList.map(j => `<option value="${j.idJenis}">${Utils.esc(j.namaJenis)} (Stok: ${Utils.formatKg(j.stokGram, 2)})</option>`).join('');
      updatePreview();
    }

    async function loadTable() {
      const area = container.querySelector('#pj-table-area');
      const pgArea = container.querySelector('#pj-pagination');
      area.innerHTML = `<div class="empty-state"><p>Memuat riwayat penjualan...</p></div>`;
      try {
        const res = await API.get(`/api/penjualan?q=${encodeURIComponent(state.q)}&page=${state.page}&limit=${state.limit}`);
        const { items, total, page, limit, totalPages } = res.data;
        if (!items || items.length === 0) {
          area.innerHTML = Utils.emptyState('Belum ada transaksi penjualan');
          pgArea.innerHTML = '';
          return;
        }
        area.innerHTML = `<div class="table-wrap"><table>
          <thead><tr><th>ID</th><th>Tanggal</th><th>Pengepul</th><th>Jenis</th><th class="num">Berat</th><th class="num">Harga/kg</th><th class="num">Total</th></tr></thead>
          <tbody>${items.map(p => `<tr>
            <td>#${Utils.esc(p.idPenjualan)}</td>
            <td>${Utils.esc(Utils.formatTanggal(p.tanggal))}</td>
            <td><strong>${Utils.esc(p.namaPengepul)}</strong></td>
            <td>${Utils.esc(p.namaJenis)}</td>
            <td class="num">${Utils.formatKg(p.beratGram, 3)}</td>
            <td class="num">${Utils.formatRupiah(p.hargaJual)}</td>
            <td class="num"><strong>${Utils.formatRupiah(p.totalHarga)}</strong></td>
          </tr>`).join('')}</tbody>
        </table></div>`;
        pgArea.innerHTML = '';
        const pg = Utils.renderPagination({ total, page, limit, totalPages }, (pNum) => { state.page = pNum; loadTable(); });
        if (pg) pgArea.appendChild(pg);
      } catch (err) {
        area.innerHTML = `<div class="card-body"><div class="alert alert-error">${Utils.esc(err.message)}</div></div>`;
      }
    }

    selJenis.addEventListener('change', updatePreview);
    inpBerat.addEventListener('input', updatePreview);
    inpHarga.addEventListener('input', updatePreview);
    form.addEventListener('reset', () => { Utils.clearFormErrors(form); alertBox.classList.add('hidden'); setTimeout(updatePreview, 0); });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      Utils.clearFormErrors(form);
      alertBox.classList.add('hidden');
      successBox.classList.add('hidden');

      const idJenis = Number(selJenis.value);
      const beratGram = Utils.kgInputToGram(inpBerat.value);
      const namaPengepul = inpPengepul.value.trim();
      const hargaJual = Math.round(Number(inpHarga.value) || 0);
      const j = jenisList.find(x => x.idJenis === idJenis);

      let valid = true;
      if (!idJenis) { Utils.setFieldError('pj-jenis', 'Pilih jenis sampah.'); valid = false; }
      if (beratGram <= 0) { Utils.setFieldError('pj-berat', 'Berat harus lebih dari 0 kg.'); valid = false; }
      else if (j && beratGram > Number(j.stokGram)) { Utils.setFieldError('pj-berat', `Melebihi stok (${Utils.formatKg(j.stokGram, 3)}).`); valid = false; }
      if (!namaPengepul) { Utils.setFieldError('pj-pengepul', 'Nama pengepul wajib diisi.'); valid = false; }
      if (hargaJual <= 0) { Utils.setFieldError('pj-harga', 'Harga jual harus lebih dari 0.'); valid = false; }
      if (!valid) return;

      const btn = container.querySelector('#pj-submit-btn');
      btn.disabled = true;
      try {
        const res = await API.post('/api/penjualan', { idJenis, beratGram, namaPengepul, hargaJual });
        Utils.toast(res.message || 'Penjualan tersimpan.', 'success');
        successBox.textContent = `Penjualan #${res.data.idPenjualan} berhasil disimpan (${Utils.formatRupiah(res.data.totalHarga)}). Stok berkurang otomatis.`;
        successBox.classList.remove('hidden');
        form.reset();
        await Promise.all([loadJenis(), loadTable()]);
      } catch (err) {
        alertBox.textContent = err.message;
        alertBox.classList.remove('hidden');
      } finally {
        btn.disabled = false;
      }
    });

    container.querySelector('#pj-search-form').addEventListener('submit', (e) => {
      e.preventDefault();
      state.q = container.querySelector('#pj-search').value.trim();
      state.page = 1;
      loadTable();
    });

    await Promise.all([loadJenis(), loadTable()]);
  }

  async function renderLaporan(container) {
    const today = todayISO();
    const firstDay = `${today.slice(0, 7)}-01`;

    container.innerHTML = `
      <div class="card">
        <div class="card-header" style="flex-wrap:wrap;gap:10px;">
          <h3>Laporan Operasional Bank Sampah</h3>
          <form id="lp-filter-form" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <input type="date" id="lp-from" value="${firstDay}">
            <span>s/d</span>
            <input type="date" id="lp-to" value="${today}">
            <button type="submit" class="btn btn-primary btn-sm">Tampilkan</button>
            <button type="button" class="btn btn-secondary btn-sm" id="lp-print-btn">Cetak</button>
          </form>
        </div>
        <div class="card-body" id="lp-area"></div>
      </div>`;

    async function load() {
      const area = container.querySelector('#lp-area');
      const from = container.querySelector('#lp-from').value || firstDay;
      const to = container.querySelector('#lp-to').value || today;
      area.innerHTML = `<div class="empty-state"><p>Menyusun laporan...</p></div>`;
      try {
        const r = (await API.get(`/api/laporan?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)).data;
        area.innerHTML = `
          <div class="stats-grid" style="margin-bottom:20px;">
            <div class="stat-card">
              <span class="stat-label">Total Setoran Masuk</span>
              <span class="stat-value">${Utils.formatRupiah(r.setoran.totalNilai)}</span>
              <span class="stat-sub">${r.setoran.jumlahTransaksi} transaksi &middot; ${Utils.formatKg(r.setoran.totalBeratGram, 2)}</span>
            </div>
            <div class="stat-card">
              <span class="stat-label">Total Penjualan Pengepul</span>
              <span class="stat-value">${Utils.formatRupiah(r.penjualan.totalNilai)}</span>
              <span class="stat-sub">${r.penjualan.jumlahTransaksi} transaksi &middot; ${Utils.formatKg(r.penjualan.totalBeratGram, 2)}</span>
            </div>
            <div class="stat-card">
              <span class="stat-label">Pengajuan Jual Nasabah</span>
              <span class="stat-value">${r.pengajuanSetoran.disetujui.jumlah} disetujui</span>
              <span class="stat-sub">Menunggu: ${r.pengajuanSetoran.menunggu.jumlah} &middot; Ditolak: ${r.pengajuanSetoran.ditolak.jumlah}</span>
            </div>
            <div class="stat-card">
              <span class="stat-label">Penarikan Saldo</span>
              <span class="stat-value">${Utils.formatRupiah(r.penarikan.disetujui.total)}</span>
              <span class="stat-sub">Disetujui: ${r.penarikan.disetujui.jumlah} &middot; Menunggu: ${r.penarikan.menunggu.jumlah}</span>
            </div>
          </div>

          <div class="card-grid-2">
            <div>
              <h4>Rekap Setoran per Jenis</h4>
              ${r.setoran.perJenis.length === 0 ? Utils.emptyState('Tidak ada setoran pada periode ini') : `<div class="table-wrap"><table>
                <thead><tr><th>Jenis</th><th class="num">Jml</th><th class="num">Berat</th><th class="num">Total Nilai</th></tr></thead>
                <tbody>${r.setoran.perJenis.map(x => `<tr>
                  <td>${Utils.esc(x.namaJenis)}</td>
                  <td class="num">${x.jumlahTransaksi}</td>
                  <td class="num">${Utils.formatKg(x.totalBeratGram, 2)}</td>
                  <td class="num"><strong>${Utils.formatRupiah(x.totalNilai)}</strong></td>
                </tr>`).join('')}</tbody>
              </table></div>`}
            </div>
            <div>
              <h4>Rekap Penjualan per Jenis</h4>
              ${r.penjualan.perJenis.length === 0 ? Utils.emptyState('Tidak ada penjualan pada periode ini') : `<div class="table-wrap"><table>
                <thead><tr><th>Jenis</th><th class="num">Jml</th><th class="num">Berat</th><th class="num">Total Nilai</th></tr></thead>
                <tbody>${r.penjualan.perJenis.map(x => `<tr>
                  <td>${Utils.esc(x.namaJenis)}</td>
                  <td class="num">${x.jumlahTransaksi}</td>
                  <td class="num">${Utils.formatKg(x.totalBeratGram, 2)}</td>
                  <td class="num"><strong>${Utils.formatRupiah(x.totalNilai)}</strong></td>
                </tr>`).join('')}</tbody>
              </table></div>`}
            </div>
          </div>`;
      } catch (err) {
        area.innerHTML = `<div class="alert alert-error">${Utils.esc(err.message)}</div>`;
      }
    }

    container.querySelector('#lp-filter-form').addEventListener('submit', (e) => { e.preventDefault(); load(); });
    container.querySelector('#lp-print-btn').addEventListener('click', () => window.print());
    await load();
  }

  return { renderDashboard, renderJenisSampah, renderNasabah, renderPenjualan, renderLaporan };
})();
