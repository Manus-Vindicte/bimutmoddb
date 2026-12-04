/**
 * Typed service entry point — die EINZIGE Importgrenze für Routen (D-002).
 * Routes importieren aus "@/services" niemals "@/fixtures".
 */
export * from "./store";
export * from "./catalog";
export * from "./people";
export * from "./community";
export * from "./workspace";
export * from "./account";
export * from "./studio";
export * from "./admin";
export * from "./vintage-moddb";
export * from "./search";
