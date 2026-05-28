import express from "express";
import { authenticateToken } from "../middleware/auth";
import {
  getTrainerClients,
  getAvailableClients,
  getTrainerExercises,
  getTrainerClasses,
  addTrainerClient,
  removeTrainerClient,
  createTrainerPlan,
  getTrainerPlans,
  getMyTrainerPlans,
  updateTrainerPlan,
  deleteTrainerPlan,
  createTrainingSession,
  getTrainerSessions,
  markSessionAttendance,
  getTrainerStats,
  getClientPlans,
} from "../controllers/trainer";

const router = express.Router();

// Middleware: Check if user is trainer
const isTrainer = (req: any, res: any, next: any) => {
  if (req.userRole !== "TRAINER" && req.userRole !== "ADMIN") {
    return res.status(403).json({ error: "Only trainers can access this" });
  }
  next();
};

// ── CLIENT MANAGEMENT ──
router.get("/clients", authenticateToken, isTrainer, getTrainerClients);
router.get("/available-clients", authenticateToken, isTrainer, getAvailableClients);
router.get("/exercises", authenticateToken, isTrainer, getTrainerExercises);
router.get("/classes", authenticateToken, isTrainer, getTrainerClasses);
router.post("/clients", authenticateToken, isTrainer, addTrainerClient);
router.delete("/clients/:clientId", authenticateToken, isTrainer, removeTrainerClient);

// ── WORKOUT PLANS ──
router.post("/plans", authenticateToken, isTrainer, createTrainerPlan);
router.get("/plans/me", authenticateToken, getMyTrainerPlans);
router.get("/my-plans", authenticateToken, getMyTrainerPlans); // alias for mobile
router.get("/client-plans", authenticateToken, getClientPlans); // for users to get their plans
router.get("/plans/:clientId", authenticateToken, isTrainer, getTrainerPlans);
router.put("/plans/:planId", authenticateToken, isTrainer, updateTrainerPlan);
router.delete("/plans/:planId", authenticateToken, isTrainer, deleteTrainerPlan);

// ── TRAINING SESSIONS ──
router.post("/sessions", authenticateToken, isTrainer, createTrainingSession);
router.get("/sessions", authenticateToken, isTrainer, getTrainerSessions);
router.post("/sessions/:sessionId/attendance", authenticateToken, isTrainer, markSessionAttendance);

// ── DASHBOARD ──
router.get("/stats", authenticateToken, isTrainer, getTrainerStats);

export default router;
