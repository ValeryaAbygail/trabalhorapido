import jwt from "jsonwebtoken";
import { HttpError } from "../utils/http-error.js";

export function authenticate(req, _res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) return next(new HttpError(401, "Autenticação necessária."));
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new HttpError(401, "Token inválido ou expirado."));
  }
}
