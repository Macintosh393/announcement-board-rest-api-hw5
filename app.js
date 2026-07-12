import express from "express";

import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import { pinoHttp } from "pino-http";
import logger from "./src/logger.js";

import swaggerUi from "swagger-ui-express";
import swaggerJsdoc from "swagger-jsdoc";
import cookieParser from "cookie-parser";
import { errors as celebrateErrors } from "celebrate";
import createHttpError from "http-errors";

import announcementsRouter from "./src/routes/announcements.routes.js";
import authRouter from "./src/routes/auth.routes.js";
import { error } from "node:console";

const app = express();

app.use(pinoHttp({ logger }));

// CORS configuration
const allowedOrigins =
  process.env.ALLOWED_ORIGINS?.split(",").map((origin) =>
    origin.trim().replace(/[<>]/g, ""),
  ) || [];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or same-origin requests)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(createHttpError(400, "CORS: Origin not allowed"));
      }
    },
    credentials: true,
  }),
);

// Helmet configuration
app.use(
  helmet({
    contentSecurityPolicy: false,
  }),
);

// Swagger configuration
const swaggerOptions = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "REST API",
      version: "1.0.0",
      description: "REST API documentation",
    },
    servers: [
      {
        url: "http://localhost:3000",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
  },
  apis: ["./src/routes/*.js"],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

// Rate limiter configuration
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "Too many requests, please try again later",
  },
});

app.use(cookieParser());

app.use(express.json());

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use("/announcements", announcementsRouter);

app.use("/api/auth", authLimiter, authRouter);

// 404 Not Found handler - must be after all routes
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Celebrate validation errors handler
app.use(celebrateErrors());

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err);

  // JSON parsing errors (invalid JSON format)
  if (err.type === "entity.parse.failed" && err.status === 400) {
    return res.status(400).json({
      statusCode: 400,
      error: "Bad Request",
      message: "Invalid JSON",
      validation: {
        body: {
          source: "body",
          keys: [],
          message: "Invalid JSON format in request body",
        },
      },
    });
  }

  // http-errors
  if (err.status && err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }

  if (err.code === "P2025") {
    return res.status(404).json({ error: "Resource not found" });
  }

  if (err.code === "P2002") {
    return res.status(409).json({ error: "Unique constraint violation" });
  }

  if (err.code === "P2003") {
    return res.status(400).json({ error: "Foreign key constraint failed" });
  }

  res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`API docs: http://localhost:${PORT}/api-docs`);
});
