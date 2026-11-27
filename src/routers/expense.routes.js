import { Router } from "express";
import * as expenseController from "../controllers/expense.controller.js"
import middleWare from "../middleware/auth.middle.js"

const expenseRouter = Router()

expenseRouter.post('/expenses',middleWare,expenseController.addExpense)
expenseRouter.get('/expenses',middleWare,expenseController.getAllExpenses)
expenseRouter.get('/expenses/:id',middleWare,expenseController.getExpenseById)
expenseRouter.delete('/expenses/:id',middleWare,expenseController.deleteExpenseById)
expenseRouter.put('/expenses/:id',middleWare,expenseController.updateExpense)
expenseRouter.post('/add-income',middleWare,expenseController.addIncome)
expenseRouter.get('/stats',middleWare,expenseController.stats)
expenseRouter.get('/income',middleWare,expenseController.getAllIncome)

export default expenseRouter