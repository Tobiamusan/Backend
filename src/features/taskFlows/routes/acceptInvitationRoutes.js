
const express = require("express");

const {
  accept,
} = require("../controllers/acceptInvitationController");

const router = express.Router();

// Authentication is applied in server.js.
// Do not add workspace membership authorization here.
router.post("/", accept);

module.exports = router;
