import express from "express";
import { authenticateUser } from "../middleware/authMiddleware";
import * as ConstingController from "../controllers/costingController";
const router = express.Router();

// Public Routes
router.get("/", ConstingController.getAllCosting);

// Private Routes

router.put("/:id", authenticateUser, ConstingController.updateCosting);

export default router;
