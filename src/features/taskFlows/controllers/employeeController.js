
const {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
} = require("../services/employeeService");

const getAll = async (req, res, next) => {
  try {
    const { workspaceId } = req.params;

    const employees = await getEmployees(workspaceId);

    return res.status(200).json({
      employees,
    });
  } catch (error) {
    return next(error);
  }
};

const getOne = async (req, res, next) => {
  try {
    const { workspaceId, employeeId } = req.params;

    const employee = await getEmployeeById(workspaceId, employeeId);

    return res.status(200).json({
      employee,
    });
  } catch (error) {
    return next(error);
  }
};

const create = async (req, res, next) => {
  try {
    const { workspaceId } = req.params;

    const employee = await createEmployee(workspaceId, req.body);

    return res.status(201).json({
      message: "Employee created successfully",
      employee,
    });
  } catch (error) {
    return next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const { workspaceId, employeeId } = req.params;

    const employee = await updateEmployee(
      workspaceId,
      employeeId,
      req.body
    );

    return res.status(200).json({
      message: "Employee updated successfully",
      employee,
    });
  } catch (error) {
    return next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    const { workspaceId, employeeId } = req.params;

    const result = await deleteEmployee(workspaceId, employeeId);

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAll,
  getOne,
  create,
  update,
  remove,
};
