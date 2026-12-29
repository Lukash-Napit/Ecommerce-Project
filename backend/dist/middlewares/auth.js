"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireSupporter = exports.requireCreator = exports.requireAdmin = exports.requireAuth = void 0;
exports.readAuth = readAuth;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
function secret() {
    return process.env.JWT_SECRET ?? "change-me";
}
function readAuth(req) {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer "))
        return null;
    try {
        return jsonwebtoken_1.default.verify(header.slice(7), secret());
    }
    catch {
        return null;
    }
}
const requireAuth = (req, res, next) => {
    const auth = readAuth(req);
    if (!auth)
        return res.status(401).json({ message: "Missing or invalid token" });
    req.auth = auth;
    next();
};
exports.requireAuth = requireAuth;
const requireAdmin = (req, res, next) => {
    const auth = req.auth;
    if (!auth || auth.role !== "ADMIN") {
        return res.status(403).json({ message: "Admin access required" });
    }
    next();
};
exports.requireAdmin = requireAdmin;
const requireCreator = (req, res, next) => {
    const auth = req.auth;
    if (!auth || (auth.role !== "CREATOR" && auth.role !== "ADMIN")) {
        return res.status(403).json({ message: "Creator access required" });
    }
    next();
};
exports.requireCreator = requireCreator;
const requireSupporter = (req, res, next) => {
    const auth = req.auth;
    if (!auth || auth.role !== "SUPPORTER") {
        return res.status(403).json({ message: "Supporter access required" });
    }
    next();
};
exports.requireSupporter = requireSupporter;
