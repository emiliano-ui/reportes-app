import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import "./db/appDb";
import { env } from "./env";
import { authRouter } from "./routes/auth";
import { reportsRouter } from "./routes/reports";
import { usersRouter } from "./routes/users";

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRouter);
app.use("/api/reports", reportsRouter);
app.use("/api/users", usersRouter);

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Error interno del servidor." });
});

app.listen(env.port, () => {
  console.log(`Servidor escuchando en http://localhost:${env.port}`);
});
