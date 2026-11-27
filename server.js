import connectDb from "./src/database/db.js"
import app from "./src/app.js"

connectDb()

app.listen(3000,()=>{
    console.log("Servering running on port 3000")
})