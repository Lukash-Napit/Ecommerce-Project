"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const category_routes_1 = __importDefault(require("./routes/category.routes"));
const creator_routes_1 = __importDefault(require("./routes/creator.routes"));
const follow_routes_1 = __importDefault(require("./routes/follow.routes"));
const saved_routes_1 = __importDefault(require("./routes/saved.routes"));
const subscription_routes_1 = __importStar(require("./routes/subscription.routes"));
const creator_studio_routes_1 = __importDefault(require("./routes/creator-studio.routes"));
const shop_routes_1 = __importDefault(require("./routes/shop.routes"));
const notification_routes_1 = __importDefault(require("./routes/notification.routes"));
const report_routes_1 = __importDefault(require("./routes/report.routes"));
const admin_routes_1 = __importDefault(require("./routes/admin.routes"));
const db_1 = require("./prisma/db");
const feed_routes_1 = __importDefault(require("./routes/feed.routes"));
const upload_routes_1 = __importDefault(require("./routes/upload.routes"));
const cart_routes_1 = __importDefault(require("./routes/cart.routes"));
dotenv_1.default.config();
dotenv_1.default.config({ path: "backend/.env" });
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
});
app.use("/api/auth", auth_routes_1.default);
app.use("/api/categories", category_routes_1.default);
app.use("/api/creators", creator_routes_1.default);
app.use("/api/follows", follow_routes_1.default);
app.use("/api/saved-posts", saved_routes_1.default);
app.use("/api/subscriptions", subscription_routes_1.default);
app.use("/api/payments", subscription_routes_1.paymentRouter);
app.use("/api/creator", creator_studio_routes_1.default);
app.use("/api/shop", shop_routes_1.default);
app.use("/api/notifications", notification_routes_1.default);
app.use("/api/reports", report_routes_1.default);
app.use("/api/admin", admin_routes_1.default);
app.use("/api/feed", feed_routes_1.default);
app.use("/api/upload", upload_routes_1.default);
app.use("/api/cart", cart_routes_1.default);
app.use((err, _req, res, _next) => {
    console.error(err);
    const status = err?.status ?? 500;
    res.status(status).json({
        message: err?.message ?? "Internal server error",
    });
});
const PORT = Number(process.env.PORT ?? 5000);
async function start() {
    try {
        await (0, db_1.connectDb)();
        app.listen(PORT, () => {
            console.log(`CraftFund backend running on http://localhost:${PORT}`);
        });
    }
    catch (err) {
        console.error("Failed to connect to Supabase/Postgres:", err);
        process.exit(1);
    }
}
void start();
