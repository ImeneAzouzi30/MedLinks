const state = {
  apiBase: '',
  workspace: 'PATIENT', // 'PATIENT' | 'PHARMACIST'
  patientFilter: '',
  patientPage: 0,
  patientSearch: '',
  pharmaTab: 'pending', // 'pending' | 'all'
  pharmaFilter: '',
  pharmaPage: 0,
  activeBlobUrl: null
};

document.addEventListener('DOMContentLoaded', () => {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('issueDateInput').value = today;
  document.getElementById('issueDateInput').max = today;
  document.getElementById('editIssueDateInput').max = today;

  addMedicineRow('createItemsContainer', { medicineId: 101, prescribedQuantity: 2, durationInDays: 7 });

  const fileInput = document.getElementById('fileInput');
  fileInput.addEventListener('change', () => {
    const file = fileInput.files[0];
    document.getElementById('fileLabelText').textContent = file
      ? `Fichier sélectionné : ${file.name} (${(file.size / 1024).toFixed(1)} Ko)`
      : 'Cliquez pour choisir un fichier ou déposez-le ici';
  });

  document.getElementById('patientUserIdInput').addEventListener('change', () => {
    state.patientPage = 0;
    loadPatientPrescriptions();
  });

  checkHealth();
  loadPatientPrescriptions();
});

function apiUrl(path) {
  return `${state.apiBase}${path}`;
}

function getHeaders(extra = {}) {
  const userId = state.workspace === 'PHARMACIST'
    ? document.getElementById('pharmaUserIdInput').value || '2'
    : document.getElementById('patientUserIdInput').value || '1';
  return {
    'X-User-Id': userId,
    'X-User-Role': state.workspace,
    ...extra
  };
}

function changeApiBase(val) {
  state.apiBase = val;
  checkHealth();
  if (state.workspace === 'PATIENT') {
    loadPatientPrescriptions();
  } else {
    loadPharmaPrescriptions();
  }
}

async function checkHealth() {
  const badge = document.getElementById('healthBadge');
  try {
    const res = await fetch(apiUrl('/actuator/health'));
    const data = await res.json();
    if (res.ok && data.status === 'UP') {
      badge.textContent = 'Service UP';
      badge.classList.remove('down');
    } else {
      badge.textContent = 'Service DOWN';
      badge.classList.add('down');
    }
  } catch {
    badge.textContent = 'Hors ligne';
    badge.classList.add('down');
  }
}

function switchWorkspace(role) {
  state.workspace = role;
  const patientShell = document.getElementById('patient-shell');
  const pharmaShell = document.getElementById('pharmacist-shell');

  if (role === 'PHARMACIST') {
    patientShell.classList.add('hidden');
    pharmaShell.classList.remove('hidden');
    loadPharmaPrescriptions();
  } else {
    pharmaShell.classList.add('hidden');
    patientShell.classList.remove('hidden');
    loadPatientPrescriptions();
  }
}

function switchPatientTab(sectionId) {
  document.querySelectorAll('.nav-link[data-patient-tab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.patientTab === sectionId);
  });
  document.getElementById(sectionId).scrollIntoView({ behavior: 'smooth' });
}

function switchView(sectionId) {
  switchWorkspace('PATIENT');
  switchPatientTab(sectionId);
}

function addMedicineRow(containerId, values = { medicineId: '', prescribedQuantity: 1, durationInDays: 7 }) {
  const container = document.getElementById(containerId);
  const row = document.createElement('div');
  row.className = 'item-row';
  row.innerHTML = `
    <div>
      <small>ID Médicament</small>
      <input type="number" min="1" class="med-id" placeholder="101" value="${values.medicineId}" required />
    </div>
    <div>
      <small>Quantité</small>
      <input type="number" min="1" class="med-qty" value="${values.prescribedQuantity}" required />
    </div>
    <div>
      <small>Durée (jours)</small>
      <input type="number" min="1" class="med-days" value="${values.durationInDays}" required />
    </div>
    <button type="button" class="btn btn-danger-outline btn-xs" onclick="removeMedicineRow(this, '${containerId}')">✕</button>
  `;
  container.appendChild(row);
}

