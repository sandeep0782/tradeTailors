// routes/inventoryRoutes.ts
import express from "express";
import * as inventoryController from "../controllers/inventoryController";
import { authenticateUser } from "../middleware/authMiddleware";

const router = express.Router();

// Get all products (optional)
router.get("/", authenticateUser, inventoryController.getAllProducts);

// Get a single product and its variants
router.get("/:id", authenticateUser, inventoryController.getProductVariants);

// Update inventory for a product
router.patch("/:id", authenticateUser, inventoryController.updateInventory);

export default router;
