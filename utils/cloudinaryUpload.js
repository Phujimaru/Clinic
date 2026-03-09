const { Readable } = require('stream');
const cloudinary = require('cloudinary').v2;

async function uploadBufferToCloudinary(buffer, options = {}) {
  const folder = options.folder || 'uploads';

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder },
      (err, result) => (err ? reject(err) : resolve(result))
    );
    Readable.from(buffer).pipe(uploadStream);
  });
}

module.exports = { uploadBufferToCloudinary };
