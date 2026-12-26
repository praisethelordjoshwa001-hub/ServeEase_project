import { Router } from "express";
import { body, validationResult } from "express-validator";
import { Service, Review, User } from "../models.js";
import { protect, allow } from "../middleware/auth.js";
const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const { q, category, area, page = 1, limit = 12 } = req.query;
    const filter = { active: true };
    if (category) filter.category = category;
    if (area) filter.serviceArea = new RegExp(String(area), "i");
    if (q) filter.$or = ["title", "description", "serviceArea"].map(k => ({ [k]: new RegExp(String(q), "i") }));
    const services = await Service.find(filter).populate("provider", "name approved").sort({ createdAt: -1 })
      .limit(Math.min(Number(limit), 50)).skip((Math.max(Number(page), 1) - 1) * Math.min(Number(limit), 50));
    const total = await Service.countDocuments(filter);
    res.json({ services, total, page: Number(page), pages: Math.ceil(total / Math.min(Number(limit), 50)) });
  } catch (e) { next(e); }
});
router.post("/", protect, allow("provider"), [
  body("title").trim().isLength({ min: 3, max: 100 }),
  body("category").isIn(["Electrical", "Plumbing", "Cleaning", "Appliance Repair"]),
  body("price").isFloat({ min: 0 }),
  body("serviceArea").trim().notEmpty()
], async (req, res, next) => {
  try {
    if (!req.user.approved) return res.status(403).json({ message: "Your provider account is awaiting admin approval." });
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const service = await Service.create({ ...req.body, provider: req.user.id });
    res.status(201).json({ service });
  } catch (e) { next(e); }
});
router.get("/mine", protect, allow("provider"), async (req, res, next) => {
  try { res.json({ services: await Service.find({ provider: req.user.id }).sort({ createdAt: -1 }) }); }
  catch (e) { next(e); }
});
router.get("/:id/reviews", async (req, res, next) => {
  try { res.json({ reviews: await Review.find({ provider: req.params.id }).populate("customer", "name").sort({ createdAt: -1 }) }); }
  catch (e) { next(e); }
});
export default router;
