const prisma = require("../../../config/prisma");

const normalizeWorkspaceSlug = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const isWorkspaceSlugAvailable = async (value) => {
  const slug = normalizeWorkspaceSlug(value);
  if (!slug) {
    return false;
  }

  const workspace = await prisma.workspace.findUnique({
    where: { slug },
  });
  return !workspace;
};

const createWorkspace = async (ownerId, name, requestedSlug) => {
  const normalizedName = String(name || "").trim();
  const slug = normalizeWorkspaceSlug(requestedSlug);

  if (!normalizedName) {
    const error = new Error("Workspace name is required");
    error.statusCode = 400;
    throw error;
  }
  if (!slug) {
    const error = new Error("A valid workspace slug is required");
    error.statusCode = 400;
    throw error;
  }

  if (!(await isWorkspaceSlugAvailable(slug))) {
    const error = new Error("Workspace slug is already taken");
    error.statusCode = 409;
    throw error;
  }

  try {
    return await prisma.workspace.create({
      data: { name: normalizedName, slug, ownerId },
    });
  } catch (error) {
    if (error.code === "P2002") {
      const conflict = new Error("Workspace slug is already taken");
      conflict.statusCode = 409;
      throw conflict;
    }
    throw error;
  }
};

module.exports = {
  normalizeWorkspaceSlug,
  isWorkspaceSlugAvailable,
  createWorkspace,
};