function removeMedicineRow(btn, containerId) {
  const container = document.getElementById(containerId);
  if (container.children.length <= 1) {
    showToast('Au moins une ligne de médicament est requise');
    return;
  }
  btn.closest('.item-row').remove();
}

function collectItems(containerId) {
  const rows = document.querySelectorAll(`#${containerId} .item-row`);
  return Array.from(rows).map(row => ({
    medicineId: Number(row.querySelector('.med-id').value),
    prescribedQuantity: Number(row.querySelector('.med-qty').value),
    durationInDays: Number(row.querySelector('.med-days').value)
  }));
}

async function parseErrorMessage(res) {
  try {
    const err = await res.json();
    return `${err.status || res.status} — ${err.message || err.error || 'Erreur serveur'}`;
  } catch {
    return `Erreur HTTP ${res.status}`;
  }
}

function showAlert(id, msg) {
  const el = document.getElementById(id);
  if (!msg) {
    el.classList.add('hidden');
    el.textContent = '';
  } else {
    el.textContent = msg;
    el.classList.remove('hidden');
  }
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.remove('hidden');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.add('hidden'), 3500);
}

function statusLabel(status) {
  if (status === 'VALIDATED') return 'Validée';
  if (status === 'REJECTED') return 'Refusée';
  return 'En attente';
}

