const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

// 1. Se a pasta dist não existir na host, compila o TypeScript automaticamente
const distPath = path.join(__dirname, "dist", "index.js");
if (!fs.existsSync(distPath)) {
  console.log("[SCORE RP] A preparar ficheiros e a compilar TypeScript na host...");
  try {
    execSync("npx prisma generate && npx tsc", { stdio: "inherit" });
  } catch (err) {
    console.error("[SCORE RP] Erro ao compilar na host:", err);
  }
}

// 2. Inicia o bot
require("./dist/index.js");