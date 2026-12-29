"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const prisma_1 = require("../lib/prisma");
const helpers_1 = require("../lib/helpers");
const http_1 = require("../lib/http");
const auth_1 = require("../middlewares/auth");
const router = (0, express_1.Router)();
router.get("/products", (0, http_1.wrap)(async (_req, res) => {
    const products = await prisma_1.db.orm.public.Product.all();
    const creators = await prisma_1.db.orm.public.CreatorProfile.all();
    const creatorById = new Map(creators.map((c) => [c.id, c]));
    res.json(products.map((p) => {
        const c = creatorById.get(p.creatorId);
        return {
            id: p.id,
            title: p.title,
            type: p.type,
            price: p.price,
            imageUrl: p.imageUrl ?? "",
            creatorId: p.creatorId,
            creatorName: c?.displayName ?? "Creator",
        };
    }));
}));
router.post("/orders", auth_1.requireAuth, (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const { items } = req.body;
    if (!items?.length)
        throw new http_1.HttpError(400, "Cart is empty");
    const products = await prisma_1.db.orm.public.Product.all();
    const productById = new Map(products.map((p) => [p.id, p]));
    const resolved = items.map((item) => {
        const product = productById.get(item.productId);
        if (!product)
            throw new http_1.HttpError(404, "Product not found");
        const quantity = Math.max(1, Number(item.quantity) || 1);
        return {
            product,
            quantity,
            price: product.price * quantity,
        };
    });
    const total = (0, helpers_1.round2)(resolved.reduce((sum, item) => sum + item.price, 0));
    const order = await prisma_1.db.orm.public.Order.create({
        userId,
        total,
        status: "Processing",
    });
    for (const item of resolved) {
        await prisma_1.db.orm.public.OrderItem.create({
            orderId: order.id,
            productId: item.product.id,
            quantity: item.quantity,
            price: item.product.price,
        });
    }
    res.status(201).json({ orderId: order.id, total: order.total });
}));
router.get("/orders/me", auth_1.requireAuth, (0, http_1.wrap)(async (req, res) => {
    const userId = req.auth.userId;
    const orders = await prisma_1.db.orm.public.Order.where({ userId }).all();
    const orderItems = await prisma_1.db.orm.public.OrderItem.all();
    const products = await prisma_1.db.orm.public.Product.all();
    const creators = await prisma_1.db.orm.public.CreatorProfile.all();
    const productById = new Map(products.map((p) => [p.id, p]));
    const creatorById = new Map(creators.map((c) => [c.id, c]));
    res.json(orders
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map((o) => {
        const items = orderItems
            .filter((i) => i.orderId === o.id)
            .map((i) => {
            const product = productById.get(i.productId);
            const creator = product
                ? creatorById.get(product.creatorId)
                : null;
            return {
                id: i.id,
                productId: i.productId,
                title: product?.title ?? "Product",
                creatorName: creator?.displayName ?? "Creator",
                quantity: i.quantity,
                price: i.price,
            };
        });
        return {
            id: o.id,
            code: `#CF-${o.id.slice(-4).toUpperCase()}`,
            total: o.total,
            status: o.status,
            createdAt: (0, helpers_1.toISO)(o.createdAt),
            items,
        };
    }));
}));
exports.default = router;
