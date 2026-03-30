import express from "express";
import { updateDispatchedQuantities } from "../controllers/dispatchController";
const router = express.Router();

router.post("/:id/update-dispatch", updateDispatchedQuantities);

export default router;
