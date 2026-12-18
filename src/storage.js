const DB_NAME = 'little-exploration';
let connection;

function openDB() {
  if (!globalThis.indexedDB) return Promise.reject(new Error('当前浏览器无法保存本机记录，请使用普通浏览模式。'));
  if (!connection) connection = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('data');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { connection = undefined; reject(request.error); };
    request.onblocked = () => { connection = undefined; reject(new Error('请关闭其他小小探险页面后重试。')); };
  });
  return connection;
}

export async function loadData(key, fallback) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const request = db.transaction('data').objectStore('data').get(key);
    request.onsuccess = () => resolve(request.result ?? fallback);
    request.onerror = () => reject(request.error);
  });
}

export async function saveData(key, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('data', 'readwrite');
    transaction.objectStore('data').put(value, key);
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error || new Error('本机空间不足，保存失败。请先导出备份。'));
    transaction.onerror = () => reject(transaction.error);
  });
}

export function validateBackup(input) {
  if (input?.app !== 'little-exploration' || input.version !== 1 || !Array.isArray(input.records) || input.records.length > 5000) throw new Error('这不是有效的小小探险备份文件。');
  const ids = new Set();
  return input.records.map(record => {
    if (!record || typeof record.id !== 'string' || ids.has(record.id) || typeof record.title !== 'string' || record.title.length > 200 || typeof record.note !== 'string' || record.note.length > 1000 || !Number.isFinite(new Date(record.date).getTime()) || !['treasure','collect','senses','perspective','create','archaeology','experiment','explore'].includes(record.category)) throw new Error('备份记录格式不正确。');
    if (record.photo && (typeof record.photo !== 'string' || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(record.photo) || record.photo.length > 6000000)) throw new Error('备份中的照片格式不正确。');
    ids.add(record.id);
    return { id: record.id, cardId: typeof record.cardId === 'string' ? record.cardId.slice(0,100) : '', title: record.title, category: record.category, note: record.note, date: new Date(record.date).toISOString(), photo: record.photo || null, energy: ['low','medium','high'].includes(record.energy) ? record.energy : 'low', people: record.people === 'team' ? 'team' : 'solo' };
  });
}

export async function compressPhoto(file) {
  if (!file.type.startsWith('image/')) throw new Error('请选择一张照片。');
  if (file.size > 20 * 1024 * 1024) throw new Error('照片超过 20MB，请换一张小一些的照片。');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1400 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('当前浏览器无法处理照片。');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.8);
  } catch { throw new Error('无法读取这张照片，请换一张 JPEG、PNG 或 WebP 照片。'); }
  finally { URL.revokeObjectURL(url); }
}
