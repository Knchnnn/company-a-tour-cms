// Demo staff accounts. Passwords come from SEED_PASSWORD (default is for local/demo use only).
export const PASSWORD = process.env.SEED_PASSWORD || "ChangeMe!2026";
export const STAFF = [
  { name: "Asha Menon", email: "admin@companya.test", role: "ADMIN" },
  { name: "Dev Nair", email: "editor@companya.test", role: "EDITOR" },
  { name: "Riya Thomas", email: "riya@companya.test", role: "CONSULTANT" },
  { name: "Arun Pillai", email: "arun@companya.test", role: "CONSULTANT" },
];
