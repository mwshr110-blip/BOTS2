// Vercel serverless function handler
import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "../server/routes";
import { serveStatic } from "../server/static";
import { createServer } from "http";

const app = express();

app.use(
  express.json({
    verify: (req, _res, buf) => {
      (req as any).rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false }));

// Create a dummy http server for registerRoutes (not used in serverless)
const httpServer = createServer(app);

// Initialize routes
let routesInitialized = false;

async function initializeRoutes() {
  if (routesInitialized) return;
  
  await registerRoutes(httpServer, app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
  });

  // Serve static files in production
  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  }
  
  routesInitialized = true;
}

// Initialize routes on module load
initializeRoutes().catch(console.error);

// Export Express app for Vercel
export default app;
