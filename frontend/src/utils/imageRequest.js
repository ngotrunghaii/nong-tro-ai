// apiClient defaults to JSON, which turns an attached File into {}. Clearing the header lets the
// browser send multipart/form-data; the longer timeout covers a phone photo on a weak connection.
// Each further photo adds time to send it, wait for a decoding slot and store it.
export const imageRequestConfig = (file, count = 1) =>
  (file ? { headers: { 'Content-Type': undefined }, timeout: 60000 + (count - 1) * 30000 } : {});
