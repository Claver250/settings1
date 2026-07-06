const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Define where files should be stored (e.g., /uploads folder in your project root)
const UPLOAD_DIR = path.join(__dirname, '../../uploads');

// Ensure the directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

/**
 * Saves a file to the local disk.
 */
exports.uploadFile = async (file) => {
    try {
        const uniqueFilename = `org_${crypto.randomBytes(16).toString('hex')}${path.extname(file.originalname)}`;
        const filePath = path.join(UPLOAD_DIR, uniqueFilename);

        // Write the buffer to disk
        fs.writeFileSync(filePath, file.buffer);

        // Return the local path or a relative URL string
        return `/uploads/${uniqueFilename}`;
    } catch (error) {
        console.error('Local storage failure:', error);
        throw new Error('Local file system write failure.');
    }
};

/**
 * Removes a file from the local disk.
 */
exports.deleteFile = async (fileUrl) => {
    try {
        // fileUrl is something like '/uploads/org_123.png'
        const fileName = path.basename(fileUrl);
        const filePath = path.join(UPLOAD_DIR, fileName);

        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    } catch (error) {
        console.error('Local file deletion failure:', error);
    }
};