import { PrismaClient } from "@prisma/client";

// Instância única (Singleton) do Prisma Client para evitar múltiplas conexões ao Neon
const prisma = new PrismaClient({
  log: ["warn", "error"],
});

export default prisma;