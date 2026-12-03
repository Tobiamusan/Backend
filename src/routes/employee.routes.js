
import express from "express";
import { prisma } from "../lib/prisma.js";

const router = express.Router();

// Get all employees
router.get("/", async (req, res) => {
try {
const employees = await prisma.employee.findMany({
orderBy: {
createdAt: "desc",
},
});

return res.status(200).json({
message: "Employees retrieved successfully",
total: employees.length,
employees,
});
} catch (error) {
console.error(error);

return res.status(500).json({
message: "Failed to retrieve employees",
});
}
});

// Get one employee by ID
router.get("/:id", async (req, res) => {
try {
const employee = await prisma.employee.findUnique({
where: {
id: req.params.id,
},
});

if (!employee) {
return res.status(404).json({
message: "Employee not found",
});
}

return res.status(200).json({
message: "Employee retrieved successfully",
employee,
});
} catch (error) {
console.error(error);

return res.status(500).json({
message: "Failed to retrieve employee",
});
}
});

export default router;