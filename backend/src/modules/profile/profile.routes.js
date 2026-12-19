import { Router } from "express";
import { fetchProfile, patchProfile, setPassword } from "./profile.controller.js";

const router = Router();

router.get("/", fetchProfile);
router.patch("/", patchProfile);
router.post("/password", setPassword);

export default router;
