import express from "express";
import helmet from "helmet";
import cors from "cors";
import healthRoutes from "./routes/health.js";
import { notFound, errorHandler } from "./middlewares/index.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json());

  app.use("/api/health", healthRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
