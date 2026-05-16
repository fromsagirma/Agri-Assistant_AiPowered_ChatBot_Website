import jwt from "jsonwebtoken";

// ─── verifyToken ─────────────────────────────────────────────────────────────
// FIX: Improved error messages; handles missing/malformed Authorization header.
export const verifyToken = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Authentication required. Please sign in." });
  }

  const token = header.split(" ")[1];
  if (!token) {
    return res.status(401).json({ error: "Token missing. Please sign in again." });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, role }
    next();
  } catch (err) {
    const expired = err.name === "TokenExpiredError";
    return res.status(401).json({
      error: expired
        ? "Your session has expired. Please sign in again."
        : "Invalid token. Please sign in again.",
    });
  }
};

// ─── optionalToken ────────────────────────────────────────────────────────────
// FIX: New middleware — attaches user to req if a valid token is present, but
// does NOT block the request if no token is provided. Used for chat endpoints
// so both authenticated users (get history saved) and guests can use the chatbot.
export const optionalToken = (req, res, next) => {
  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) {
    const token = header.split(" ")[1];
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      // Token present but invalid — treat as guest (don't block)
      req.user = null;
    }
  }
  next();
};

// ─── requireAdmin ─────────────────────────────────────────────────────────────
export const requireAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: "Authentication required." });
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Admin access required." });
  }
  next();
};
