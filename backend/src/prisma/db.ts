import dotenv from "dotenv";
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import type { Contract } from "./contract.d.ts";
import contractJson from "./contract.json";

dotenv.config();
dotenv.config({ path: "backend/.env" });

export const contract = contractFromJson<Contract>(contractJson);

// Do NOT pass url here. We bind explicitly with connectDb().
export const db = postgres({ contract, verifyContract: false }); 

let connected = false;
let connecting: Promise<void> | null = null;

export async function connectDb(): Promise<void> {
  if (connected) return;

  if (!connecting) {
    const url = process.env["DATABASE_URL"];
    if (!url) {
      throw new Error(
        "DATABASE_URL is missing. Create backend/.env and add your Supabase connection string."
      );
    }

    connecting = db.connect({ url }).then(() => {
      connected = true;
    });
  }

  await connecting;
}
