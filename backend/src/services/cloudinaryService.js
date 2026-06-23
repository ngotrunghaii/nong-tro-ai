import cloudinary, { checkCloudinaryConfig } from '../config/cloudinary.js';
import streamModule from 'stream';

export const uploadImageBuffer = (buffer, options = {}) => {
  return new Promise((resolve, reject) => {
    try {
      checkCloudinaryConfig();
    } catch (error) {
      return reject(error);
    }

    const defaultFolder = `${process.env.CLOUDINARY_FOLDER || 'nongtro-ai'}/cultivation-areas`;

    const uploadOptions = {
      folder: defaultFolder,
      resource_type: 'image',
      ...options,
    };

    const stream = cloudinary.uploader.upload_stream(uploadOptions, (error, result) => {
      if (error) {
        return reject(error);
      }

      resolve({
        assetId: result.asset_id,
        publicId: result.public_id,
        secureUrl: result.secure_url,
        resourceType: result.resource_type,
        format: result.format,
        bytes: result.bytes,
        width: result.width,
        height: result.height,
        version: result.version,
        originalFilename: result.original_filename,
        uploadedAt: new Date(),
      });
    });

    const readable = new streamModule.Readable({
      read() {
        this.push(buffer);
        this.push(null);
      }
    });
    readable.pipe(stream);
  });
};

export const deleteImageByPublicId = async (publicId) => {
  if (!publicId) return null;

  try {
    checkCloudinaryConfig();
    return await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error('Error deleting image from Cloudinary:', error);
    return null;
  }
};
