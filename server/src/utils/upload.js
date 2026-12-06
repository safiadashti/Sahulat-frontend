const multer = require('multer');
const path = require('path');
const fs = require('fs');

const ALLOWED = ['.pdf', '.jpg', '.jpeg', '.png', '.webp'];

// Memory storage: works on Vercel (read-only disk) too. We then push to Cloudinary if configured,
// otherwise save to local /uploads (local dev) or fall back to a data URL (serverless demo mode).
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED.includes(ext)) return cb(new Error('Only PDF, JPG, PNG or WEBP files are allowed'));
    cb(null, true);
  },
});

async function storeFile(file) {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET) {
    const cloudinary = require('cloudinary').v2;
    cloudinary.config({
      cloud_name: CLOUDINARY_CLOUD_NAME,
      api_key: CLOUDINARY_API_KEY,
      api_secret: CLOUDINARY_API_SECRET,
    });
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'sahulat/documents', resource_type: 'auto' },
        (err, r) => (err ? reject(err) : resolve(r))
      );
      stream.end(file.buffer);
    });
    return result.secure_url;
  }
  // Local disk (only when not on Vercel)
  if (!process.env.VERCEL) {
    const dir = path.join(__dirname, '..', '..', 'uploads');
    fs.mkdirSync(dir, { recursive: true });
    const name = Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    fs.writeFileSync(path.join(dir, name), file.buffer);
    return `/uploads/${name}`;
  }
  // Serverless fallback so uploads never crash: small data URL stored in MongoDB
  return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
}

module.exports = { upload, storeFile };
