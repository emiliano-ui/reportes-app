import { NextFunction, Request, Response } from "express";
import { AppUser, cookieName, verifyToken } from "./service";

declare global {
  namespace Express {
    interface Request {
      user?: AppUser;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.[cookieName];
  const user = token ? verifyToken(token) : null;
  if (!user) {
    res.status(401).json({ error: "No autenticado. Iniciá sesión de nuevo." });
    return;
  }
  req.user = user;
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== "admin") {
    res.status(403).json({ error: "Esta acción requiere permisos de administrador." });
    return;
  }
  next();
}
