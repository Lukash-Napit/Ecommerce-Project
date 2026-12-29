"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const prisma_1 = require("../lib/prisma");
const http_1 = require("../lib/http");
const router = (0, express_1.Router)();
router.get("/", (0, http_1.wrap)(async (_req, res) => {
    const categories = await prisma_1.db.orm.public.Category.all();
    res.json(categories
        .filter((c) => c.active)
        .sort((a, b) => a.name.localeCompare(b.name)));
}));
exports.default = router;