/* ==================== CREATE ==================== */
async function handleCreateSubmit(event) {
  event.preventDefault();
  showAlert('createAlert', null);

  const file = document.getElementById('fileInput').files[0];
  if (!file) {
    showAlert('createAlert', 'Veuillez sélectionner un fichier PDF, JPEG ou PNG.');
    return;
  }

  const payload = {
    doctorName: document.getElementById('doctorNameInput').value.trim(),
    issueDate: document.getElementById('issueDateInput').value,
    items: collectItems('createItemsContainer')
  };

  const formData = new FormData();
  formData.append('file', file);
  formData.append('data', new Blob([JSON.stringify(payload)], { type: 'application/json' }));

  const btn = document.getElementById('createSubmitBtn');
  btn.disabled = true;
  btn.textContent = 'Envoi en cours…';

  try {
    const res = await fetch(apiUrl('/api/prescriptions'), {
      method: 'POST',
      headers: getHeaders(),
      body: formData
    });

    if (!res.ok) {
      showAlert('createAlert', await parseErrorMessage(res));
      return;
    }

    const created = await res.json();
    showToast(`Ordonnance ${created.id} créée !`);
    document.getElementById('createForm').reset();
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('issueDateInput').value = today;
    document.getElementById('fileLabelText').textContent = 'Cliquez pour choisir un fichier ou déposez-le ici';
    document.getElementById('createItemsContainer').innerHTML = '';
    addMedicineRow('createItemsContainer', { medicineId: 101, prescribedQuantity: 2, durationInDays: 7 });

    state.patientPage = 0;
    loadPatientPrescriptions();
  } catch (err) {
    showAlert('createAlert', `Impossible de contacter le serveur : ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = "Envoyer l'ordonnance";
  }
}

/* ==================== PATIENT LIST ==================== */
function setPatientFilter(status) {
  state.patientFilter = status;
  state.patientPage = 0;
  document.querySelectorAll('#patientFilterPills .pill').forEach(p => {
    p.classList.toggle('active', p.dataset.status === status);
  });
  loadPatientPrescriptions();
}

function changePatientPage(delta) {
  state.patientPage = Math.max(0, state.patientPage + delta);
  loadPatientPrescriptions();
}

function handleSearchSubmit(event) {
  event.preventDefault();
  state.patientSearch = document.getElementById('globalSearchInput').value.trim().toLowerCase();
  switchPatientTab('patient-list');
  loadPatientPrescriptions();
}

async function loadPatientPrescriptions() {
  showAlert('patientListAlert', null);
  const container = document.getElementById('patientCardsContainer');
  container.innerHTML = '<p class="muted">Chargement des ordonnances…</p>';

  const params = new URLSearchParams({ page: state.patientPage, size: 6 });
  if (state.patientFilter) params.set('status', state.patientFilter);

  try {
    const res = await fetch(apiUrl(`/api/prescriptions?${params}`), { headers: getHeaders() });
    if (!res.ok) {
      showAlert('patientListAlert', await parseErrorMessage(res));
      container.innerHTML = '';
      return;
    }

    const pageData = await res.json();
    let items = pageData.content || [];
    if (state.patientSearch) {
      items = items.filter(p =>
        (p.doctorName || '').toLowerCase().includes(state.patientSearch) ||
        (p.id || '').toLowerCase().includes(state.patientSearch) ||
        (p.items || []).some(i => String(i.medicineId).includes(state.patientSearch))
      );
    }

    document.getElementById('patientPageInfo').textContent = `Page ${(pageData.number || 0) + 1} / ${Math.max(1, pageData.totalPages || 1)} (${pageData.totalElements || 0} ordonnances)`;
    document.getElementById('patientPrevBtn').disabled = pageData.first;
    document.getElementById('patientNextBtn').disabled = pageData.last;

    if (items.length === 0) {
      container.innerHTML = '<div class="card-panel"><p class="muted">Aucune ordonnance trouvée pour ce patient.</p></div>';
      return;
    }

    container.innerHTML = '';
    items.forEach(rx => {
      const card = document.createElement('article');
      card.className = 'rx-card';
      const isPending = rx.validationStatus === 'PENDING';
      const medsHtml = (rx.items || []).map(i => `<span class="med-chip">Médicament #${i.medicineId} · ${i.prescribedQuantity} boîte(s) · ${i.durationInDays}j</span>`).join('');

      card.innerHTML = `
        <div class="rx-card-top">
          <div>
            <h3>${escapeHtml(rx.doctorName)}</h3>
            <div class="rx-id">ID : ${escapeHtml(rx.id)}</div>
          </div>
          <span class="status-badge status-${rx.validationStatus}">${statusLabel(rx.validationStatus)}</span>
        </div>
        <div class="muted">Émise le <strong>${rx.issueDate}</strong> · Déposée le ${formatDateTime(rx.createdAt)}</div>
        <div class="rx-items-chips">${medsHtml}</div>
        ${rx.rejectionReason ? `<div class="rx-reject-box">Motif du refus : ${escapeHtml(rx.rejectionReason)}</div>` : ''}
        <div class="rx-actions">
          <button type="button" class="btn btn-outline btn-xs" onclick="openDetailModal('${rx.id}')">Voir fiche & document</button>
          ${isPending ? `<button type="button" class="btn btn-primary btn-xs" onclick="openEditModal('${rx.id}')">Modifier</button>` : ''}
          ${isPending ? `<button type="button" class="btn btn-link-danger" onclick="deletePrescription('${rx.id}')">Supprimer</button>` : ''}
        </div>
      `;
      container.appendChild(card);
    });
  } catch (err) {
    showAlert('patientListAlert', `Erreur réseau : ${err.message}`);
    container.innerHTML = '';
  }
}

/* ==================== EDIT & DELETE ==================== */
async function openEditModal(id) {
  showAlert('editAlert', null);
  try {
    const res = await fetch(apiUrl(`/api/prescriptions/${id}`), { headers: getHeaders() });
    if (!res.ok) {
      showToast(await parseErrorMessage(res));
      return;
    }
    const rx = await res.json();
    document.getElementById('editPrescriptionId').value = rx.id;
    document.getElementById('editDoctorNameInput').value = rx.doctorName;
    document.getElementById('editIssueDateInput').value = rx.issueDate;
    document.getElementById('editFileInput').value = '';

    const container = document.getElementById('editItemsContainer');
    container.innerHTML = '';
    (rx.items || []).forEach(item => addMedicineRow('editItemsContainer', item));
    document.getElementById('editModal').classList.remove('hidden');
  } catch (err) {
    showToast(err.message);
  }
}

