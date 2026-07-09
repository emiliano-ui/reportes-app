import { Router } from "express";
import { z } from "zod";
import { cookieName, findUserByUsername, signToken, verifyPassword } from "../auth/service";
import { requireAuth } from "../auth/middleware";

export const authRouter = Router();

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

authRouter.post("/login", (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Usuario y contraseña son requeridos." });
    return;
  }
  const { username, password } = parsed.data;
  const user = findUserByUsername(username);
  if (!user || !verifyPassword(password, user.password_hash)) {
    res.status(401).json({ error: "Usuario o contraseña incorrectos." });
    return;
  }
  const token = signToken({ id: user.id, username: user.username, role: user.role });
  res.cookie(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 12 * 60 * 60 * 1000,
  });
  res.json({ id: user.id, username: user.username, role: user.role });
});

authRouter.post("/logout", (_req, res) => {
  res.clearCookie(cookieName);
  res.json({ ok: true });
});

authRouter.get("/me", requireAuth, (req, res) => {
  res.json(req.user);
});
