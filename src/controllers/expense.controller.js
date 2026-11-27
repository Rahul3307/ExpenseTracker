import config from "../database/config.js";
import expenseModel from "../models/expense.model.js";
import userModel from "../models/user.model.js";
import incomeModel from "../models/income.model.js";

export async function addExpense(req,res){
    const {title,amount,category,date,description} = req.body

    const expense = await expenseModel.create({
        user:req.user.username,
        title,
        amount,
        category,
        date,
        description
    })

    res.status(201).json({
        message:"Expense added",
        expense:{
            user:expense.user,
            tile:expense.title,
            amount:expense.amount,
            category:expense.category,
            date:expense.date,
            description:expense.description
        }
    })
}

export async function getAllExpenses(req,res){
    const user = req.user.username
    const {category,title} = req.query
    const filter = {}
    filter.user = user
    if(category){
        filter.category = category
    }
    if(title){
        filter.title = title
    }
    const expenses = await expenseModel.find(filter)
    // if filter is there then it finds according to the filter but if not then it finds all expenses of the user
    
    const Expenses = expenses.map(({_id,title,amount,category,date,description})=>({_id,title,amount,category,date,description}))
    // console.log(expenses)
    res.status(200).json({
        message:"Expenses fetched successfully",
        Expenses
    })
}

export async function getExpenseById(req,res){
    const expenseId = req.params.id
    const user = req.user.username

    const expense = await expenseModel.findOne({
        user:user,
        _id:expenseId
    })
    // console.log(user)
    // console.log(id)
    // console.log(expense)

    if(!expense){
        return res.status(404).json({
            message:"Expense not found"
        })
    }
    res.status(200).json({
        expense
    })
}

export async function deleteExpenseById(req,res){
    const expenseId = req.params.id
    const user = req.user.username

    const expenseDelete = await expenseModel.findOneAndDelete({
        user:user,
        _id:expenseId,
    })

    if(!expenseDelete){
        return res.status(404).json({
            message:"Expense not found"
        })
    }

    res.status(200).json({
        expenseDelete:{
            title:expenseDelete.title,
            amount:expenseDelete.amount,
            category:expenseDelete.category
        },
        message:"Expense deleted"
    })
}

export async function updateExpense(req,res){
    const expenseId = req.params.id
    const user = req.user.username
    const valueUpdate = req.body

    try{
        const expenseUpdate = await expenseModel.findOneAndUpdate({
            user:user,
            _id:expenseId
    },
        valueUpdate,
    {
        new:true,
        runValidators:true
    }
    )

    if(!expenseUpdate){
        return res.status(404).json({
        message:"Expense not found"
    })
    }

    res.status(200).json({
        expenseUpdate,
        message:"Expense updated successfully"
    })
    }
    catch(error){
        res.status(500).json({
            message:"Server error"
        })
    }
    


}

export async function addIncome(req,res){
    const {incomeAmount,date,description} = req.body

    const income = await incomeModel.create({
        user:req.user.username,
        income:incomeAmount,
        date,
        description
    })

    res.status(201).json({
        message:"Income added",
        income
    })

}

export async function stats(req,res){
    const income = await incomeModel.find({
        user:req.user.username
    })

    const incomeAmounts =  income.map(income=>income.income)
    let totalIncome=0
    for(const i in incomeAmounts){
        totalIncome = totalIncome+incomeAmounts[i]
    }
    // console.log(incomeAmounts)
    // console.log(totalIncome)

    const expenses = await expenseModel.find({
        user:req.user.username
    })
    // console.log(expenses)
    const expenseAmounts = expenses.map(expenses=>expenses.amount)
    let totalExpense = 0
    for(const i in expenseAmounts){
        totalExpense = totalExpense+expenseAmounts[i]
    }
    // console.log(expenseAmounts)
    // console.log(totalExpense)

    const balance = totalIncome-totalExpense

    res.status(200).json({
        TotalIncome:totalIncome,
        TotalExpenses:totalExpense,
        Balance:balance
    })
}

export async function getAllIncome(req,res){
    const user = req.user.username
    const income = await incomeModel.find({
        user:user,
    })
    res.status(200).json({
        message:"Income fetched successfully",
        income
    })
}