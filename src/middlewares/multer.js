const multer = require('multer');
const path = require('path');

// Maintain the raw image payload inside a RAM Buffer array for stream forwarding to Cloud Storage
const storage = multer.memoryStorage();

// Restrict file-types based on target extensions and MIME profiles matching your dashboard rules
const fileFilter = (req, file, cb) => {
    const allowedExtensions = /jpeg|jpg|png|svg/;
    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/svg+xml'];

    const checkExt = allowedExtensions.test(path.extname(file.originalname).toLowerCase());
    const checkMime = allowedMimeTypes.includes(file.mimetype);

    if (checkExt && checkMime) {
        return cb(null, true);
    } else {
        return cb(new Error('Invalid asset file structure. Only square JPG, PNG, or SVG instances are accepted.'), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 2 * 1024 * 1024 // 2 Megabytes sizing limit boundary hook
    }
});

module.exports = upload;