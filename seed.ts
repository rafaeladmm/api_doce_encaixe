// import { PrismaClient } from "@prisma/client";
// import bcrypt from "bcrypt";

// const prisma = new PrismaClient();

// async function main() {
//   const senhaHash = bcrypt.hashSync("Admin@123", 12);
//   await prisma.admin.create({
//     data: {
//       nome: "Admin Inicial",
//       email: "admin@email.com",
//       senha: senhaHash,
//       nivel: 5
//     }
//   });
//   console.log("Admin inicial criado!");
// }

// main()
//   .catch(e => console.error(e))
//   .finally(() => prisma.$disconnect());
