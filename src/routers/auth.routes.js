import { Router } from "express";
import * as authController from "../controllers/auth.controller.js"

const authRouter = Router()

authRouter.post('/register',authController.registerUser)
authRouter.post('/login',authController.loginUser)
authRouter.post('/logout',authController.logOutUser)

export default authRouter