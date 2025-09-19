// db.js - simple JSON file database for MyJournal
const fs = require('fs').promises;
const path = require('path');

const DB_PATH = path.join(__dirname, 'db.json');
let writeLock = Promise.resolve();

async function readDB() {
  try {
    const text = await fs.readFile(DB_PATH, 'utf8');
    return JSON.parse(text);
  } catch (err) {
    if (err.code === 'ENOENT') {
      const initial = { entries: [] };
      await fs.writeFile(DB_PATH, JSON.stringify(initial, null, 2));
      return initial;
    }
    throw err;
  }
}

async function writeDB(data) {
  writeLock = writeLock.then(() => fs.writeFile(DB_PATH, JSON.stringify(data, null, 2)));
  return writeLock;
}

module.exports = { readDB, writeDB };


