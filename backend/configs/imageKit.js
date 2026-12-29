import ImageKit, { toFile } from "@imagekit/nodejs";

const imagekit = new ImageKit({
  // The SDK throws without a key; a missing key should only break uploads
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY || "missing",
});

// Uploads an in-memory multer file and returns a resized webp URL
export const uploadImage = async (file, { folder, width }) => {
  const uploaded = await imagekit.files.upload({
    file: await toFile(file.buffer, file.originalname, { type: file.mimetype }),
    fileName: file.originalname,
    folder,
  });
  const endpoint = process.env.IMAGEKIT_URL_ENDPOINT.replace(/\/+$/, "");
  return `${endpoint}/tr:w-${width},f-webp${uploaded.filePath}`;
};

export default imagekit;
