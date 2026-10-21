// Remove only the legacy shared private-image cache. Keep app-shell caches,
// IndexedDB drafts and authentication storage untouched.
self.addEventListener('activate', event => {
  event.waitUntil(caches.delete('cloudinary-images-cache'));
});
