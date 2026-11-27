import jwt from "jsonwebtoken"
import userModel from "../models/user.model.js"
import config from "../database/config.js"


async function authUser(req,res,next){
    const token = req.cookies.token

    if(!token){
        return res.status(401).json({
            message:"Unauthorized"
        })
    }

    try{
        const decoded = jwt.verify(token,config.JWT_SECRET)
        req.user = decoded
        // console.log(decoded)

        next()
    }
    catch(err){
        res.status(401).json({
            message:"Unauthorized"
        })
    }
}

export default authUser