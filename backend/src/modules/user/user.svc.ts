import prisma from "../../libs/prisma";
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import ApiError from "../../errors/ApiError";

export const create = async (email: string, pwd: string, ip: string, userAgent: string) => {
    const salt = bcrypt.genSaltSync(10)
    pwd = bcrypt.hashSync(pwd, salt)

    const user = await prisma.user.create({ data: { email, password: pwd }})

    const refreshToken = jwt.sign(
        { userId: user.id }, 
        process.env.REFRESH_TOKEN_SECRET as any, 
        { expiresIn: "7d" }
    )

    const accessToken = jwt.sign(
        { userId: user.id },
        process.env.ACCESS_TOKEN_SECRET as any,
        { expiresIn: "15m" }
    )

    await prisma.session.create({ 
        data: { 
            refreshToken: refreshToken, 
            userId: user.id, 
            ip,
            userAgent,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        }
    })

    return { accessToken, refreshToken, user }
}

export const login = async (email: string, pwd: string, ip: string, userAgent: string) => {
    const user = await prisma.user.findUnique({ where: { email }})
    if (!user || user.deletedAt) throw new ApiError(404, "Пользователя не существует или он удален")

    const ok = bcrypt.compareSync(pwd, user.password)
    if (!ok) throw new ApiError(400, "Неверный пароль")

    const refreshToken = jwt.sign(
        { userId: user.id }, 
        process.env.REFRESH_TOKEN_SECRET as any, 
        { expiresIn: "7d" }
    )

    const accessToken = jwt.sign(
        { userId: user.id },
        process.env.ACCESS_TOKEN_SECRET as any,
        { expiresIn: "15m" }
    )

    await prisma.session.create({ 
        data: { 
            refreshToken: refreshToken, 
            userId: user.id, 
            ip,
            userAgent,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        }
    })

    return { accessToken, refreshToken, user }
}

export const access = async (refreshToken: string) => {
    let payload: any

    try {
        payload = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET as any)
    } catch(e) {
        throw new ApiError(400, "Не удалось декодировать токен")
    }
    
    const user = await prisma.user.findUnique({
        where: { id: payload.userId }
    })
    const session = await prisma.session.findFirst({
        where: { refreshToken }
    })

    if (!user || !user.deletedAt) throw new ApiError(404, "Пользователя не существует или он удален")
    if (!session || session.expiresAt < new Date()) throw new ApiError(400, "Сессия истекла или была удалена")

    const accessToken = jwt.sign(
        { userId: payload.userId },
        process.env.ACCESS_TOKEN_SECRET as any,
        { expiresIn: "15m" }
    )

    return { accessToken }
}