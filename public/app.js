// app.js - frontend logic for MyJournal
const entriesListEl = document.getElementById('entriesList');
const entryTitleEl = document.getElementById('entryTitle');
const entryContentEl = document.getElementById('entryContent');
const saveBtn = document.getElementById('saveBtn');
const newBtn = document.getElementById('newBtn');
const deleteBtn = document.getElementById('deleteBtn');
const searchInput = document.getElementById('searchInput');
const statusEl = document.getElementById('status');

let entries = [];
let activeEntry = null;

function showStatus(msg, timeout = 2500) {
  statusEl.textContent = msg;
  if (timeout) setTimeout(() => { if (statusEl.textContent === msg) statusEl.textContent = ''; }, timeout);
}

function renderEntriesList() {
  entriesListEl.innerHTML = '';
  if (!entries.length) {
    entriesListEl.innerHTML = '<p style="padding:10px;color:#666">No entries yet — click New to start writing.</p>';
    return;
  }
  entries.forEach(e => {
    const el = document.createElement('div');
    el.className = 'entry-item';
    el.dataset.id = e.id;
    el.innerHTML = `<h3>${escapeHtml(e.title || 'Untitled')}</h3>
                    <p>${escapeHtml((e.content || '').slice(0,120))}${(e.content||'').length>120?'…':''}</p>
                    <div class="meta">${new Date(e.updatedAt||e.createdAt).toLocaleString()}</div>`;
    el.addEventListener('click', ()=> openEntry(e.id));
    entriesListEl.appendChild(el);
  });
}

function escapeHtml(s) {
  return (s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

async function loadEntries(q='') {
  const url = q ? `/api/entries?search=${encodeURIComponent(q)}` : '/api/entries';
  const res = await fetch(url);
  entries = await res.json();
  renderEntriesList();
}

async function openEntry(id) {
  const e = entries.find(x => x.id === id);
  if (!e) return;
  activeEntry = e;
  entryTitleEl.value = e.title;
  entryContentEl.value = e.content;
}

function clearEditor() {
  activeEntry = null;
  entryTitleEl.value = '';
  entryContentEl.value = '';
}

async function saveEntry() {
  const title = entryTitleEl.value.trim();
  const content = entryContentEl.value;

  if (activeEntry) {
    const res = await fetch(`/api/entries/${activeEntry.id}`, {
      method: 'PUT',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ title, content })
    });
    const updated = await res.json();
    showStatus('Saved');
    const idx = entries.findIndex(e => e.id === updated.id);
    if (idx !== -1) entries[idx] = updated;
  } else {
    const res = await fetch('/api/entries', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ title, content })
    });
    const created = await res.json();
    entries.unshift(created);
    activeEntry = created;
    showStatus('Created');
  }
  renderEntriesList();
}

async function deleteEntry() {
  if (!activeEntry) { showStatus('No entry selected'); return; }
  if (!confirm('Delete this entry?')) return;
  await fetch(`/api/entries/${activeEntry.id}`, { method: 'DELETE' });
  entries = entries.filter(e => e.id !== activeEntry.id);
  clearEditor();
  renderEntriesList();
  showStatus('Deleted');
}

newBtn.addEventListener('click', () => { clearEditor(); entryTitleEl.focus(); });
saveBtn.addEventListener('click', saveEntry);
deleteBtn.addEventListener('click', deleteEntry);
searchInput.addEventListener('input', (e) => {
  clearTimeout(searchInput._deb);
  searchInput._deb = setTimeout(()=>loadEntries(e.target.value.trim()), 250);
});

loadEntries();


