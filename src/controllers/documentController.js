const prisma = require("../config/prisma");
const { uploadFile, getFileDownloadUrl } = require("../config/storage");

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const wsId = (req) => req.auth?.workspaceId || req.workspaceId || req.user?.workspaceId;

exports.uploadDocument = wrap(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "No file uploaded" });
  }

  const workspaceId = wsId(req);
  const employeeId = req.body.employeeId || req.employee?.id || null;

  const fileKey = await uploadFile({
    workspaceId,
    originalName: req.file.originalname,
    buffer: req.file.buffer,
    mimeType: req.file.mimetype,
  });

  const document = await prisma.document.create({
    data: {
      workspaceId,
      ...(employeeId && { employeeId }),
      title: req.body.title || req.file.originalname,
      fileKey,
      mimeType: req.file.mimetype,
    },
  });

  res.status(201).json({ success: true, data: document });
});

exports.getDocuments = wrap(async (req, res) => {
  const documents = await prisma.document.findMany({
    where: { workspaceId: wsId(req) },
    orderBy: { createdAt: "desc" },
  });
  res.json({ success: true, data: documents });
});

exports.getDocumentDownloadUrl = wrap(async (req, res) => {
  const doc = await prisma.document.findFirst({
    where: { id: req.params.id, workspaceId: wsId(req) },
  });

  if (!doc) {
    return res.status(404).json({ success: false, message: "Document not found" });
  }

  const url = await getFileDownloadUrl(doc.fileKey);
  res.json({ success: true, url });
});