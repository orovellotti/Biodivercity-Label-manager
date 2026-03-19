import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import projectsRouter from "./projects";
import referentialsRouter from "./referentials";
import evaluationsRouter from "./evaluations";
import documentsRouter from "./documents";
import commentsRouter from "./comments";
import notificationsRouter from "./notifications";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(projectsRouter);
router.use(referentialsRouter);
router.use(evaluationsRouter);
router.use(documentsRouter);
router.use(commentsRouter);
router.use(notificationsRouter);
router.use(dashboardRouter);

export default router;
