import { Router } from "express";
import { body, validationResult } from "express-validator";
import { Booking, Service, Review, Complaint } from "../models.js";
import { protect, allow } from "../middleware/auth.js";
const router = Router();
const slots = ["09:00-11:00", "11:00-13:00", "14:00-16:00", "16:00-18:00"];
const transitions = {
  Requested: ["Accepted", "Rejected", "Cancelled"],
  Accepted: ["In Progress", "Cancelled"],
  "In Progress": ["Completed"],
  Completed: [], Rejected: [], Cancelled: []
};
router.use(protect);

router.post("/", allow("customer"), [
  body("serviceId").isMongoId(), body("appointmentDate").isISO8601(),
  body("slot").isIn(slots), body("address").trim().isLength({ min: 5, max: 300 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const service = await Service.findOne({ _id: req.body.serviceId, active: true }).populate("provider");
    if (!service || !service.provider.approved) return res.status(404).json({ message: "Service is unavailable." });
    if (req.body.appointmentDate < new Date().toISOString().slice(0, 10)) return res.status(400).json({ message: "Choose a future date." });
    const booking = await Booking.create({
      customer: req.user.id, provider: service.provider.id, service: service.id,
      appointmentDate: req.body.appointmentDate, slot: req.body.slot, address: req.body.address,
      notes: req.body.notes || "", history: [{ status: "Requested", changedBy: req.user.id }]
    });
    res.status(201).json({ booking });
  } catch (e) { next(e); }
});
router.get("/mine", async (req, res, next) => {
  try {
    const filter = req.user.role === "customer" ? { customer: req.user.id } :
      req.user.role === "provider" ? { provider: req.user.id } : {};
    const bookings = await Booking.find(filter).populate("customer", "name phone").populate("provider", "name")
      .populate("service", "title category price").sort({ createdAt: -1 });
    res.json({ bookings });
  } catch (e) { next(e); }
});
router.patch("/:id/status", allow("provider", "customer"), async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: "Booking not found." });
    const isProvider = req.user.role === "provider" && String(booking.provider) === req.user.id;
    const isCustomer = req.user.role === "customer" && String(booking.customer) === req.user.id;
    if (!isProvider && !isCustomer) return res.status(403).json({ message: "Not your booking." });
    const nextStatus = req.body.status;
    const allowedForRole = isProvider ? ["Accepted", "Rejected", "In Progress", "Completed"] : ["Cancelled"];
    if (!allowedForRole.includes(nextStatus) || !transitions[booking.status]?.includes(nextStatus))
      return res.status(400).json({ message: `Cannot change ${booking.status} to ${nextStatus}.` });
    if (nextStatus === "Accepted") {
      booking.activeSlotKey = `${booking.provider}:${booking.appointmentDate}:${booking.slot}`;
    }
    if (["Rejected", "Cancelled", "Completed"].includes(nextStatus)) booking.activeSlotKey = undefined;
    booking.status = nextStatus;
    booking.history.push({ status: nextStatus, changedBy: req.user.id });
    await booking.save(); // unique sparse index prevents two accepted bookings taking the same slot
    res.json({ booking });
  } catch (e) { next(e); }
});
router.post("/:id/reviews", allow("customer"), async (req, res, next) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, customer: req.user.id, status: "Completed" });
    if (!booking) return res.status(400).json({ message: "Only your completed bookings can be reviewed." });
    const review = await Review.create({ booking: booking.id, customer: req.user.id, provider: booking.provider, rating: req.body.rating, comment: req.body.comment || "" });
    res.status(201).json({ review });
  } catch (e) { next(e); }
});
router.post("/:id/complaints", allow("customer"), async (req, res, next) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, customer: req.user.id });
    if (!booking) return res.status(404).json({ message: "Booking not found." });
    const complaint = await Complaint.create({ booking: booking.id, customer: req.user.id, message: req.body.message });
    res.status(201).json({ complaint });
  } catch (e) { next(e); }
});
export default router;
