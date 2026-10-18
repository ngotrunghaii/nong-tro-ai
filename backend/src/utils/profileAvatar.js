import { supportedImageMime } from './supportedImageMime.js';
﻿import sharp from 'sharp';
import User from '../models/User.js';
import { deleteImageByPublicId } from '../services/cloudinaryService.js';

export const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
export const AVATAR_SIZE_MESSAGE = 'Kích thước ảnh không được vượt quá 5 MiB (5.242.880 byte).';
const escapeRegExp = value => [...value].map(char => (char.charCodeAt(0) === 92 || '.^$*+?()[]{}|'.includes(char)) ? String.fromCharCode(92) + char : char).join('');

export const isDecodableAvatar = async buffer => {
  if (!Buffer.isBuffer(buffer) || !buffer.length || buffer.length > MAX_AVATAR_BYTES) return false;
  if (!supportedImageMime(buffer)) return false;
  try {
    const image = sharp(buffer, { failOn: 'warning' });
    const metadata = await image.metadata();
    if (!['jpeg', 'png', 'webp'].includes(metadata.format)) return false;
    // stats() reads decoded pixels, unlike header-only metadata().
    await image.stats();
    return true;
  } catch {
    return false;
  }
};

// Only accept a stored ID together with its verified Cloudinary source; never infer an ID from a filename.
export const managedAvatar = user => {
  const publicId = user?.avatarPublicId;
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  if (typeof publicId !== 'string' || !publicId || !cloudName || typeof user.avatar !== 'string') return null;
  try {
    const url = new URL(user.avatar);
    const prefix = `/${encodeURIComponent(cloudName)}/image/upload/`;
    const encodedId = publicId.split('/').map(encodeURIComponent).join('/');
    if (url.protocol !== 'https:' || url.hostname !== 'res.cloudinary.com' || url.port ||
        url.username || url.password || url.search || url.hash || !url.pathname.startsWith(prefix)) return null;
    if (!new RegExp(`^(?:v[0-9]+/)?${escapeRegExp(encodedId)}[.](?:png|jpe?g|webp)$`).test(url.pathname.slice(prefix.length))) return null;
    // A legacy URL may transform or reformat this known ID. Preserve ambiguous/shared references conservatively.
    return { publicId, url: user.avatar, referencePattern: new RegExp(`^https?://res[.]cloudinary[.]com${escapeRegExp(prefix)}(?:[^?#]*/)?${escapeRegExp(encodedId)}[.][^/?#]+(?:[?#].*)?$`, 'i') };
  } catch {
    return null;
  }
};

export const cleanupUnreferencedAvatar = async asset => {
  if (!asset) return;
  // New uploads have distinct provider IDs; clients cannot select/reuse an existing avatar ID.
  const referenced = await User.exists({ $or: [
    { avatarPublicId: asset.publicId },
    { avatar: asset.url },
    { avatar: asset.referencePattern },
  ] });
  if (!referenced) await deleteImageByPublicId(asset.publicId);
};
