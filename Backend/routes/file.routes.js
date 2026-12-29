import { Router } from "express";
import upload from "../middleware/multer.js";
import { hanelImageUpload } from "../controller/file.controller.js";
import { authOrAdmin } from "../middleware/auth.js";

const fileRouter = Router()

fileRouter.post("/upload-image", authOrAdmin, upload.single("image"), hanelImageUpload)


export default fileRouter