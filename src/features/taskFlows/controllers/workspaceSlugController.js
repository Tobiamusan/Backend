const {
  normalizeWorkspaceSlug,
  isWorkspaceSlugAvailable,
  createWorkspace,
} = require("../services/workspaceSlugService");

const checkSlug = async (req, res, next) => {
  try {
    const slug = normalizeWorkspaceSlug(req.params.slug);
    const available = await isWorkspaceSlugAvailable(slug);
    return res.status(200).json({ slug, available });
  } catch (error) {
    return next(error);
  }
};

const create = async (req, res, next) => {
  try {
    const workspace = await createWorkspace(
      req.body.ownerId,
      req.body.name,
      req.body.slug
    );
    return res.status(201).json({
      message: "Workspace created successfully",
      workspace,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { checkSlug, create };
