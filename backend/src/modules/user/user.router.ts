import { Router } from "express"
import * as ctrl from "./user.ctrl"
import { checkAuth, loadUser, requirePermission } from "../../middlewares/auth"

const r = Router()

r.post("/", checkAuth, loadUser, requirePermission("user:create"), ctrl.create)

r.post("/login", ctrl.login)

r.get("/me", checkAuth, loadUser, ctrl.me)

export default r