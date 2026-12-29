"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = exports.contract = void 0;
exports.connectDb = connectDb;
const dotenv_1 = __importDefault(require("dotenv"));
const runtime_1 = __importDefault(require("@prisma/orm-postgres/runtime"));
const static_1 = require("@prisma/orm-postgres/static");
const contract_json_1 = __importDefault(require("./contract.json"));
dotenv_1.default.config();
dotenv_1.default.config({ path: "backend/.env" });
exports.contract = (0, static_1.contractFromJson)(contract_json_1.default);
// Do NOT pass url here. We bind explicitly with connectDb().
exports.db = (0, runtime_1.default)({ contract: exports.contract });
let connected = false;
let connecting = null;
async function connectDb() {
    if (connected)
        return;
    if (!connecting) {
        const url = process.env["DATABASE_URL"];
        if (!url) {
            throw new Error("DATABASE_URL is missing. Create backend/.env and add your Supabase connection string.");
        }
        connecting = exports.db.connect({ url }).then(() => {
            connected = true;
        });
    }
    await connecting;
}
