import { Request, Response } from "express"
import * as svc from "./user.svc"
import ApiError from "../../errors/ApiError"

export const create = async (req: Request, res: Response) => {
    try {
        const { email, pwd } = req.body

        if (!email || !pwd) return res.status(400).json({ message: "Отсутствуют почта или пароль"})
        if (!req.socket.remoteAddress) return res.status(400).json({ message: "Потеря соединения" })
        if (!req.headers["user-agent"]) return res.status(400).json({ message: "Отсутствует User-Agent"})

        const { accessToken, refreshToken, user } = await svc.create(email, pwd, req.socket.remoteAddress, req.headers["user-agent"])

        res.cookie("refreshToken", refreshToken, {
            maxAge: 7 * 24 * 60 * 60 * 1000,
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production"
        })

        res.cookie("accessToken", accessToken, {
            maxAge: 15 * 60 * 1000,
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production"
        })

        res.status(200).json({ user })
    } catch(e) {
        console.log(e)
        if (e instanceof ApiError) return res.status(e.status).json({ message: e.message })
        res.status(500).json({ message: "Неизвестная ошибка" })
    }
}


export const login = async (req: Request, res: Response) => {
    try {
        const { email, pwd } = req.body

        if (!email || !pwd) return res.status(400).json({ message: "Отсутсвует почта или пароль" })
        if (!req.socket.remoteAddress) return res.status(400).json({ message: "Потеря соединения" })
        if (!req.headers["user-agent"]) return res.status(400).json({ message: "Отсутствует User-Agent"})
        
        const { refreshToken, accessToken, user} = await svc.login(email, pwd, req.socket.remoteAddress, req.headers["user-agent"])

        res.cookie("refreshToken", refreshToken, {
            maxAge: 7 * 24 * 60 * 60 * 1000,
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production"
        })

        res.cookie("accessToken", accessToken, {
            maxAge: 15 * 60 * 1000,
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production"
        })

        res.status(200).json({ user })
    } catch(e) {
        console.log(e)
        if (e instanceof ApiError) return res.status(e.status).json({ message: e.message })
        res.status(500).json({ message: "Неизвестная ошибка" })
    }
}


export const me = async (req: Request, res: Response) => {
    try {
        const user = req.ctx.user
        if (user) return res.status(200).json({ user })
        res.status(401).json({ message: "Вы не авторизованы" })
    } catch(e) {
        console.log(e)
    }
}