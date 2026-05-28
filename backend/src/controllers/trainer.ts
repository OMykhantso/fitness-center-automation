import { Response } from "express";
import { prisma } from "../server";
import { AuthenticatedRequest } from "../types";

// ── GET /trainer/clients — List all trainer's clients
export const getTrainerClients = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const trainerId = req.userId!;

    const clients = await prisma.trainerClient.findMany({
      where: { trainerId, status: "ACTIVE" },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            membershipType: true,
            gymCheckIns: { take: 1, orderBy: { checkInTime: "desc" } },
            weightEntries: { take: 1, orderBy: { createdAt: "desc" } },
          },
        },
      },
      orderBy: { startDate: "desc" },
    });

    res.json({
      success: true,
      count: clients.length,
      data: clients,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to fetch clients" });
  }
};

// ── GET /trainer/available-clients — List users available to add
export const getAvailableClients = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const trainerId = req.userId!;

    const assignedRelations = await prisma.trainerClient.findMany({
      where: { trainerId, status: "ACTIVE" },
      select: { clientId: true },
    });

    const assignedClientIds = assignedRelations.map((r) => r.clientId);

    const users = await prisma.user.findMany({
      where: {
        role: "USER",
        id: {
          notIn: assignedClientIds.length ? assignedClientIds : undefined,
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        membershipType: true,
      },
      orderBy: { createdAt: "desc" },
    });

    res.json({ success: true, count: users.length, data: users });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to fetch available clients" });
  }
};

// ── GET /trainer/exercises — List exercises available for plans
export const getTrainerExercises = async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const exercises = await prisma.exercise.findMany({
      select: {
        id: true,
        name: true,
        description: true,
        muscleGroup: true,
        equipment: true,
        difficulty: true,
      },
      orderBy: { name: "asc" },
    });

    res.json({ success: true, count: exercises.length, data: exercises });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to fetch exercises" });
  }
};

// ── GET /trainer/classes — List classes assigned to trainer
export const getTrainerClasses = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const trainerId = req.userId!;

    const classes = await prisma.class.findMany({
      where: { trainerId },
      orderBy: [{ schedule: 'asc' }, { time: 'asc' }, { createdAt: 'desc' }],
    });

    res.json({ success: true, count: classes.length, data: classes });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to fetch trainer classes' });
  }
};

// ── POST /trainer/clients — Add client to trainer
export const addTrainerClient = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const trainerId = req.userId!;
    const { clientId, notes } = req.body;

    if (!clientId) {
      return res.status(400).json({ error: "clientId is required" });
    }

    // Check if client exists
    const client = await prisma.user.findUnique({ where: { id: clientId } });
    if (!client) {
      return res.status(404).json({ error: "Client not found" });
    }

    // Check if relation already exists
    const existing = await prisma.trainerClient.findUnique({
      where: { trainerId_clientId: { trainerId, clientId } },
    });

    if (existing) {
      if (existing.status === "ACTIVE") {
        return res.status(400).json({ error: "Client is already assigned to this trainer" });
      }
      // Reactivate if previously inactive
      const updated = await prisma.trainerClient.update({
        where: { id: existing.id },
        data: { status: "ACTIVE", endDate: null, startDate: new Date() },
        include: { client: true },
      });
      return res.json({ success: true, data: updated });
    }

    const relation = await prisma.trainerClient.create({
      data: {
        trainerId,
        clientId,
        notes,
      },
      include: { client: true },
    });

    res.status(201).json({ success: true, data: relation });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to add client" });
  }
};

// ── DELETE /trainer/clients/:clientId — Remove client
export const removeTrainerClient = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const trainerId = req.userId!;
    const { clientId } = req.params;

    const relation = await prisma.trainerClient.findUnique({
      where: { trainerId_clientId: { trainerId, clientId } },
    });

    if (!relation) {
      return res.status(404).json({ error: "Client not assigned to this trainer" });
    }

    await prisma.trainerClient.update({
      where: { id: relation.id },
      data: { status: "INACTIVE", endDate: new Date() },
    });

    res.json({ success: true, message: "Client removed" });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to remove client" });
  }
};

