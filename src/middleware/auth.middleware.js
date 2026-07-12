import jwt from "jsonwebtoken";
import createHttpError from "http-errors";

const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.replace("Bearer ", "");

  if (!token) {
    throw createHttpError(401, "Authentication required");
  }

  try {
    const decode = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decode;
    next();
  } catch (error) {
    throw createHttpError(401, "Invalid or expired token");
  }
};

export default authenticate;
