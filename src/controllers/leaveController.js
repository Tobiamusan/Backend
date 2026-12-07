const prisma = require("../config/prisma");

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const wsId = (req) => req.auth?.workspaceId || req.workspaceId || req.user?.workspaceId;
const usrId = (req) => req.auth?.userId || req.user?.id || req.userId;

async function resolveEmployeeId(req, workspaceId, userId) {
  const directId = req.body?.employeeId || req.employee?.id || req.auth?.employeeId || req.user?.employeeId;
  if (directId) return directId;
  if (!workspaceId || !userId) return null;
  const employee = await prisma.employee.findFirst({ where: { workspaceId, userId }, select: { id: true } });
  return employee?.id || null;
}

function calculateNetLeaveDays(startDate, endDate, holidayDates) {
  let count = 0;
  const current = new Date(startDate);
  const end = new Date(endDate);
  const holidaySet = new Set(holidayDates.map((d) => new Date(d).toISOString().slice(0, 10)));

  while (current <= end) {
    const dayOfWeek = current.getUTCDay();
    const isoDate = current.toISOString().slice(0, 10);
    if (dayOfWeek !== 0 && dayOfWeek !== 6 && !holidaySet.has(isoDate)) {
      count++;
    }
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return count;
}

exports.requestLeave = wrap(async (req, res) => {
  const workspaceId = wsId(req);
  const employeeId = await resolveEmployeeId(req, workspaceId, usrId(req));
  if (!employeeId) return res.status(404).json({ success: false, message: "Employee profile not found" });

  const { startDate, endDate, reason } = req.body;
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return res.status(400).json({ success: false, message: "Invalid startDate or endDate" });
  }

  const endOfDay = new Date(end);
  endOfDay.setUTCHours(23, 59, 59, 999);

  const holidays = await prisma.holiday.findMany({
    where: { workspaceId, date: { gte: start, lte: endOfDay } },
  });

  const netDays = calculateNetLeaveDays(start, end, holidays.map((h) => h.date));

  const leave = await prisma.leaveRequest.create({
    data: {
      workspaceId,
      employeeId,
      startDate: start,
      endDate: end,
      days: netDays,
      reason: reason || null,
      status: "PENDING",
    },
  });

  res.status(201).json({ success: true, data: leave });
});

exports.getLeaveRequests = wrap(async (req, res) => {
  const leaves = await prisma.leaveRequest.findMany({
    where: { workspaceId: wsId(req) },
    include: { employee: true },
    orderBy: { createdAt: "desc" },
  });
  res.json({ success: true, data: leaves });
});

exports.decideLeave = wrap(async (req, res) => {
  const workspaceId = wsId(req);
  const status = String(req.body.status || "").toUpperCase();

  const existing = await prisma.leaveRequest.findFirst({
    where: { id: req.params.id, workspaceId },
  });
  if (!existing) return res.status(404).json({ success: false, message: "Leave request not found" });

  const shouldDeduct = status === "APPROVED" && existing.status !== "APPROVED";

  const [updated] = await prisma.$transaction([
    prisma.leaveRequest.update({
      where: { id: existing.id },
      data: { status },
    }),
    ...(shouldDeduct
      ? [
          prisma.employee.update({
            where: { id: existing.employeeId },
            data: { leaveBalance: { decrement: existing.days } },
          }),
        ]
      : []),
  ]);

  res.json({ success: true, data: updated });
});