// ── POST /trainer/plans — Create workout plan for client
export const createTrainerPlan = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const trainerId = req.userId!;
    const { clientId, name, description, level, durationWeeks, goal, exercises } = req.body;

    if (!clientId || !name) {
      return res.status(400).json({ error: "clientId and name are required" });
    }

    // Verify trainer has this client
    const hasClient = await prisma.trainerClient.findUnique({
      where: { trainerId_clientId: { trainerId, clientId } },
    });

    if (!hasClient) {
      return res.status(403).json({ error: "You don't have access to this client" });
    }

    const plan = await prisma.trainerWorkoutPlan.create({
      data: {
        trainerId,
        clientId,
        name,
        description,
        level: level || "Beginner",
        durationWeeks: durationWeeks || 4,
        goal,
        isActive: true,
        exercises: exercises
          ? {
              createMany: {
                data: exercises.map((ex: any) => ({
                  exerciseId: ex.exerciseId,
                  sets: ex.sets || 3,
                  reps: ex.reps || 10,
                  weight: ex.weight,
                  duration: ex.duration,
                  restTime: ex.restTime,
                  day: ex.day || 1,
                  order: ex.order || 0,
                  notes: ex.notes,
                })),
              },
            }
          : undefined,
      },
      include: { exercises: { include: { exercise: true } } },
    });

    res.status(201).json({ success: true, data: plan });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to create plan" });
  }
};

// ── GET /trainer/plans/:clientId — Get plans for client
export const getTrainerPlans = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const trainerId = req.userId!;
    const { clientId } = req.params;

    // Verify access
    const hasClient = await prisma.trainerClient.findUnique({
      where: { trainerId_clientId: { trainerId, clientId } },
    });

    if (!hasClient) {
      return res.status(403).json({ error: "Access denied" });
    }

    const plans = await prisma.trainerWorkoutPlan.findMany({
      where: { trainerId, clientId },
      include: { exercises: { include: { exercise: true } } },
      orderBy: { createdAt: "desc" },
    });

    res.json({ success: true, data: plans });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to fetch plans" });
  }
};

// ── GET /trainer/plans/me — Get plans assigned to the current client
export const getMyTrainerPlans = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    const userRole = req.userRole;

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const where =
      userRole === "TRAINER" || userRole === "ADMIN"
        ? { trainerId: userId }
        : { clientId: userId };

    const plans = await prisma.trainerWorkoutPlan.findMany({
      where,
      include: {
        client: { select: { id: true, name: true, email: true } },
        trainer: { select: { id: true, name: true, email: true } },
        exercises: {
          include: { exercise: true },
          orderBy: [{ day: "asc" }, { order: "asc" }],
        },
      },
      orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
    });

    res.json(plans);
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to fetch your plans" });
  }
};

// ── PUT /trainer/plans/:planId — Update trainer plan
export const updateTrainerPlan = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const trainerId = req.userId!;
    const { planId } = req.params;
    const { name, description, level, durationWeeks, goal, isActive, exercises } = req.body;

    // Verify trainer owns this plan
    const plan = await prisma.trainerWorkoutPlan.findUnique({
      where: { id: planId },
      include: { exercises: true },
    });

    if (!plan || plan.trainerId !== trainerId) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Update plan
    const updatedPlan = await prisma.trainerWorkoutPlan.update({
      where: { id: planId },
      data: {
        name: name !== undefined ? name : plan.name,
        description: description !== undefined ? description : plan.description,
        level: level !== undefined ? level : plan.level,
        durationWeeks: durationWeeks !== undefined ? durationWeeks : plan.durationWeeks,
        goal: goal !== undefined ? goal : plan.goal,
        isActive: isActive !== undefined ? isActive : plan.isActive,
      },
      include: { exercises: { include: { exercise: true } } },
    });

    // Update exercises if provided
    if (exercises && Array.isArray(exercises)) {
      // Delete all existing exercises for this plan
      await prisma.trainerPlanExercise.deleteMany({
        where: { planId },
      });

      // Create new exercises
      if (exercises.length > 0) {
        await prisma.trainerPlanExercise.createMany({
          data: exercises.map((ex: any) => ({
            planId,
            exerciseId: ex.exerciseId,
            sets: ex.sets || 3,
            reps: ex.reps || 10,
            weight: ex.weight,
            duration: ex.duration,
            restTime: ex.restTime,
            day: ex.day || 1,
            order: ex.order || 0,
            notes: ex.notes,
          })),
        });
      }

      // Refetch with updated exercises
      const finalPlan = await prisma.trainerWorkoutPlan.findUnique({
        where: { id: planId },
        include: { exercises: { include: { exercise: true } } },
      });

      return res.json({ success: true, data: finalPlan });
    }

    res.json({ success: true, data: updatedPlan });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to update plan" });
  }
};

