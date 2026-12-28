import { Router } from "express";
import { db } from "../lib/prisma";
import { round2, toISO } from "../lib/helpers";
import { HttpError, wrap } from "../lib/http";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get(
  "/products",
  wrap(async (_req, res) => {
    const products = await db.orm.public.Product.all();
    const creators = await db.orm.public.CreatorProfile.all();
    const creatorById = new Map(creators.map((c: any) => [c.id, c]));

    res.json(
      products.map((p: any) => {
        const c: any = creatorById.get(p.creatorId);
        return {
          id: p.id,
          title: p.title,
          type: p.type,
          price: p.price,
          imageUrl: p.imageUrl ?? "",
          creatorId: p.creatorId,
          creatorName: c?.displayName ?? "Creator",
        };
      })
    );
  })
);

router.post(
  "/orders",
  requireAuth,
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const { items } = req.body as {
      items?: { productId: string; quantity: number }[];
    };

    if (!items?.length) throw new HttpError(400, "Cart is empty");

    const products = await db.orm.public.Product.all();
    const productById = new Map(products.map((p: any) => [p.id, p]));

    const resolved = items.map((item) => {
      const product: any = productById.get(item.productId);
      if (!product) throw new HttpError(404, "Product not found");
      const quantity = Math.max(1, Number(item.quantity) || 1);
      return {
        product,
        quantity,
        price: product.price * quantity,
      };
    });

    const total = round2(
      resolved.reduce((sum, item) => sum + item.price, 0)
    );

    const order = await db.orm.public.Order.create({
      userId,
      total,
      status: "Processing",
    });

    for (const item of resolved) {
      await db.orm.public.OrderItem.create({
        orderId: order.id,
        productId: item.product.id,
        quantity: item.quantity,
        price: item.product.price,
      });
    }

    res.status(201).json({ orderId: order.id, total: order.total });
  })
);

router.get(
  "/orders/me",
  requireAuth,
  wrap(async (req, res) => {
    const userId = (req as any).auth.userId;
    const orders = await db.orm.public.Order.where({ userId }).all();
    const orderItems = await db.orm.public.OrderItem.all();
    const products = await db.orm.public.Product.all();
    const creators = await db.orm.public.CreatorProfile.all();

    const productById = new Map(products.map((p: any) => [p.id, p]));
    const creatorById = new Map(creators.map((c: any) => [c.id, c]));

    res.json(
      orders
        .sort(
          (a: any, b: any) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .map((o: any) => {
          const items = orderItems
            .filter((i: any) => i.orderId === o.id)
            .map((i: any) => {
              const product: any = productById.get(i.productId);
              const creator: any = product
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
            createdAt: toISO(o.createdAt),
            items,
          };
        })
    );
  })
);

export default router;