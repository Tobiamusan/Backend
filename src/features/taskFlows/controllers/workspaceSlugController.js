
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
    const ownerId = req.user?.id || req.user?.userId;

    if (!ownerId) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    const workspace = await createWorkspace(
      ownerId,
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
