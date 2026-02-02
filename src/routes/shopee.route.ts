import { Router } from "express";
import { getShopeeData } from "../services/shopee.service";

const router = Router();

router.get("/", getShopeeData);

export default router;