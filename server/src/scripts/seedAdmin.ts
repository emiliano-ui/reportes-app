import readline from "node:readline/promises";
import "../db/appDb";
import { countAdmins, createUser, findUserByUsername } from "../auth/service";

async function main() {
  if (countAdmins() > 0) {
    console.log("Ya existe al menos un usuario administrador. No se creó ninguno nuevo.");
    return;
  }

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const username = (await rl.question("Usuario admin a crear: ")).trim();
  const password = (await rl.question("Contraseña: ")).trim();
  rl.close();

  if (!username || password.length < 6) {
    console.error("Usuario vacío o contraseña muy corta (mínimo 6 caracteres). Cancelado.");
    process.exit(1);
  }
  if (findUserByUsername(username)) {
    console.error("Ya existe un usuario con ese nombre.");
    process.exit(1);
  }

  createUser(username, password, "admin");
  console.log(`Usuario administrador "${username}" creado correctamente.`);
}

main();
