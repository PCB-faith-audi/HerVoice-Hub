import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

const uri = process.env.MONGODB_URI;

export async function connectDB() {
  if (!uri) {
    console.error("MONGODB_URI not set in server/.env — create the file and restart the server.");
    process.exit(1); // keep process exit (clean message) or remove to continue without DB
  }
  try {
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log("MongoDB connected");
  } catch (err) {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  }
}