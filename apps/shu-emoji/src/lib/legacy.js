// Previous releases used three stores in a single database, without expiry.
const DB_NAME = 'shu-emoji-db';
export const tables = {
  favorites: ['emoji', 'savedAt'],
  recent: ['emoji', 'usedAt'],
  searchHistory: ['query', 'at'],
};
const names = Object.keys(tables);

function open(env, create) {
  return new Promise((resolve, reject) => {
    const request = env.indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!create) {
        // A new install has nothing to migrate. Do not create a browser database.
        request.transaction.abort();
        resolve(null);
        return;
      }
      for (const name of names) {
        request.result.createObjectStore(name, { keyPath: tables[name][0] });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transaction(env, action, snapshot) {
  const db = await open(env, action === 'write');
  if (!db) return null;
  try {
    return await new Promise((resolve, reject) => {
      const result = { version: 1 };
      const tx = db.transaction(names, action === 'read' ? 'readonly' : 'readwrite');
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error);
      for (const name of names) {
        const store = tx.objectStore(name);
        const [key, time] = tables[name];
        if (store.keyPath !== key) {
          tx.abort();
          return;
        }
        const request = store.getAll();
        request.onsuccess = () => {
          if (action === 'read') {
            result[name] = request.result;
            return;
          }
          const rows = new Map(snapshot[name].map(row => [row[key], row]));
          for (const original of request.result) {
            const id = original[key];
            const row = rows.get(id);
            if (action === 'remove') {
              // Only remove records that still match the verified snapshot.
              if (row && row[time] === original[time]) store.delete(id);
            } else if (!row) store.delete(id);
          }
          if (action === 'write') for (const row of rows.values()) store.put(row);
        };
      }
    });
  } finally {
    db.close();
  }
}

export function legacyDatabase(env) {
  return {
    async read() {
      const snapshot = await transaction(env, 'read');
      return snapshot && names.some(name => snapshot[name].length) ? snapshot : null;
    },
    write: snapshot => transaction(env, 'write', snapshot),
    remove: snapshot => transaction(env, 'remove', snapshot),
  };
}
