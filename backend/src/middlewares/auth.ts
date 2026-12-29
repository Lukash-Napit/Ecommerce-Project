import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

export interface AuthPayload {
  userId: string;
  role: "SUPPORTER" | "CREATOR" | "ADMIN";
}

function secret() {
  return process.env.JWT_SECRET ?? "change-me";
}

export function readAuth(req: Request): AuthPayload | null {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return null;

  try {
    return jwt.verify(header.slice(7), secret()) as AuthPayload;
  } catch {
    return null;
  }
}

export const requireAuth = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const auth = readAuth(req);
  if (!auth) return res.status(401).json({ message: "Missing or invalid token" });
  (req as any).auth = auth;
  next();
};

export const requireAdmin = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const auth = (req as any).auth as AuthPayload | undefined;
  if (!auth || auth.role !== "ADMIN") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
};

export const requireCreator = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const auth = (req as any).auth as AuthPayload | undefined;
  if (!auth || (auth.role !== "CREATOR" && auth.role !== "ADMIN")) {
    return res.status(403).json({ message: "Creator access required" });
  }
  next();
};

export const requireSupporter = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const auth = (req as any).auth as AuthPayload | undefined;
  if (!auth || auth.role !== "SUPPORTER") {
    return res.status(403).json({ message: "Supporter access required" });
  }
  next();
};
