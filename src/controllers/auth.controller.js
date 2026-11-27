import jwt from "jsonwebtoken"
import bcrypt from "bcrypt"
import config from "../database/config.js"
import userModel from "../models/user.model.js"


export async function registerUser(req,res){
    const {username,email,password} = req.body

    const userAlreadyExists = await userModel.findOne({
        $or:[
            {username},
            {email}
        ]
    })

    if(userAlreadyExists){
        return res.status(409).json({
            message:"User already registerd"
        })
    }

    const hashPassword = await bcrypt.hash(password,10)

    const user = await userModel.create({
        username,
        email,
        password:hashPassword
    })

    const token = jwt.sign({
        userId:user._id,
        username:user.username
    },config.JWT_SECRET)

    res.cookie("token",token)

    res.status(201).json({
        message:"User registered successfully",
        user:{
            username:user.username,
            email:user.email,

        }
    })
}

export async function loginUser(req,res){
    const {username,email,password }= req.body

    const user = await userModel.findOne({
        $or:[
            {username},
            {email}
        ]
    })

    if(!user){
        return res.status(401).json({
            message:"Invalid credentials"
        })
    }

    const validPassword = await bcrypt.compare(password,user.password)

    if(!validPassword){
        return res.status(401).json({
            message:"Invalid credentials"
        })
    }

    const token = jwt.sign({
        userId:user._id,
        username:user.username,
    },config.JWT_SECRET)

    res.cookie("token",token)

    res.status(200).json({
        message:"user loggedIn successfully",
        user:{
            username:user.username
        }
    })
}

export async function logOutUser(req,res){
    res.clearCookie("token")
    res.status(200).json({
        message:"User loggedOut successfully"
    })
}