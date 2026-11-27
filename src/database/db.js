import mongoose from "mongoose"
import config from "./config.js"

async function connecetDb() {

    try{
        await mongoose.connect(config.MONGO_URI)
        console.log("Databse connected successfully")
    }
    catch(err){
        console.log("Database connecting error: ",err)
    }
    
}

export default connecetDb