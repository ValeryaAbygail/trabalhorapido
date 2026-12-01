import "dotenv/config";
import { app } from "./app.js";
import { prisma } from "./config/prisma.js";

if (!process.env.DATABASE_URL || !process.env.JWT_SECRET) {
  throw new Error("Configure DATABASE_URL e JWT_SECRET no arquivo .env.");
}
const port = Number(process.env.PORT ?? 3000);
const server = app.listen(port, () => console.log(`StudyFlow API disponível na porta ${port}`));

async function shutdown() {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