async function submitEdit(event) {
  event.preventDefault();
  showAlert('editAlert', null);
  const id = document.getElementById('editPrescriptionId').value;

  const payload = {
    doctorName: document.getElementById('editDoctorNameInput').value.trim(),
    issueDate: document.getElementById('editIssueDateInput').value,
    items: collectItems('editItemsContainer')
  };

  const formData = new FormData();
  const file = document.getElementById('editFileInput').files[0];
  if (file) formData.append('file', file);
  formData.append('data', new Blob([JSON.stringify(payload)], { type: 'application/json' }));

  try {
    const res = await fetch(apiUrl(`/api/prescriptions/${id}`), {
      method: 'PUT',
      headers: getHeaders(),
      body: formData
    });
    if (!res.ok) {
      showAlert('editAlert', await parseErrorMessage(res));
      return;
    }
    closeModal('editModal');
    showToast('Ordonnance modifiée avec succès');
    loadPatientPrescriptions();
  } catch (err) {
    showAlert('editAlert', err.message);
  }
}

async function deletePrescription(id) {
  if (!confirm(`Supprimer définitivement l'ordonnance ${id} ?`)) return;
  try {
    const res = await fetch(apiUrl(`/api/prescriptions/${id}`), {
      method: 'DELETE',
      headers: getHeaders()
    });
    if (!res.ok) {
      showToast(await parseErrorMessage(res));
      return;
    }
    showToast('Ordonnance supprimée');
    loadPatientPrescriptions();
  } catch (err) {
    showToast(err.message);
  }
}

/* ==================== PHARMACIST DASHBOARD ==================== */
function switchPharmaTab(tab) {
  state.pharmaTab = tab;
  state.pharmaPage = 0;
  document.querySelectorAll('.sidebar-item[data-pharma-tab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.pharmaTab === tab);
  });

  const isPendingTab = tab === 'pending';
  document.getElementById('pharmaPageTitle').textContent = isPendingTab
    ? "File d'attente de validation"
    : 'Toutes les ordonnances';
  document.getElementById('pharmaPageSubtitle').textContent = isPendingTab
    ? 'Ordonnances en statut PENDING triées par ordre de dépôt.'
    : 'Historique complet des ordonnances et décisions.';
  document.getElementById('pharmaFilterPills').classList.toggle('hidden', isPendingTab);
  document.getElementById('pharmaPagination').classList.toggle('hidden', isPendingTab);

  loadPharmaPrescriptions();
}

function setPharmaFilter(status) {
  state.pharmaFilter = status;
  state.pharmaPage = 0;
  document.querySelectorAll('#pharmaFilterPills .pill').forEach(p => {
    p.classList.toggle('active', p.dataset.status === status);
  });
  loadPharmaPrescriptions();
}

function changePharmaPage(delta) {
  state.pharmaPage = Math.max(0, state.pharmaPage + delta);
  loadPharmaPrescriptions();
}

