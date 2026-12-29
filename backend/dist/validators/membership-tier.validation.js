"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateTierSchema = exports.createTierSchema = void 0;
const zod_1 = require("zod");
const tierName = zod_1.z.string().trim().min(1, "Tier name is required").max(80);
const tierDescription = zod_1.z
    .string()
    .trim()
    .max(1000, "Description must be at most 1000 characters")
    .nullable();
const tierPrice = zod_1.z
    .number()
    .finite("Price must be a finite number")
    .positive("Price must be greater than zero")
    .max(99_999_999.99, "Price is too large")
    .refine((price) => Math.abs(price * 100 - Math.round(price * 100)) < 1e-8, {
    message: "Price may have at most two decimal places",
});
const billingInterval = zod_1.z.enum(["MONTHLY"]);
const benefits = zod_1.z
    .array(zod_1.z.string().trim().min(1, "Benefits cannot be empty").max(200))
    .max(25, "A tier can have at most 25 benefits");
exports.createTierSchema = zod_1.z.object({
    body: zod_1.z
        .object({
        name: tierName,
        description: tierDescription.optional(),
        price: tierPrice,
        billingInterval: billingInterval.default("MONTHLY"),
        benefits,
    })
        .strict(),
});
exports.updateTierSchema = zod_1.z.object({
    body: zod_1.z
        .object({
        name: tierName.optional(),
        description: tierDescription.optional(),
        price: tierPrice.optional(),
        billingInterval: billingInterval.optional(),
        benefits: benefits.optional(),
        isActive: zod_1.z.boolean().optional(),
    })
        .strict()
        .refine((body) => Object.keys(body).length > 0, "Provide at least one field to update"),
});
