import express from "express"
import cors from "cors"
import cookie from "cookie-parser"
import userRouter from "../modules/user/user.router"
import regEvents from "../bootstrap/events"

const app = express()
regEvents()

app.use(express.json()) 
app.use(cors())
app.use(cookie())

app.use("/user", userRouter)


export default app;