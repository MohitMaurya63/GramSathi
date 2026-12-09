const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const auth = require('../middleware/auth');
const path = require('path');
const fs = require('fs');
const cloudinary = require('../config/cloudinary');
const rateLimit = require('express-rate-limit');

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // Limit each IP to 20 upload requests per 15 minutes
  message: { message: 'Too many upload requests from this IP, please try again after 15 minutes' }
});

// Support up to 5 images at a time
router.post('/', auth, uploadLimiter, upload.array('images', 5), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No images uploaded' });
    }
    
    const urls = req.files.map((file) => {
      if (file.path && /^https?:\/\//i.test(file.path)) {
        return file.path;
      }
      return `${req.protocol}://${req.get('host')}/uploads/${file.filename}`;
    });
    res.status(200).json({ urls });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete image from Cloudinary
router.delete('/', auth, async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ message: 'URL required' });
    
    if (url.includes('/uploads/')) {
      const filename = path.basename(url.split('?')[0]);
      const localPath = path.join(__dirname, '../../uploads', filename);
      if (fs.existsSync(localPath)) {
        fs.unlinkSync(localPath);
      }
      return res.status(200).json({ message: 'Image deleted from server' });
    }

    // Extract public_id from secure Cloudinary URL
    // e.g. https://res.cloudinary.com/demo/image/upload/v12345/gramsathi/sample.jpg
    const splitUrl = url.split('/');
    const publicIdWithExt = splitUrl[splitUrl.length - 1];
    const publicId = `gramsathi/${publicIdWithExt.split('.')[0]}`;
    
    await cloudinary.uploader.destroy(publicId);
    
    res.status(200).json({ message: 'Image deleted from server' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');

const isPlaceholder = (val) => !val || /^your_/i.test(String(val).trim());
const hasCloudinary =
  !isPlaceholder(process.env.CLOUDINARY_CLOUD_NAME) &&
  !isPlaceholder(process.env.CLOUDINARY_API_KEY) &&
  !isPlaceholder(process.env.CLOUDINARY_API_SECRET);

const docStorage = hasCloudinary
  ? new CloudinaryStorage({
      cloudinary,
      params: {
        folder: 'gramsathi_docs',
        resource_type: 'auto',
        allowedFormats: ['pdf'],
      },
    })
  : multer.diskStorage({
      destination: (_req, _file, cb) => {
        const dir = path.join(__dirname, '../../uploads');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
      },
      filename: (_req, file, cb) => {
        cb(null, `go-${Date.now()}-${Math.round(Math.random() * 1e6)}.pdf`);
      },
    });

const uploadDoc = multer({
  storage: docStorage,
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf' || /\.pdf$/i.test(file.originalname || '')) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.post('/document', auth, uploadLimiter, uploadDoc.single('document'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No PDF document uploaded' });
    const url = req.file.path && /^https?:\/\//i.test(req.file.path)
      ? req.file.path
      : `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
    res.status(200).json({ url, name: req.file.originalname || 'Circular.pdf' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
