import type { NextFunction, Request, Response } from "express"
import type { JWTPayload } from "../types/auth"
import jwt from "jsonwebtoken"
import prisma from "../libs/prisma"
import { userInfo } from "node:os"

function verifyToken(token: string, secret: string): JWTPayload | null {
    if (!token) return null
    try {
        const d = jwt.verify(token, secret)
        if (typeof d === "string") return null
        return d as JWTPayload
    } catch(e) {
        return null
    }
}

export const checkAuth = async (req: Request, res: Response, next: NextFunction) => {
    const { accessToken, refreshToken } = req.cookies
    if (!refreshToken) return next()
    
    let data = verifyToken(accessToken, process.env.ACCESS_TOKEN_SECRET as any)
    if (!data) {
        const rData = verifyToken(refreshToken, process.env.REFRESH_TOKEN_SECRET as any)
        if (!rData) return next()

        const rToken = await prisma.session.findUnique({ where: { refreshToken } })
        if (!rToken || rToken.expiresAt < new Date()) return next()
        
        const accessToken = jwt.sign(
            { userId: rData.userId },
            process.env.ACCESS_TOKEN_SECRET as any,
            { expiresIn: "15m" }
        )
        
        res.cookie("accessToken", accessToken, {
            maxAge: 15 * 60 * 1000,
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production"
        })

        data = rData
    }

    req.ctx.auth = data
    next()
}

export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    if (!req.ctx.auth) return res.status(401).json({ message: "Вы не авторизованы" })
    next()
}

export const loadUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = req.ctx.auth?.userId
        if (!id) return res.status(401).json({ message: "Вы не авторизованы" })
        
        const user = await prisma.user.findUnique({ 
            where: { id },
            include: {
                roles: {
                    include: {
                        role: {
                            include: {
                                permissions: {
                                    include: {
                                        permission: true
                                    }
                                }
                            }
                        }
                    }
                }
            }
        })
        if (!user || user.deletedAt) return res.status(401).json({ message: "Пользователя не существует или он удален" })
        req.ctx.user = user
        next()
    } catch(e) {
        res.status(500).json({})
    }
}

export const requirePermission =
    (required: string | string[]) =>
    (req: Request, res: Response, next: NextFunction) => {
        const user = req.ctx.user
        if (!user) return res.status(401).json({ message: "Вы не авторизованы" })

        const perms = new Set<string>()

        for (const ur of user.roles) {
            for (const rp of ur.role.permissions) {
                perms.add(rp.permission.name)
            }
        }

        const needed = Array.isArray(required) ? required : [required]

        const ok = needed.some(p => perms.has(p))

        if (!ok) return res.status(403).json({ message: "Недостаточно прав" })

        next()
    }