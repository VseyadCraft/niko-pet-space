(() => {
  'use strict';

  const KEY = 'niko-pet-space-v2';
  const LEGACY_KEY = 'niko-pet-space-v1';
  const IDB_NAME = 'niko-pet-space-media-v1';
  const IDB_STORE = 'photos';

  const photoCache = new Map();
  let idbInstance = null;
  let idbReadyPromise = null;

  const DEFAULT_DB = {
    version: 2,
    settings: {
      theme: 'auto',
      installBannerDismissed: false,
    },
    profile: {
      name: 'Нико',
      breed: 'West Highland White Terrier',
      sex: 'Мальчик',
      weight: '6 кг',
      weightKg: 6.0,
      birthday: '',
      chip: '',
      allergies: '',
      vetClinic: '',
      vetPhone: '',
      photoId: '',
    },
    notes: '',
    daily: {},
    weights: [],
    health: [],
    foods: [],
    wishes: [],
    reminders: [],
    care: [],
    docs: [],
    sections: [],
  };

  function cloneDefaults() {
    if (typeof structuredClone === 'function') {
      return structuredClone(DEFAULT_DB);
    }
    return JSON.parse(JSON.stringify(DEFAULT_DB));
  }

  function uid(prefix = 'id') {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
    }
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseWeightKg(raw, fallback = null) {
    if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
      return Math.round(raw * 100) / 100;
    }
    const str = String(raw || '').replace(',', '.');
    const match = str.match(/(\d+(?:\.\d+)?)/);
    if (!match) return fallback;
    const val = parseFloat(match[1]);
    return Number.isFinite(val) && val > 0 ? Math.round(val * 100) / 100 : fallback;
  }

  function formatWeightText(kg) {
    if (!Number.isFinite(kg) || kg <= 0) return '—';
    const clean = Number.isInteger(kg) ? String(kg) : String(Math.round(kg * 100) / 100).replace('.', ',');
    return `${clean} кг`;
  }

  function normalizeUrl(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return '';
    if (/^(javascript|data|vbscript|file):/i.test(trimmed)) return '';
    const candidate = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
      return '';
    } catch {
      return '';
    }
  }

  function openIDB() {
    if (typeof indexedDB === 'undefined') {
      return Promise.resolve(null);
    }
    if (idbInstance) {
      return Promise.resolve(idbInstance);
    }
    return new Promise((resolve) => {
      let settled = false;
      const done = (res) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(res);
      };
      const timer = setTimeout(() => done(null), 1500);
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = () => {
          idbInstance = req.result;
          idbInstance.onclose = () => {
            idbInstance = null;
          };
          done(idbInstance);
        };
        req.onerror = () => done(null);
        req.onblocked = () => done(null);
      } catch {
        done(null);
      }
    });
  }

  async function initMedia() {
    if (idbReadyPromise) return idbReadyPromise;
    idbReadyPromise = (async () => {
      const db = await openIDB();
      if (!db) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readonly');
          const store = tx.objectStore(IDB_STORE);
          const req = store.openCursor();
          req.onsuccess = (ev) => {
            const cursor = ev.target.result;
            if (cursor) {
              if (typeof cursor.value === 'string') {
                photoCache.set(String(cursor.key), cursor.value);
              }
              cursor.continue();
            } else {
              resolve(true);
            }
          };
          req.onerror = () => resolve(false);
        } catch {
          resolve(false);
        }
      });
    })();
    return idbReadyPromise;
  }

  async function savePhoto(id, dataUrl) {
    if (!id || typeof dataUrl !== 'string') return false;
    photoCache.set(id, dataUrl);
    const db = await openIDB();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(dataUrl, id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  function getPhoto(id) {
    if (!id) return '';
    return photoCache.get(id) || '';
  }

  async function deletePhoto(id) {
    if (!id) return false;
    photoCache.delete(id);
    const db = await openIDB();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async function clearAllPhotos() {
    photoCache.clear();
    const db = await openIDB();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  function compressImage(file, maxSide = 960, quality = 0.82) {
    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new Error('Файл не выбран'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        if (!dataUrl.startsWith('data:image/')) {
          reject(new Error('Неподдерживаемый формат изображения'));
          return;
        }
        // Keep SVG vector icons crisp if someone uploads SVG
        if (dataUrl.startsWith('data:image/svg+xml')) {
          resolve(dataUrl);
          return;
        }
        const img = new Image();
        img.onerror = () => resolve(dataUrl);
        img.onload = () => {
          const w = img.naturalWidth || img.width || maxSide;
          const h = img.naturalHeight || img.height || maxSide;
          const scale = Math.min(1, maxSide / Math.max(w, h));
          const targetW = Math.max(1, Math.round(w * scale));
          const targetH = Math.max(1, Math.round(h * scale));
          try {
            const canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(dataUrl);
              return;
            }
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, targetW, targetH);
            ctx.drawImage(img, 0, 0, targetW, targetH);
            const compressed = canvas.toDataURL('image/jpeg', quality);
            resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
          } catch {
            resolve(dataUrl);
          }
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  function normalizeRecord(item, defaults = {}) {
    const src = item && typeof item === 'object' ? item : {};
    return {
      ...defaults,
      ...src,
      id: String(src.id || uid('rec')),
      title: String(src.title || '').trim(),
      note: String(src.note ?? (src.details && src.details !== src.note ? src.details : '') ?? '').trim(),
      url: src.url ? normalizeUrl(src.url) : '',
      createdAt: src.createdAt || new Date().toISOString(),
    };
  }

  function normalizeDb(raw) {
    const base = cloneDefaults();
    if (!raw || typeof raw !== 'object') return base;

    base.settings = {
      ...base.settings,
      ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {}),
    };
    if (!['auto', 'light', 'dark'].includes(base.settings.theme)) {
      base.settings.theme = 'auto';
    }
    base.settings.installBannerDismissed = Boolean(base.settings.installBannerDismissed);

    const p = raw.profile && typeof raw.profile === 'object' ? raw.profile : {};
    const parsedKg = parseWeightKg(p.weightKg ?? p.weight, 6.0);
    base.profile = {
      ...base.profile,
      ...p,
      name: String(p.name || 'Нико').trim() || 'Нико',
      breed: String(p.breed ?? 'West Highland White Terrier').trim(),
      sex: String(p.sex || 'Мальчик').trim(),
      weightKg: parsedKg,
      weight: p.weight ? String(p.weight).trim() : formatWeightText(parsedKg),
      birthday: String(p.birthday || ''),
      chip: String(p.chip || ''),
      allergies: String(p.allergies || ''),
      vetClinic: String(p.vetClinic || ''),
      vetPhone: String(p.vetPhone || ''),
      photoId: String(p.photoId || ''),
    };

    base.notes = typeof raw.notes === 'string' ? raw.notes : '';
    base.daily = raw.daily && typeof raw.daily === 'object' && !Array.isArray(raw.daily) ? raw.daily : {};

    base.weights = Array.isArray(raw.weights)
      ? raw.weights
          .filter((x) => x && typeof x === 'object' && parseWeightKg(x.kg))
          .map((x) => ({
            id: String(x.id || uid('w')),
            date: String(x.date || todayIso()),
            kg: parseWeightKg(x.kg),
            note: String(x.note || '').trim(),
          }))
      : [];

    base.health = Array.isArray(raw.health)
      ? raw.health.map((x) =>
          normalizeRecord(x, {
            category: 'other',
            date: '',
            nextDate: '',
            clinic: '',
            photoId: '',
          })
        )
      : [];

    base.foods = Array.isArray(raw.foods)
      ? raw.foods.map((x) =>
          normalizeRecord(x, {
            status: 'active',
            rating: 5,
            portion: '',
            photoId: '',
          })
        )
      : [];

    base.wishes = Array.isArray(raw.wishes)
      ? raw.wishes.map((x) =>
          normalizeRecord(x, {
            category: 'other',
            priority: 'normal',
            price: '',
            photoId: '',
            done: false,
          })
        )
      : [];

    base.reminders = Array.isArray(raw.reminders)
      ? raw.reminders.map((x) =>
          normalizeRecord(x, {
            date: '',
            repeat: 'none',
            category: 'care',
            done: false,
            completedAt: '',
          })
        )
      : [];

    base.care = Array.isArray(raw.care)
      ? raw.care.map((x) =>
          normalizeRecord(x, {
            category: 'other',
            date: '',
            photoId: '',
          })
        )
      : [];

    base.docs = Array.isArray(raw.docs)
      ? raw.docs.map((x) =>
          normalizeRecord(x, {
            docNumber: '',
            date: '',
            photoId: '',
          })
        )
      : [];

    base.sections = Array.isArray(raw.sections)
      ? raw.sections.map((sec) => {
          const s = sec && typeof sec === 'object' ? sec : {};
          return {
            id: String(s.id || uid('sec')),
            title: String(s.title || 'Раздел').trim(),
            description: String(s.description || s.note || '').trim(),
            emoji: String(s.emoji || '🧩').trim() || '🧩',
            tint: ['tint-blue', 'tint-pink', 'tint-green', 'tint-yellow'].includes(s.tint)
              ? s.tint
              : 'tint-green',
            items: Array.isArray(s.items)
              ? s.items.map((it) =>
                  normalizeRecord(it, {
                    date: '',
                    photoId: '',
                    done: false,
                  })
                )
              : [],
            createdAt: s.createdAt || new Date().toISOString(),
          };
        })
      : [];

    return base;
  }

  async function migrateFromV1(v1, writePhoto = savePhoto) {
    const raw = v1 && typeof v1 === 'object' ? v1 : {};
    const db = normalizeDb(raw);

    if (typeof raw.photo === 'string' && raw.photo.startsWith('data:')) {
      const pid = 'profile_photo';
      await writePhoto(pid, raw.photo);
      db.profile.photoId = pid;
    }

    const migrateListImages = async (sourceArr, targetArr, prefix) => {
      if (!Array.isArray(sourceArr)) return;
      for (let i = 0; i < sourceArr.length; i += 1) {
        const src = sourceArr[i];
        const dst = targetArr[i];
        if (!src || !dst) continue;
        // Fix ChatGPT v1 bug where details mirrored note
        if (dst.details) delete dst.details;
        if (typeof src.image === 'string' && src.image.startsWith('data:')) {
          const pid = uid(prefix);
          await writePhoto(pid, src.image);
          dst.photoId = pid;
          delete dst.image;
        }
      }
    };

    await migrateListImages(raw.health, db.health, 'hl');
    await migrateListImages(raw.foods, db.foods, 'fd');
    await migrateListImages(raw.wishes, db.wishes, 'ws');
    await migrateListImages(raw.care, db.care, 'cr');
    await migrateListImages(raw.docs, db.docs, 'dc');

    if (db.profile.weightKg && db.weights.length === 0) {
      db.weights.push({
        id: uid('w'),
        date: todayIso(),
        kg: db.profile.weightKg,
        note: 'Перенесено из профиля',
      });
    }

    return db;
  }

  function loadDBSync() {
    try {
      const savedV2 = localStorage.getItem(KEY);
      if (savedV2) {
        return normalizeDb(JSON.parse(savedV2));
      }
    } catch {
      // Fallback to defaults
    }
    return cloneDefaults();
  }

  async function loadDB() {
    await initMedia();
    try {
      const savedV2 = localStorage.getItem(KEY);
      if (savedV2) {
        const parsed = JSON.parse(savedV2);
        return normalizeDb(parsed);
      }
      const savedV1 = localStorage.getItem(LEGACY_KEY);
      if (savedV1) {
        const parsedV1 = JSON.parse(savedV1);
        const migrated = await migrateFromV1(parsedV1);
        saveDB(migrated);
        return migrated;
      }
    } catch {
      // Fallback to fresh defaults if storage is unavailable or corrupted
    }
    return cloneDefaults();
  }

  function saveDB(db) {
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : 'Ошибка сохранения' };
    }
  }

  function getStorageStats(db) {
    const entriesCount =
      (db.health?.length || 0) +
      (db.foods?.length || 0) +
      (db.wishes?.length || 0) +
      (db.reminders?.length || 0) +
      (db.care?.length || 0) +
      (db.docs?.length || 0) +
      (db.weights?.length || 0) +
      (db.sections || []).reduce((acc, s) => acc + (s.items?.length || 0), 0);

    let localBytes = 0;
    try {
      localBytes = (localStorage.getItem(KEY) || '').length * 2;
    } catch {
      localBytes = 0;
    }

    let mediaBytes = 0;
    for (const val of photoCache.values()) {
      mediaBytes += val.length;
    }

    return {
      entriesCount,
      photoCount: photoCache.size,
      localKb: Math.max(1, Math.round(localBytes / 1024)),
      mediaKb: Math.round(mediaBytes / 1024),
    };
  }

  function exportBackup(db) {
    const payload = {
      version: 2,
      app: 'Niko — Pet Space',
      exportedAt: new Date().toISOString(),
      db,
      photos: backupPhotos(db),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `niko-backup-${todayIso()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function isBackupObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function* photoSlots(value) {
    if (!value || typeof value !== 'object') return;
    if (typeof value.photoId === 'string' && value.photoId) yield value;
    for (const child of Object.values(value)) yield* photoSlots(child);
  }

  function backupPhotos(state) {
    const ids = new Set(Array.from(photoSlots(state), (slot) => slot.photoId));
    return Object.fromEntries([...ids].filter((id) => photoCache.has(id)).map((id) => [id, photoCache.get(id)]));
  }

  function stagePhoto(pending, dataUrl) {
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      throw new Error('В копии есть повреждённое фото');
    }
    const id = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? 'import_' + crypto.randomUUID()
      : uid('import');
    if (pending.has(id) || photoCache.has(id)) throw new Error('Не удалось подготовить фото');
    pending.set(id, dataUrl);
    return id;
  }

  async function writeImportPhotos(pending, action) {
    if (!pending.size) return;
    const db = await openIDB();
    if (!db) throw new Error('Хранилище фото недоступно');
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || new Error('Не удалось сохранить фото'));
      try {
        const store = tx.objectStore(IDB_STORE);
        for (const [id, dataUrl] of pending) {
          if (action === 'add') store.add(dataUrl, id);
          else store.delete(id);
        }
      } catch (error) {
        try { tx.abort(); } catch { /* transaction already inactive */ }
        reject(error);
      }
    });
  }

  async function importBackup(rawJson) {
    const parsed = JSON.parse(rawJson);
    if (!isBackupObject(parsed)) throw new Error('Неверный формат файла');
    const pending = new Map();
    const previous = localStorage.getItem(KEY);
    let next;
    if (parsed.version === 2) {
      if ((parsed.app && parsed.app !== 'Niko — Pet Space') ||
          !isBackupObject(parsed.db) || !isBackupObject(parsed.db.profile) ||
          (parsed.photos !== undefined && !isBackupObject(parsed.photos))) {
        throw new Error('Файл не похож на резервную копию Нико');
      }
      next = normalizeDb(parsed.db);
      const renamed = new Map();
      for (const slot of photoSlots(next)) {
        const originalId = slot.photoId;
        if (!renamed.has(originalId)) {
          const image = parsed.photos && Object.hasOwn(parsed.photos, originalId)
            ? parsed.photos[originalId]
            : undefined;
          renamed.set(originalId, stagePhoto(pending, image));
        }
        slot.photoId = renamed.get(originalId);
      }
    } else if ((parsed.version === undefined || parsed.version === 1) && (isBackupObject(parsed.profile) || Array.isArray(parsed.health) || Array.isArray(parsed.foods) || Array.isArray(parsed.wishes))) {
      const renamed = new Map();
      next = await migrateFromV1(parsed, (id, image) => renamed.set(id, stagePhoto(pending, image)));
      for (const slot of photoSlots(next)) {
        if (!renamed.has(slot.photoId)) throw new Error('В копии не найдено прикреплённое фото');
        slot.photoId = renamed.get(slot.photoId);
      }
    } else {
      throw new Error('Файл не похож на резервную копию Нико');
    }

    // Add under fresh IDs. Existing photos and their references remain untouched
    // even if IndexedDB or the localStorage write fails.
    await writeImportPhotos(pending, 'add');
    try {
      if (localStorage.getItem(KEY) !== previous) {
        throw new Error('Записи изменились во время восстановления. Попробуй ещё раз.');
      }
      const result = saveDB(next);
      if (!result.ok) throw new Error('Не удалось сохранить копию. Прежние записи не изменены.');
    } catch (error) {
      await writeImportPhotos(pending, 'delete').catch(() => {});
      throw error;
    }
    for (const [id, dataUrl] of pending) photoCache.set(id, dataUrl);
    return next;
  }

  function escapeIcsText(str) {
    return String(str || '')
      .replace(/\\/g, '\\\\')
      .replace(/\n/g, '\\n')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,');
  }

  function downloadIcsEvent({ title, date, note, repeat }) {
    const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(String(date || '')) ? date : todayIso();
    const ymd = targetDate.replace(/-/g, '');
    const now = new Date();
    const stamp =
      now.getUTCFullYear() +
      String(now.getUTCMonth() + 1).padStart(2, '0') +
      String(now.getUTCDate()).padStart(2, '0') +
      'T' +
      String(now.getUTCHours()).padStart(2, '0') +
      String(now.getUTCMinutes()).padStart(2, '0') +
      String(now.getUTCSeconds()).padStart(2, '0') +
      'Z';

    const rruleMap = {
      weekly: 'RRULE:FREQ=WEEKLY',
      '2weeks': 'RRULE:FREQ=WEEKLY;INTERVAL=2',
      monthly: 'RRULE:FREQ=MONTHLY',
      '6weeks': 'RRULE:FREQ=WEEKLY;INTERVAL=6',
      '3months': 'RRULE:FREQ=MONTHLY;INTERVAL=3',
      yearly: 'RRULE:FREQ=YEARLY',
    };

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Niko Pet Space//RU',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:${uid('niko')}@niko-pet-space`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${ymd}T090000`,
      `DTEND:${ymd}T093000`,
      `SUMMARY:${escapeIcsText(`Нико: ${title || 'Напоминание'}`)}`,
      ...(note ? [`DESCRIPTION:${escapeIcsText(note)}`] : []),
      ...(rruleMap[repeat] ? [rruleMap[repeat]] : []),
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(`Нико: ${title || 'Напоминание'}`)}`,
      'TRIGGER:-PT1H',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ];

    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `niko-${ymd}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function addDaysIso(isoDate, days) {
    const parts = String(isoDate || todayIso()).split('-').map(Number);
    const dt = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
    dt.setDate(dt.getDate() + days);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function createSampleData(existingPhotoId = '') {
    const today = todayIso();
    return normalizeDb({
      version: 2,
      settings: { theme: 'auto', installBannerDismissed: false },
      profile: {
        name: 'Нико',
        breed: 'West Highland White Terrier',
        sex: 'Мальчик',
        weight: '6,2 кг',
        weightKg: 6.2,
        birthday: addDaysIso(today, -920),
        chip: '643094100789123',
        allergies: 'Курица (исключить из рациона)',
        vetClinic: 'Белый Клык',
        vetPhone: '+7 (495) 000-00-00',
        photoId: existingPhotoId,
      },
      notes: 'Обожает бегать за жёлтым мячиком и выпрашивать морковку, когда кто-то готовит на кухне. После прогулки в дождь сразу прыгает на своё полотенце в прихожей.',
      daily: {
        [today]: { breakfast: true, dinner: false, walk1: true, walk2: false, care: false },
      },
      weights: [
        { id: uid('w'), date: addDaysIso(today, -90), kg: 5.8, note: 'Весной после стрижки' },
        { id: uid('w'), date: addDaysIso(today, -45), kg: 6.0, note: 'Плановый осмотр' },
        { id: uid('w'), date: today, kg: 6.2, note: 'Идеальная форма' },
      ],
      health: [
        {
          id: uid('hl'),
          category: 'vaccine',
          title: 'Комплексная прививка + бешенство (Nobivac)',
          date: addDaysIso(today, -120),
          nextDate: addDaysIso(today, 245),
          clinic: 'Белый Клык',
          note: 'Перенёс отлично, отметка в паспорте на стр. 8.',
        },
        {
          id: uid('hl'),
          category: 'parasite',
          title: 'Симпарика (защита от клещей и блох)',
          date: addDaysIso(today, -28),
          nextDate: addDaysIso(today, 2),
          clinic: 'Дома',
          note: 'Таблетка 5–10 кг, съел с удовольствием.',
        },
      ],
      foods: [
        {
          id: uid('fd'),
          title: 'Grandorf Lamb & Rice Mini',
          status: 'active',
          rating: 5,
          portion: '110 г/день',
          note: 'Ягнёнок с рисом, без курицы. Шерсть белая, глаза не текут, стул отличный.',
          url: 'https://www.ozon.ru',
        },
        {
          id: uid('fd'),
          title: 'Лакомство — сушёное лёгкое ягнёнка',
          status: 'good',
          rating: 5,
          portion: '2–3 кусочка на тренировку',
          note: 'Отлично работает на улице за команду «Ко мне».',
        },
      ],
      wishes: [
        {
          id: uid('ws'),
          title: 'Дождевик на флисе для вестика (размер M)',
          category: 'clothes',
          priority: 'high',
          price: '3200',
          note: 'Закрытый живот, светоотражающая полоска по спинке.',
          done: false,
        },
        {
          id: uid('ws'),
          title: 'Щётка-пуходёрка мягкая + капли для глаз',
          category: 'care',
          priority: 'normal',
          price: '1450',
          note: 'Обновить к следующему триммингу.',
          done: false,
        },
      ],
      reminders: [
        {
          id: uid('rm'),
          title: 'Таблетка от клещей (Симпарика)',
          date: addDaysIso(today, 2),
          repeat: 'monthly',
          category: 'health',
          note: 'Проверить вес перед покупкой (5–10 кг).',
          done: false,
        },
        {
          id: uid('rm'),
          title: 'Тримминг и гигиена лапок',
          date: addDaysIso(today, 10),
          repeat: '6weeks',
          category: 'grooming',
          note: 'Записаться к грумеру заранее на утро.',
          done: false,
        },
      ],
      care: [
        {
          id: uid('cr'),
          category: 'grooming',
          title: 'Полный тримминг вестика',
          date: addDaysIso(today, -32),
          note: 'Аккуратно оформили юбку и «хризантему» на мордочке.',
        },
        {
          id: uid('cr'),
          category: 'bath',
          title: 'Купание с отбеливающим шампунем',
          date: addDaysIso(today, -6),
          note: 'Мыли только лапы, живот и бороду.',
        },
      ],
      docs: [
        {
          id: uid('dc'),
          title: 'Международный ветеринарный паспорт',
          docNumber: 'RU-77-482910',
          date: addDaysIso(today, -850),
          note: 'Все отметки о прививках и номер чипа внутри.',
        },
      ],
      sections: [
        {
          id: uid('sec'),
          title: 'Любимые команды',
          description: 'Прогресс дрессировки и трюки',
          emoji: '🎾',
          tint: 'tint-yellow',
          items: [
            { id: uid('si'), title: 'Зайка на задних лапках', date: today, note: 'Уверенно держит 4 секунды!', done: true },
            { id: uid('si'), title: 'Выдержка у миски 15 сек', date: today, note: 'Пока тренируем с кусочком сыра.', done: false },
          ],
        },
      ],
    });
  }

  window.NikoStorage = {
    KEY,
    DEFAULT_DB,
    cloneDefaults,
    uid,
    todayIso,
    parseWeightKg,
    formatWeightText,
    normalizeUrl,
    initMedia,
    savePhoto,
    getPhoto,
    deletePhoto,
    clearAllPhotos,
    compressImage,
    loadDBSync,
    loadDB,
    saveDB,
    normalizeDb,
    getStorageStats,
    exportBackup,
    importBackup,
    downloadIcsEvent,
    createSampleData,
  };
})();
