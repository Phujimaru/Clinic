const multer = require('multer');

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
  fileFilter: (req, file, cb) => {
    console.log('UPLOAD:', file.originalname, file.mimetype);

    // 🔥 Flutter / Android มักส่งมาเป็น application/octet-stream
    const allowed = [
      'image/jpeg',
      'image/png',
      'image/jpg',
      'application/octet-stream',
    ];

    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  },
});

module.exports = upload;