require('dotenv/config');
const { v2: cloudinary } = require('cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// PNG transparente de 1x1 px, solo para probar la subida real.
const onePixelPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);

const uploadStream = cloudinary.uploader.upload_stream(
  { folder: 'clanes/donaciones' },
  (error, result) => {
    if (error) {
      console.error('FALLÓ:', error);
      process.exit(1);
    }
    console.log('OK, URL real:', result.secure_url);
    process.exit(0);
  },
);
uploadStream.end(onePixelPng);
