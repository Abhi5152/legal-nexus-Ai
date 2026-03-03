import express from "express";
import cors from "cors";
import legalRoutes from "./routes/legal.routes.js";
import lawCodeRoutes from "./routes/lawCode.routes.js";
import caseRoutes from "./routes/case.routes.js";
import aiRoutes from "./routes/ai.routes.js";
import { errorMiddleware, notFoundHandler } from "./middlewares/error.middleware.js";

const app = express();

// CORS configuration
const corsOptions = {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get("/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API Routes
app.use("/api/legal", legalRoutes);
app.use("/api/legal", lawCodeRoutes);
app.use("/api/cases", caseRoutes);
app.use("/api/ai", aiRoutes);

// 404 handler
app.use(notFoundHandler);

// Error handling middleware (must be last)
app.use(errorMiddleware);

export default app;
