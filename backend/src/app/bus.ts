import { EventEmitter } from "node:events"

export const bus = new EventEmitter()
export const safe = (fn: Function) => async (...a: any[]) => {
    try {
        await fn(...a)
    } catch (e) {
        console.error(e)
    }
}

