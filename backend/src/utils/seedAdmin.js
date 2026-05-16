import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";

export const seedAdmin = async () => {
  try {
    const adminEmail = "admin@agroai.com";
    const existingAdmin = await User.findOne({ email: adminEmail });

    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash("Admin@123", 10);
      await User.create({
        name: "Admin User",
        email: adminEmail,
        password: hashedPassword,
        role: "admin",
      });
      console.log("✅ Default admin account created successfully.");
    } else {
      console.log("ℹ️ Default admin account already exists.");
    }
  } catch (error) {
    console.error("❌ Error seeding default admin account:", error);
  }
};