async function loadPharmaPrescriptions() {
  showAlert('pharmaAlert', null);
  const tbody = document.getElementById('pharmaTableBody');
  tbody.innerHTML = '<tr><td colspan="7" class="muted">Chargement…</td></tr>';

  try {
    // Always fetch pending count for sidebar badge
    const pendingRes = await fetch(apiUrl('/api/prescriptions/pending'), { headers: getHeaders() });
    let pendingList = [];
    if (pendingRes.ok) {
      pendingList = await pendingRes.json();
      document.getElementById('pendingCountChip').textContent = pendingList.length;
    }

    let rows = pendingList;
    if (state.pharmaTab === 'all') {
      const params = new URLSearchParams({ page: state.pharmaPage, size: 10 });
      if (state.pharmaFilter) params.set('status', state.pharmaFilter);
      const allRes = await fetch(apiUrl(`/api/prescriptions?${params}`), { headers: getHeaders() });
      if (!allRes.ok) {
        showAlert('pharmaAlert', await parseErrorMessage(allRes));
        tbody.innerHTML = '';
        return;
      }
      const pageData = await allRes.json();
      rows = pageData.content || [];
      document.getElementById('pharmaPageInfo').textContent = `Page ${(pageData.number || 0) + 1} / ${Math.max(1, pageData.totalPages || 1)}`;
      document.getElementById('pharmaPrevBtn').disabled = pageData.first;
      document.getElementById('pharmaNextBtn').disabled = pageData.last;
    } else if (!pendingRes.ok) {
      showAlert('pharmaAlert', await parseErrorMessage(pendingRes));
      tbody.innerHTML = '';
      return;
    }

    if (rows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="muted">Aucune ordonnance à afficher.</td></tr>';
      return;
    }

    tbody.innerHTML = '';
    rows.forEach(rx => {
      const isPending = rx.validationStatus === 'PENDING';
      const medsSummary = (rx.items || []).map(i => `#${i.medicineId} (${i.prescribedQuantity}×/${i.durationInDays}j)`).join(', ');
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><code>${escapeHtml(rx.id)}</code></td>
        <td>Patient #${rx.patientId}</td>
        <td><strong>${escapeHtml(rx.doctorName)}</strong></td>
        <td>${rx.issueDate}</td>
        <td>${escapeHtml(medsSummary)}</td>
        <td><span class="status-badge status-${rx.validationStatus}">${statusLabel(rx.validationStatus)}</span></td>
        <td>
          <div class="table-actions">
            <button type="button" class="btn btn-outline btn-xs" onclick="openDetailModal('${rx.id}')">Voir</button>
            ${isPending ? `<button type="button" class="btn btn-primary btn-xs" onclick="validatePrescription('${rx.id}')">Valider</button>` : ''}
            ${isPending ? `<button type="button" class="btn-link-danger" onclick="openRejectModal('${rx.id}')">Refuser</button>` : ''}
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    showAlert('pharmaAlert', `Erreur réseau : ${err.message}`);
    tbody.innerHTML = '';
  }
}

async function validatePrescription(id) {
  showAlert('pharmaAlert', null);
  try {
    const res = await fetch(apiUrl(`/api/prescriptions/${id}/validate`), {
      method: 'PATCH',
      headers: getHeaders()
    });
    if (!res.ok) {
      showAlert('pharmaAlert', await parseErrorMessage(res));
      return;
    }
    showToast('Ordonnance validée (événement RabbitMQ publié)');
    loadPharmaPrescriptions();
  } catch (err) {
    showAlert('pharmaAlert', err.message);
  }
}

function openRejectModal(id) {
  document.getElementById('rejectPrescriptionId').value = id;
  document.getElementById('rejectReasonInput').value = '';
  document.getElementById('rejectModal').classList.remove('hidden');
}

async function submitReject(event) {
  event.preventDefault();
  const id = document.getElementById('rejectPrescriptionId').value;
  const reason = document.getElementById('rejectReasonInput').value.trim();

  try {
    const res = await fetch(apiUrl(`/api/prescriptions/${id}/reject`), {
      method: 'PATCH',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ reason })
    });
    if (!res.ok) {
      showAlert('pharmaAlert', await parseErrorMessage(res));
      closeModal('rejectModal');
      return;
    }
    closeModal('rejectModal');
    showToast('Ordonnance refusée (événement RabbitMQ publié)');
    loadPharmaPrescriptions();
  } catch (err) {
    showAlert('pharmaAlert', err.message);
    closeModal('rejectModal');
  }
}

