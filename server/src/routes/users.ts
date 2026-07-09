import { Router } from "express";
import { z } from "zod";
import { requireAdmin, requireAuth } from "../auth/middleware";
import { countAdmins, createUser, deleteUser, findUserByUsername, listUsers } from "../auth/service";

export const usersRouter = Router();
usersRouter.use(requireAuth, requireAdmin);

usersRouter.get("/", (_req, res) => {
  res.json(listUsers());
});

const createSchema = z.object({
  username: z.string().min(3),
  password: z.string().min(6),
  role: z.enum(["admin", "user"]),
});

usersRouter.post("/", (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Datos inválidos: usuario (min 3), contraseña (min 6) y rol son requeridos." });
    return;
  }
  const { username, password, role } = parsed.data;
  if (findUserByUsername(username)) {
    res.status(409).json({ error: "Ya existe un usuario con ese nombre." });
    return;
  }
  const user = createUser(username, password, role);
  res.status(201).json(user);
});

usersRouter.delete("/:id", (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user!.id) {
    res.status(400).json({ error: "No podés eliminar tu propio usuario." });
    return;
  }
  const target = listUsers().find((u) => u.id === id);
  if (target?.role === "admin" && countAdmins() <= 1) {
    res.status(400).json({ error: "Debe quedar al menos un usuario administrador." });
    return;
  }
  deleteUser(id);
  res.json({ ok: true });
});
