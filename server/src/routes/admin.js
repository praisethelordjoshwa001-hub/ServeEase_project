import { Router } from "express";
import { User, Booking, Complaint } from "../models.js";
import { protect, allow } from "../middleware/auth.js";
const router = Router();
router.use(protect, allow("admin"));
router.get("/overview", async (_, res, next) => {
  try {
    const [users, providersPending, bookings, complaints] = await Promise.all([
      User.countDocuments(), User.countDocuments({ role: "provider", approved: false }),
      Booking.countDocuments(), Complaint.countDocuments({ status: { $ne: "Resolved" } })
    ]);
    res.json({ users, providersPending, bookings, openComplaints: complaints });
  } catch (e) { next(e); }
});
router.get("/providers", async (_, res, next) => {
  try { res.json({ providers: await User.find({ role: "provider" }).select("-passwordHash").sort({ createdAt: -1 }) }); }
  catch (e) { next(e); }
});
router.patch("/providers/:id/approve", async (req, res, next) => {
  try {
    const user = await User.findOneAndUpdate({ _id: req.params.id, role: "provider" }, { approved: Boolean(req.body.approved) }, { new: true }).select("-passwordHash");
    if (!user) return res.status(404).json({ message: "Provider not found." });
    res.json({ user });
  } catch (e) { next(e); }
});
router.get("/complaints", async (_, res, next) => {
  try { res.json({ complaints: await Complaint.find().populate("customer", "name email").populate("booking").sort({ createdAt: -1 }) }); }
  catch (e) { next(e); }
});
router.patch("/complaints/:id", async (req, res, next) => {
  try {
    const complaint = await Complaint.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true });
    if (!complaint) return res.status(404).json({ message: "Complaint not found." });
    res.json({ complaint });
  } catch (e) { next(e); }
});
router.get("/bookings", async (_, res, next) => {
  try { res.json({ bookings: await Booking.find().populate("customer provider service").sort({ createdAt: -1 }) }); }
  catch (e) { next(e); }
});
export default router;
