"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middlewares/auth");
const http_1 = require("../lib/http");
const router = (0, express_1.Router)();
// POST /api/cart/checkout
router.post("/checkout", auth_1.requireAuth, (0, http_1.wrap)(async (req, res) => {
    throw new http_1.HttpError(410, "Cart membership checkout is disabled. Use /api/payments/initialize for each tier.");
}));
exports.default = router;
