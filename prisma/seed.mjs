import { createRequire } from "module";
import { fileURLToPath } from "url";
import path from "path";
import bcrypt from "bcryptjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const require = createRequire(import.meta.url);
const { PrismaClient } = require("../src/generated/prisma/client.ts");
