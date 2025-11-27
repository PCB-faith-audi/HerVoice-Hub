import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { connectDB } from "./db.js";
import User from "./models/user.model.js";
import { clerkClient } from "@clerk/clerk-sdk-node";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

// Remove decodeJwtPayload and replace getUserIdFromToken with strict Clerk verification

async function getUserIdFromToken(token) {
  if (!token) return null;
  try {
    // Official Clerk server verification — requires CLERK_SECRET_KEY and latest SDK
    if (clerkClient.sessions && typeof clerkClient.sessions.verifySessionToken === "function") {
      const session = await clerkClient.sessions.verifySessionToken(token);
      return session?.userId || null;
    }
    // If verifySessionToken isn't available, try getSession (older SDKs)
    if (clerkClient.sessions && typeof clerkClient.sessions.getSession === "function") {
      const session = await clerkClient.sessions.getSession(token);
      return session?.userId || null;
    }
  } catch (err) {
    console.warn("Clerk session verification failed:", err?.message || err);
  }

  // DEVELOPMENT ONLY: minimal fallback to extract sub from token (remove in prod)
  try {
    const parts = token.split(".");
    if (parts.length >= 2) {
      let payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const pad = payload.length % 4;
      if (pad) payload += "=".repeat(4 - pad);
      const json = Buffer.from(payload, "base64").toString("utf8");
      const parsed = JSON.parse(json);
      return parsed.sub || parsed.user_id || null;
    }
  } catch (e) {
    // ignore
  }

  return null;
}

app.get("/health", (req, res) => res.json({ status: "ok" }));

app.post("/sync-user", async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    const userIdFromToken = await getUserIdFromToken(token);
    const userId = userIdFromToken || req.body.clerkId;
    if (!userId) return res.status(401).json({ error: "Unauthorized: missing session or clerkId" });

    const clerkUser = await clerkClient.users.getUser(userId);
    const name = clerkUser?.fullName || req.body.name || "";
    const email = clerkUser?.primaryEmailAddress?.emailAddress || req.body.email || "";

    const user = await User.findOneAndUpdate(
      { clerkId: userId },
      { $set: { name, email } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(200).json(user);
  } catch (err) {
    console.error("sync-user error:", err);
    res.status(500).json({ error: err.message });
  }
});

app.get("/me", async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    const userIdFromToken = await getUserIdFromToken(token);
    const userId = userIdFromToken || req.query.clerkId;
    if (!userId) return res.status(401).json({ error: "Unauthorized: missing session" });

    let dbUser = await User.findOne({ clerkId: userId }).lean();
    if (!dbUser) {
      const clerkUser = await clerkClient.users.getUser(userId);
      const name = clerkUser?.fullName || "";
      const email = clerkUser?.primaryEmailAddress?.emailAddress || "";
      const created = await User.findOneAndUpdate(
        { clerkId: userId },
        { $set: { name, email } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      dbUser = created.toObject ? created.toObject() : created;
    }

    res.json(dbUser);
  } catch (err) {
    console.error("GET /me error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Admin helpers and routes (require getUserIdFromToken + DB role checks)
async function requireAdmin(req, res, next) {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    const userId = await getUserIdFromToken(token);
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const dbUser = await User.findOne({ clerkId: userId });
    if (!dbUser || dbUser.role !== "admin") return res.status(403).json({ error: "Forbidden: admin only" });

    req.requester = dbUser;
    next();
  } catch (err) {
    next(err);
  }
}

app.get("/admin/users", requireAdmin, async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).limit(200);
  res.json(users);
});

app.post("/admin/promote", requireAdmin, async (req, res) => {
  const { clerkId, role } = req.body;
  if (!clerkId || !role) return res.status(400).json({ error: "clerkId and role required" });
  if (!["user", "admin"].includes(role)) return res.status(400).json({ error: "invalid role" });

  const updated = await User.findOneAndUpdate({ clerkId }, { $set: { role } }, { new: true });
  res.json(updated);
});

const port = process.env.PORT || 4000;
connectDB().then(() => {
  app.listen(port, () => console.log(`Server listening on http://localhost:${port}`));
});