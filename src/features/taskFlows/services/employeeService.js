
const prisma = require("../../../config/prisma");

const getEmployees = async (workspaceId) => {
  return prisma.employee.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "desc" },
  });
};

const getEmployeeById = async (workspaceId, employeeId) => {
  const employee = await prisma.employee.findFirst({
    where: {
      id: employeeId,
      workspaceId,
    },
  });

  if (!employee) {
    const error = new Error("Employee not found");
    error.statusCode = 404;
    throw error;
  }

  return employee;
};

const createEmployee = async (workspaceId, employeeData) => {
  const {
    employeeCode,
    fullName,
    department,
    jobTitle,
    workMode,
  } = employeeData;

  if (!workspaceId) {
    const error = new Error("Workspace ID is required");
    error.statusCode = 400;
    throw error;
  }

  if (!employeeCode || !fullName) {
    const error = new Error(
      "Employee code and full name are required"
    );
    error.statusCode = 400;
    throw error;
  }

  if (
    workMode &&
    !["REMOTE", "IN_OFFICE", "HYBRID"].includes(workMode)
  ) {
    const error = new Error("Invalid work mode");
    error.statusCode = 400;
    throw error;
  }

  return prisma.employee.create({
    data: {
      workspaceId,
      employeeCode: employeeCode.trim(),
      fullName: fullName.trim(),
      department,
      jobTitle,
      workMode: workMode || "HYBRID",
    },
  });
};

const updateEmployee = async (
  workspaceId,
  employeeId,
  employeeData
) => {
  await getEmployeeById(workspaceId, employeeId);

  const {
    employeeCode,
    fullName,
    department,
    jobTitle,
    workMode,
  } = employeeData;

  if (workMode && !["REMOTE", "IN_OFFICE", "HYBRID"].includes(workMode)) {
    const error = new Error("Invalid work mode");
    error.statusCode = 400;
    throw error;
  }

  if (employeeCode !== undefined && !employeeCode.trim()) {
    const error = new Error("Employee code cannot be empty");
    error.statusCode = 400;
    throw error;
  }

  if (fullName !== undefined && !fullName.trim()) {
    const error = new Error("Full name cannot be empty");
    error.statusCode = 400;
    throw error;
  }

  return prisma.employee.update({
    where: { id: employeeId },
    data: {
      ...(employeeCode !== undefined && {
        employeeCode: employeeCode.trim(),
      }),
      ...(fullName !== undefined && {
        fullName: fullName.trim(),
      }),
      ...(department !== undefined && { department }),
      ...(jobTitle !== undefined && { jobTitle }),
      ...(workMode !== undefined && { workMode }),
    },
  });
};

const deleteEmployee = async (workspaceId, employeeId) => {
  await getEmployeeById(workspaceId, employeeId);

  await prisma.employee.delete({
    where: { id: employeeId },
  });

  return {
    message: "Employee deleted successfully",
  };
};

module.exports = {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
};
