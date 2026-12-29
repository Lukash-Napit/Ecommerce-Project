"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectDb = exports.db = void 0;
var db_1 = require("../prisma/db");
Object.defineProperty(exports, "db", { enumerable: true, get: function () { return db_1.db; } });
Object.defineProperty(exports, "connectDb", { enumerable: true, get: function () { return db_1.connectDb; } });
