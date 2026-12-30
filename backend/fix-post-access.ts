import "dotenv/config";
import pg from "pg";
async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL missing");
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  await c.query(`
    ALTER TABLE "Post" ALTER COLUMN "access" DROP DEFAULT;
    ALTER TABLE "Post" ALTER COLUMN "access" TYPE TEXT USING "access"::text;
    ALTER TABLE "Post" ALTER COLUMN "access" SET DEFAULT 'Everyone';
  `);
  console.log("✅ Post.access is now TEXT (dynamic tier names allowed)");
  await c.end();
}
main().catch((e) => { console.error(e); process.exit(1); });