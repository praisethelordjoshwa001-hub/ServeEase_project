export function errorHandler(err, req, res, next) {
  if (err.code === 11000) return res.status(409).json({ message: "That appointment slot is already taken." });
  if (err.name === "ValidationError") return res.status(400).json({ message: err.message });
  console.error(err);
  res.status(500).json({ message: "Something went wrong. Please try again." });
}
