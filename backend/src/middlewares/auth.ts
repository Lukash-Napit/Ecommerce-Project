import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET ?? "change-me";

export interface AuthPayload {
  userId: string;
  role: "SUPPORTER" | "CREATOR" | "ADMIN";
}

export const requireAuth = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Missing token" });
  }

  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET) as AuthPayload;
    (req as any).auth = payload;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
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
  if (!auth || auth.role !== "CREATOR") {
    return res.status(403).json({ message: "Creator access required" });
  }
  next();
};