/* ==================== DETAIL & DOCUMENT PREVIEW ==================== */
async function openDetailModal(id) {
  const body = document.getElementById('detailBody');
  body.innerHTML = '<p class="muted">Chargement…</p>';
  document.getElementById('detailModal').classList.remove('hidden');

  try {
    const [detailRes, statusRes, docRes] = await Promise.all([
      fetch(apiUrl(`/api/prescriptions/${id}`), { headers: getHeaders() }),
      fetch(apiUrl(`/api/prescriptions/${id}/status`)),
      fetch(apiUrl(`/api/prescriptions/${id}/document`), { headers: getHeaders() })
    ]);

    if (!detailRes.ok) {
      body.innerHTML = `<div class="alert-error">${await parseErrorMessage(detailRes)}</div>`;
      return;
    }

    const rx = await detailRes.json();
    const internalStatus = statusRes.ok ? await statusRes.json() : null;

    if (state.activeBlobUrl) {
      URL.revokeObjectURL(state.activeBlobUrl);
      state.activeBlobUrl = null;
    }

    let docHtml = '<p class="muted">Document indisponible.</p>';
    if (docRes.ok) {
      const blob = await docRes.blob();
      state.activeBlobUrl = URL.createObjectURL(blob);
      const isPdf = blob.type.includes('pdf');
      docHtml = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:12px;">
          <strong>Document justificatif</strong>
          <a class="btn btn-outline btn-xs" href="${state.activeBlobUrl}" download="ordonnance-${rx.id}${isPdf ? '.pdf' : ''}">Télécharger</a>
        </div>
        <div class="doc-preview">
          ${isPdf ? `<iframe src="${state.activeBlobUrl}" title="Aperçu PDF"></iframe>` : `<img src="${state.activeBlobUrl}" alt="Aperçu ordonnance" />`}
        </div>
      `;
    }

    body.innerHTML = `
      <div class="detail-ticket">
        <div class="detail-ticket-left">
          <small>IDENTIFIANT ORDONNANCE</small>
          <strong>${escapeHtml(rx.id)}</strong>
          <div style="margin-top:8px; font-size:14px;">Médecin : ${escapeHtml(rx.doctorName)} · Patient #${rx.patientId}</div>
        </div>
        <div class="detail-ticket-right">
          <small style="font-weight:700;">STATUT ACTUEL</small>
          <strong style="font-family:'Gabarito',sans-serif; font-size:24px;">${statusLabel(rx.validationStatus)}</strong>
          ${rx.verifiedByPharmacistId ? `<small>Pharmacien #${rx.verifiedByPharmacistId}</small>` : ''}
        </div>
      </div>

      ${rx.rejectionReason ? `<div class="rx-reject-box">Motif du refus : ${escapeHtml(rx.rejectionReason)}</div>` : ''}

      <div style="margin:12px 0;">
        <strong>Médicaments prescrits :</strong>
        <div class="rx-items-chips" style="margin-top:6px;">
          ${(rx.items || []).map(i => `<span class="med-chip">Médicament #${i.medicineId} · Qté ${i.prescribedQuantity} · ${i.durationInDays} jours</span>`).join('')}
        </div>
      </div>

      ${internalStatus ? `<details style="margin-top:10px;"><summary style="cursor:pointer; font-weight:700; color:#023E8A;">Réponse endpoint interne MS5 (<code>/status</code>)</summary><pre style="background:#EDF9FC; padding:12px; border-radius:10px; font-size:12px; overflow:auto;">${escapeHtml(JSON.stringify(internalStatus, null, 2))}</pre></details>` : ''}

      ${docHtml}
    `;
  } catch (err) {
    body.innerHTML = `<div class="alert-error">${escapeHtml(err.message)}</div>`;
  }
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
  if (id === 'detailModal' && state.activeBlobUrl) {
    URL.revokeObjectURL(state.activeBlobUrl);
    state.activeBlobUrl = null;
  }
}

function formatDateTime(dt) {
  if (!dt) return '—';
  return dt.replace('T', ' ').slice(0, 16);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
