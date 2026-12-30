import dotenv from "dotenv";
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import type { Contract } from "./contract.d.ts";
import contractJson from "./contract.json";

dotenv.config();

export const contract = contractFromJson<Contract>(contractJson);

// Do NOT pass url here. We bind explicitly with connectDb().
// (verifyContract removed — not a valid Prisma 8 option; it caused the TS error.)
export const db = postgres({ contract });

let connected = false;
let connecting: Promise<void> | null = null;

export async function connectDb(): Promise<void> {
  if (connected) return;

  if (!connecting) {
    const url = process.env["DATABASE_URL"];
    if (!url) {
      throw new Error(
        "DATABASE_URL is missing. Set it in Vercel environment variables."
      );
    }

    connecting = db.connect({ url }).then(() => {
      connected = true;
    });
  }

  await connecting;
}