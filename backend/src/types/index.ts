import { Request } from 'express';

export interface AuthenticatedRequest extends Request {
  userId?: string;
  userRole?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  name: string;
  password: string;
  phone?: string;
  membershipType?: string;
}

export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
}

export interface QRCheckInRequest {
  qrCode: string;
}

export interface GymCheckInStats {
  visits: number;
  completedVisits: number;
  totalMinutes: number;
  averageDuration: number;
}

export interface UserStats {
  week: GymCheckInStats;
  month: GymCheckInStats;
  total: GymCheckInStats;
  activeCheckIn: any | null;
}

