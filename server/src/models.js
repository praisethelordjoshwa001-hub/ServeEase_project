import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ["customer", "provider", "admin"], default: "customer" },
  phone: String,
  approved: { type: Boolean, default: false }
}, { timestamps: true });

const serviceSchema = new mongoose.Schema({
  provider: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  category: { type: String, required: true, enum: ["Electrical", "Plumbing", "Cleaning", "Appliance Repair"] },
  title: { type: String, required: true, trim: true },
  description: String,
  price: { type: Number, required: true, min: 0 },
  serviceArea: { type: String, required: true },
  active: { type: Boolean, default: true }
}, { timestamps: true });

const bookingSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  provider: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  service: { type: mongoose.Schema.Types.ObjectId, ref: "Service", required: true },
  appointmentDate: { type: String, required: true },
  slot: { type: String, required: true },
  address: { type: String, required: true },
  notes: String,
  status: { type: String, enum: ["Requested", "Accepted", "In Progress", "Completed", "Rejected", "Cancelled"], default: "Requested" },
  // Unique while a booking occupies a provider's slot; unset when the slot is released.
  activeSlotKey: { type: String, sparse: true, unique: true },
  history: [{ status: String, changedBy: mongoose.Schema.Types.ObjectId, at: { type: Date, default: Date.now }, note: String }]
}, { timestamps: true });

const reviewSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true, unique: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  provider: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, maxlength: 1000 }
}, { timestamps: true });

const complaintSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking" },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  message: { type: String, required: true, maxlength: 2000 },
  status: { type: String, enum: ["Open", "In Review", "Resolved"], default: "Open" }
}, { timestamps: true });

export const User = mongoose.model("User", userSchema);
export const Service = mongoose.model("Service", serviceSchema);
export const Booking = mongoose.model("Booking", bookingSchema);
export const Review = mongoose.model("Review", reviewSchema);
export const Complaint = mongoose.model("Complaint", complaintSchema);
