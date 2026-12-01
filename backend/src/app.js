import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth-routes.js";
import taskRoutes from "./routes/task-routes.js";
import { errorHandler } from "./middleware/error-handler.js";
import { HttpError } from "./utils/http-error.js";

export const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(",") ?? "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use((_req, _res, next) => next(new HttpError(404, "Rota não encontrada.")));
app.use(errorHandler);
