import { bus, safe } from "../../app/bus"
import ev from "../../app/events"

const regUserEvents = safe(() => {
    bus.on(ev.INCIDENT_CREATED, async (inc) => {

    })
})

export default regUserEvents