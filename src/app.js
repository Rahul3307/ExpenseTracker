import express from "express"
import cookieParser from "cookie-parser"
import authRouter from "./routers/auth.routes.js"
import expenseRouter from "./routers/expense.routes.js"
import { fileURLToPath } from "url"
import { dirname, join } from "path"

// Resolve __dirname for ES Modules (not available by default in ESM)
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const app = express()

app.use(express.json())
app.use(cookieParser())

// Serve the frontend's static files (HTML, CSS, JS) from the /public folder
app.use(express.static(join(__dirname, '../public')))

app.use('/api/auth',authRouter)
app.use('/api',expenseRouter)


export default app