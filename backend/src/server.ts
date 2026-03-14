import app from "./app/app.js"
import "dotenv/config"

const port = 5000
app.listen(port, (e) => {
	console.log("listen", e)
})