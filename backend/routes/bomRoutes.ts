import express from "express";
import { authenticateUser } from "../middleware/authMiddleware";
import * as BOMController from "../controllers/bomController";

const router = express.Router();

// Public Routes
router.get("/:id", BOMController.getBOM); // Get BOM for a product

router.get("/", BOMController.getAllBOMs); // Get all BOMs

// Private Routes
router.post("/:id", authenticateUser, BOMController.addOrUpdateBOM); // Add or update BOM

router.put("/:id", BOMController.updateBOM); // PUT to update BOM

export default router;
