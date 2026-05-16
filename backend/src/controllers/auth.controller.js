import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import axios from "axios";

const JWT_SECRET = process.env.JWT_SECRET;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

if (!JWT_SECRET) {
  console.error("❌ JWT_SECRET is missing in .env");
}

export const me = async (req, res) => {
  try {
    const userId = req.user?.id;
    console.log(`[Auth] GET /api/auth/me called for userId: ${userId}`);
    if (!userId) {
      console.warn("[Auth] No userId in request (unauthorized)");
      return res.status(401).json({ error: "Please sign in to continue." });
    }
    const user = await User.findById(userId).select("-password");
    if (!user) {
      console.warn(`[Auth] User not found in DB: ${userId}`);
      return res.status(404).json({ error: "Account not found. Please sign in again." });
    }
    console.log(`[Auth] User found: ${user.email}`);
    return res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("[Auth] Error in me controller:", err.message);
    return res.status(500).json({ error: "We couldn't load your account. Please sign in again." });
  }
};

export const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Please enter your email and password." });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: "An account with this email already exists. Please sign in or use Sign in with Google." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name || "",
      email,
      password: hashedPassword,
    });

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, {
      expiresIn: "7d",
    });

    return res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error("❌ Signup error:", err);
    return res.status(500).json({ error: "We couldn't create your account. Please try again." });
  }
};

export const signin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: "Email or password is incorrect. Please try again." });
    }
    if (!user.password) {
      return res.status(401).json({ error: "This account uses Google or Facebook. Please use Sign in with Google or Facebook." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: "Email or password is incorrect. Please try again." });
    }

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, {
      expiresIn: "7d",
    });

    return res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error("❌ Signin error:", err);
    return res.status(500).json({ error: "We couldn't sign you in. Please try again." });
  }
};

/**
 * Facebook sign-in: verify token with Graph API, then find-or-create by facebookId / email (same as Google).
 */
export const facebook = async (req, res) => {
  try {
    const { accessToken } = req.body;
    if (!accessToken) {
      return res.status(400).json({ error: "Facebook sign-in didn't complete. Please try again." });
    }

    const { data: fbProfile } = await axios.get(
      "https://graph.facebook.com/me",
      {
        params: {
          fields: "id,name,email",
          access_token: accessToken,
        },
        timeout: 10000,
      }
    ).catch((err) => {
      if (err.response?.status === 401 || err.response?.data?.error?.code === 190) {
        throw Object.assign(new Error("Invalid or expired Facebook token"), { status: 401 });
      }
      throw err;
    });

    const facebookId = fbProfile?.id;
    const name = fbProfile?.name || "";
    const email = fbProfile?.email || `${facebookId}@facebook.user`;

    let user = await User.findOne({ facebookId });
    if (user) {
      const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
      return res.json({
        token,
        user: { id: user._id, name: user.name, email: user.email, role: user.role },
      });
    }

    user = await User.findOne({ email });
    if (user) {
      user.facebookId = facebookId;
      if (name) user.name = name;
      await user.save();
      const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
      return res.json({
        token,
        user: { id: user._id, name: user.name, email: user.email, role: user.role },
      });
    }

    try {
      user = await User.create({ facebookId, name, email });
    } catch (createErr) {
      if (createErr.code === 11000) {
        user = await User.findOne({ email });
        if (user) {
          user.facebookId = facebookId;
          if (name) user.name = name;
          await user.save();
        }
      }
      if (!user) throw createErr;
    }
    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
    return res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    if (err.status === 401 || err.response?.status === 401) {
      return res.status(401).json({ error: "Facebook sign-in didn't complete. Please try again." });
    }
    console.error("❌ Facebook auth error:", err?.message || err);
    return res.status(500).json({ error: "We couldn't sign you in with Facebook. Please try again." });
  }
};
