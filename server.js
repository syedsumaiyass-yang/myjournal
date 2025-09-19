// server.js - backend for MyJournal
const express = require('express');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { readDB, writeDB } = require('./db');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

async function getEntriesArray() {
  const db = await readDB();
  db.entries = db.entries || [];
  return db;
}

// GET all journal entries
app.get('/api/entries', async (req, res) => {
  const { search } = req.query;
  const db = await getEntriesArray();
  let entries = db.entries.slice();

  if (search) {
    const q = search.toLowerCase();
    entries = entries.filter(e =>
      (e.title || '').toLowerCase().includes(q) ||
      (e.content || '').toLowerCase().includes(q)
    );
  }

  entries.sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
  res.json(entries);
});

// GET one entry
app.get('/api/entries/:id', async (req, res) => {
  const db = await getEntriesArray();
  const entry = db.entries.find(e => e.id === req.params.id);
  if (!entry) return res.status(404).json({ error: 'Entry not found' });
  res.json(entry);
});

// POST new entry
app.post('/api/entries', async (req, res) => {
  const { title = '', content = '' } = req.body;
  const db = await getEntriesArray();
  const now = new Date().toISOString();
  const newEntry = {
    id: uuidv4(),
    title,
    content,
    createdAt: now,
    updatedAt: now
  };
  db.entries.push(newEntry);
  await writeDB(db);
  res.status(201).json(newEntry);
});

// PUT update entry
app.put('/api/entries/:id', async (req, res) => {
  const { title, content } = req.body;
  const db = await getEntriesArray();
  const idx = db.entries.findIndex(e => e.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Entry not found' });

  if (title !== undefined) db.entries[idx].title = String(title);
  if (content !== undefined) db.entries[idx].content = String(content);
  db.entries[idx].updatedAt = new Date().toISOString();

  await writeDB(db);
  res.json(db.entries[idx]);
});

// DELETE entry
app.delete('/api/entries/:id', async (req, res) => {
  const db = await getEntriesArray();
  const idx = db.entries.findIndex(e => e.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Entry not found' });
  const removed = db.entries.splice(idx, 1)[0];
  await writeDB(db);
  res.json({ success: true, removed });
});

// Serve frontend (fix for Express v5)
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`📓 MyJournal running at http://localhost:${PORT}`));
