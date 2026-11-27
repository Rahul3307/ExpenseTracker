import mongoose from "mongoose"

const incomeSchema = new mongoose.Schema({
    user:{
        type:String,
        required:true,
    },
    income:{
        type:Number,
        required:true
    },
    date:{
        type:Date,
        default:Date.now
    },
    description:{
        type:String,
    }
})

const incomeModel = mongoose.model("income",incomeSchema)

export default incomeModel