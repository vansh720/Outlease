import multer from "multer";
import AppError from "../utils/AppError.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (req, file, callback) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype);
    callback(allowed ? null : new AppError(400, "Only JPG, PNG and WebP photos are allowed"), allowed);
  },
});

// The declared type is chosen by the sender, so check the first bytes of the file as well
const isImage = ({ buffer }) =>
  buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ||
  buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ||
  (buffer.toString("latin1", 0, 4) === "RIFF" && buffer.toString("latin1", 8, 12) === "WEBP");

export const checkImages = (req, res, next) => {
  const files = req.files ?? (req.file ? [req.file] : []);
  if (!files.every(isImage)) throw new AppError(400, "One of the files is not a valid photo");
  next();
};

export default upload;
