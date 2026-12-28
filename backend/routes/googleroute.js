import express from "express";
import passport from "passport";
import { issue } from "../middleware/auth.js";
// import { googleCallbackHandler } from '../controllers/googleControl.js';

const router = express.Router();

router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
  }),
);

router.get(
  "/google/callback",
  passport.authenticate("google", { session: false }),
  (req, res) => {
    if (req.user.disabled) return res.sendStatus(403);
    res.redirect(process.env.CLIENT_URL + "/google-success#" + issue(req.user));
  },
);
export default router;
