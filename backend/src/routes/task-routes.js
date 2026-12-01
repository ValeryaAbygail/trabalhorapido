import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import * as tasks from "../controllers/task-controller.js";

const router = Router();
router.use(authenticate);
router.get("/", tasks.list);
router.post("/", tasks.create);
router.get("/:id", tasks.get);
router.patch("/:id", tasks.update);
router.delete("/:id", tasks.remove);
export default router;
