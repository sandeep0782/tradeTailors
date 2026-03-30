import express from "express";
import { authenticateUser } from "../middleware/authMiddleware";
import * as productController from "../controllers/productController";
import { multerMiddleware } from "../config/cloudnaryConfig";

const router = express.Router();

// Public
router.get("/", productController.getAllProducts);
router.get("/slug/:slug", productController.getProductBySlug);

// Private
router.get("/:id", authenticateUser, productController.getProductById);
router.post(
  "/",
  authenticateUser,
  multerMiddleware, // ✅ Add this here
  productController.createProduct,
);
router.delete(
  "/seller/:productId",
  authenticateUser,
  productController.deleteProduct,
);
router.get(
  "/seller/:sellerId",
  authenticateUser,
  productController.getProductsBySeller,
);

router.patch(
  "/product/:productId",
  authenticateUser,
  multerMiddleware, // <-- required for FormData
  productController.editProduct,
);

router.patch(
  "/product/:productId",
  authenticateUser, // optional if only seller/admin can edit
  productController.editProduct,
);

router.put("/:id/toggle-publish", productController.togglePublish);

export default router;
