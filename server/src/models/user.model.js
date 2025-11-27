import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  clerkId: { type: String, index: true, unique: true, sparse: true },
  name: String,
  email: { type: String, index: true },
  role: { type: String, enum: ["user","admin"], default: "user" },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.models.User || mongoose.model("User", UserSchema);