// ── DELETE /trainer/plans/:planId — Delete trainer plan
export const deleteTrainerPlan = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const trainerId = req.userId!;
    const { planId } = req.params;

    // Verify trainer owns this plan
    const plan = await prisma.trainerWorkoutPlan.findUnique({
      where: { id: planId },
    });

    if (!plan || plan.trainerId !== trainerId) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Delete exercises first (cascade)
    await prisma.trainerPlanExercise.deleteMany({
      where: { planId },
    });

    // Delete plan
    await prisma.trainerWorkoutPlan.delete({
      where: { id: planId },
    });

    res.json({ success: true, message: "Plan deleted successfully" });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to delete plan" });
  }
};

// ── POST /trainer/sessions — Create training session
export const createTrainingSession = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const trainerId = req.userId!;
    const { clientId, title, description, type, scheduledAt, duration, notes } = req.body;

    if (!clientId || !title || !scheduledAt) {
      return res.status(400).json({ error: "clientId, title, and scheduledAt are required" });
    }

    // Verify trainer has this client
    const hasClient = await prisma.trainerClient.findUnique({
      where: { trainerId_clientId: { trainerId, clientId } },
    });

    if (!hasClient) {
      return res.status(403).json({ error: "You don't have access to this client" });
    }

    const session = await prisma.trainingSession.create({
      data: {
        trainerId,
        clientId,
        title,
        description,
        type: type || "PERSONAL",
        scheduledAt: new Date(scheduledAt),
        duration,
        notes,
      },
    });

    res.status(201).json({ success: true, data: session });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to create session" });
  }
};

// ── GET /trainer/sessions — Get trainer's upcoming sessions
export const getTrainerSessions = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const trainerId = req.userId!;

    const sessions = await prisma.trainingSession.findMany({
      where: {
        trainerId,
        scheduledAt: { gte: new Date() },
      },
      include: {
        client: { select: { id: true, name: true, email: true } },
        attendances: true,
      },
      orderBy: { scheduledAt: "asc" },
    });

    res.json({ success: true, data: sessions });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to fetch sessions" });
  }
};

// ── POST /trainer/sessions/:sessionId/mark-attendance — Mark client attendance
export const markSessionAttendance = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const trainerId = req.userId;
    const { sessionId } = req.params;
    const { clientId, attended, notes } = req.body;

    // Verify session belongs to trainer
    const session = await prisma.trainingSession.findUnique({
      where: { id: sessionId },
    });

    if (!session || session.trainerId !== trainerId) {
      return res.status(403).json({ error: "Access denied" });
    }

    const attendance = await prisma.sessionAttendance.upsert({
      where: { sessionId_clientId: { sessionId, clientId } },
      create: {
        sessionId,
        clientId,
        attended: attended || false,
        checkInTime: attended ? new Date() : undefined,
        notes,
      },
      update: {
        attended: attended || false,
        checkInTime: attended ? new Date() : undefined,
        notes,
      },
    });

    res.json({ success: true, data: attendance });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to mark attendance" });
  }
};

// ── GET /trainer/stats — Trainer dashboard stats
export const getTrainerStats = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const trainerId = req.userId!;

    const totalClients = await prisma.trainerClient.count({
      where: { trainerId, status: "ACTIVE" },
    });

    const plannedSessions = await prisma.trainingSession.count({
      where: { trainerId, status: "SCHEDULED" },
    });

    const completedSessions = await prisma.trainingSession.count({
      where: { trainerId, status: "COMPLETED" },
    });

    const activePlans = await prisma.trainerWorkoutPlan.count({
      where: { trainerId, isActive: true },
    });

    res.json({
      success: true,
      data: {
        totalClients,
        plannedSessions,
        completedSessions,
        activePlans,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to fetch stats" });
  }
};

// ── GET /trainer/client-plans — Get plans created for a user by their trainer
export const getClientPlans = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const clientId = req.userId;

    if (!clientId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const plans = await prisma.trainerWorkoutPlan.findMany({
      where: { clientId },
      include: {
        trainer: { select: { id: true, name: true, email: true } },
        exercises: {
          include: { exercise: true },
          orderBy: [{ day: "asc" }, { order: "asc" }],
        },
      },
      orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
    });

    res.json(plans);
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to fetch your plans" });
  }
};
