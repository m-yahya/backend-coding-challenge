import { Router, Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { Workflow } from "../models/Workflow";
import { TaskStatus } from "../workers/taskRunner";
import { WorkflowStatus } from "../workflows/WorkflowFactory";

const router = Router();

const getWorkflowRepository = () => AppDataSource.getRepository(Workflow);

router.get(
  "/:id/status",
  async (req: Request, res: Response): Promise<void> => {
    try {
      const workflowRepository = getWorkflowRepository();
      const workflow = await workflowRepository.findOne({
        where: { workflowId: req.params.id },
        relations: ["tasks"],
      });

      if (!workflow) {
        res.status(404).json({ message: "Workflow not found" });
        return;
      }

      const tasks = workflow.tasks ?? [];
      const completedTasks = tasks.filter(
        (task) => task.status === TaskStatus.Completed
      ).length;

      res.json({
        workflowId: workflow.workflowId,
        status: workflow.status,
        completedTasks,
        totalTasks: tasks.length,
      });
    } catch (error) {
      console.error("Error fetching workflow status:", error);
      res.status(500).json({ message: "Failed to fetch workflow status" });
    }
  }
);

router.get(
  "/:id/results",
  async (req: Request, res: Response): Promise<void> => {
    try {
      const workflowRepository = getWorkflowRepository();
      const workflow = await workflowRepository.findOne({
        where: { workflowId: req.params.id },
      });

      if (!workflow) {
        res.status(404).json({ message: "Workflow ID does not exist" });
        return;
      }

      if (workflow.status !== WorkflowStatus.Completed) {
        res.status(400).json({ message: "Workflow is not yet completed" });
        return;
      }

      if (!workflow.finalResult) {
        res.status(404).json({ message: "Final results not available" });
        return;
      }

      let parsedFinalResult: unknown;
      try {
        parsedFinalResult = JSON.parse(workflow.finalResult);
      } catch (error) {
        parsedFinalResult = workflow.finalResult;
      }

      res.json({
        workflowId: workflow.workflowId,
        status: workflow.status,
        finalResult: parsedFinalResult,
      });
    } catch (error) {
      console.error("Error fetching workflow results:", error);
      res.status(500).json({ message: "Failed to fetch workflow results" });
    }
  }
);

export default router;
