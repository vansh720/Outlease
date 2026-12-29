import multer from "multer";

export const notFound = (req, res) => {
  res.status(404).json({ success: false, message: "Not found" });
};

const describe = (error) => {
  if (error instanceof multer.MulterError) {
    const messages = {
      LIMIT_FILE_SIZE: "Each photo must be under 5 MB",
      LIMIT_FILE_COUNT: "You can add at most 5 photos",
      LIMIT_UNEXPECTED_FILE: "You can add at most 5 photos",
    };
    return [400, messages[error.code] || "The upload could not be read"];
  }
  if (error.name === "ValidationError" || error.name === "CastError") return [400, "Some details are not valid"];
  if (error.code === 11000) return [409, "This already exists"];
  // AppError, and body-parser errors such as malformed JSON
  if (error.status >= 400 && error.status < 600) return [error.status, error.message];
  return [500, "Something went wrong. Please try again"];
};

// eslint-disable-next-line no-unused-vars -- Express recognises error handlers by their four arguments
export const errorHandler = (error, req, res, next) => {
  const [status, message] = describe(error);
  if (status >= 500) console.error(`${req.method} ${req.path}:`, error);
  res.status(status).json({ success: false, message });
};
