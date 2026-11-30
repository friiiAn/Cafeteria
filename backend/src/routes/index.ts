import { Router } from "express";
import authRoutes from "./auth.routes.js";
import usuarioRoutes from "./usuario.routes.js";
import platilloRoutes from "./platillo.routes.js";
import menuRoutes from "./menu.routes.js";
import pedidoRoutes from "./pedido.routes.js";
import cajaRoutes from "./caja.routes.js";
import cocinaRoutes from "./cocina.routes.js";
import notificacionRoutes from "./notificacion.routes.js";
import { pool } from "../db/pool.js";

const router = Router();

router.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "ok" });
  } catch {
    res.status(503).json({ status: "error", database: "unavailable" });
  }
});

router.use("/auth", authRoutes);
router.use("/usuarios", usuarioRoutes);
router.use("/platillos", platilloRoutes);
router.use("/menu", menuRoutes);
router.use("/pedidos", pedidoRoutes);
router.use("/caja", cajaRoutes);
router.use("/cocina", cocinaRoutes);
router.use("/notificaciones", notificacionRoutes);

export default router;
