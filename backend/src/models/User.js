import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, default: "" },
    email: { type: String, required: true, unique: true, index: true },
    password: { type: String, default: null }, // null for OAuth-only users
    googleId: { type: String, sparse: true, index: true },
    facebookId: { type: String, sparse: true, index: true },
    role: { type: String, default: "user" }, // "user" or "admin"
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
