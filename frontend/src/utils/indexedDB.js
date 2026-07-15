const DB_NAME = 'NongTroAIDB';
const DB_VERSION = 1;
const STORE_NAME = 'drafts';

// Initialize the database
const initDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (event) => {
      console.error('IndexedDB error:', event.target.error);
      reject(event.target.error);
    };

    request.onsuccess = (event) => {
      resolve(event.target.result);
    };

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'draftId' });
        store.createIndex('userId', 'userId', { unique: false });
        store.createIndex('type', 'type', { unique: false });
      }
    };
  });
};

export const indexedDBService = {
  // Save or update a draft
  saveDraft: async (draftData) => {
    try {
      const db = await initDB();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);

        const dataToSave = {
          ...draftData,
          updatedAt: new Date().toISOString()
        };
        
        if (!dataToSave.createdAt) {
          dataToSave.createdAt = dataToSave.updatedAt;
        }

        const request = store.put(dataToSave);

        request.onsuccess = () => resolve(dataToSave);
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('Failed to save draft:', error);
      throw error;
    }
  },

  // Get a draft by ID
  getDraft: async (draftId) => {
    try {
      const db = await initDB();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(draftId);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('Failed to get draft:', error);
      throw error;
    }
  },

  // Get all drafts for a specific user
  getDraftsByUser: async (userId) => {
    try {
      const db = await initDB();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const index = store.index('userId');
        const request = index.getAll(userId);

        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('Failed to get user drafts:', error);
      throw error;
    }
  },
  
  // Get drafts by user and type
  getDraftsByUserAndType: async (userId, type) => {
    try {
      const drafts = await indexedDBService.getDraftsByUser(userId);
      return drafts.filter(draft => draft.type === type);
    } catch (error) {
      console.error('Failed to get user drafts by type:', error);
      throw error;
    }
  },

  // Delete a specific draft
  deleteDraft: async (draftId) => {
    try {
      const db = await initDB();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.delete(draftId);

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('Failed to delete draft:', error);
      throw error;
    }
  },

  // Clear all drafts for a user
  clearUserDrafts: async (userId) => {
    try {
      const drafts = await indexedDBService.getDraftsByUser(userId);
      const db = await initDB();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        
        drafts.forEach(draft => {
          store.delete(draft.draftId);
        });

        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
    } catch (error) {
      console.error('Failed to clear user drafts:', error);
      throw error;
    }
  }
};
