import mongoose from "mongoose";

const expenseSchema = new mongoose.Schema({
    user:{
        type:String,
        ref:"User",
        required:true
    },
    title:{
        type:String,
        required:true
    },
    amount:{
        type:Number,
        required:true,
    },
    category:{
        type:String,
        required:true,
    },
    date:{
        type: Date,
        default:Date.now
    },
    description:{
        type:String,
    }
})

const expenseModel = mongoose.model("expense",expenseSchema)

export default expenseModel