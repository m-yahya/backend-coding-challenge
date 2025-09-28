import { Job, JobContext } from "./Job";
import { Task } from "../models/Task";
import { AppDataSource } from "../data-source";

interface ReportTaskEntry {
  taskId: string;
  taskType: string;
  stepNumber: number;
  status: string;
  output: unknown | null;
}

interface WorkflowReport {
  workflowId: string;
  clientId: string;
  generatedAt: string;
  totalTasks: number;
  completedTasks: number;
  failedTasks: number;
  tasks: ReportTaskEntry[];
  summary: string;
}

export class ReportGenerationJob implements Job {
  async run(task: Task, _context?: JobContext): Promise<WorkflowReport> {
    if (!task.workflow) {
      throw new Error("Workflow must be loaded for report generation.");
    }

    const taskRepository = AppDataSource.getRepository(Task);
    const workflowId = task.workflow.workflowId;

    const allTasks = await taskRepository.find({
      where: { workflow: { workflowId } },
      order: { stepNumber: "ASC" },
    });

    const otherTasks = allTasks.filter((t) => t.taskId !== task.taskId);

    const reportTasks: ReportTaskEntry[] = otherTasks.map((current) => {
      let parsedOutput: unknown | null = null;
      if (current.output) {
        try {
          parsedOutput = JSON.parse(current.output);
        } catch {
          parsedOutput = current.output;
        }
      }

      return {
        taskId: current.taskId,
        taskType: current.taskType,
        stepNumber: current.stepNumber,
        status: current.status,
        output: parsedOutput,
      };
    });

    const completedTasksCount = reportTasks.filter(
      (entry) => entry.status === "completed"
    ).length;
    const failedTasksCount = reportTasks.filter(
      (entry) => entry.status === "failed"
    ).length;

    return {
      workflowId,
      clientId: task.workflow.clientId,
      generatedAt: new Date().toISOString(),
      totalTasks: reportTasks.length,
      completedTasks: completedTasksCount,
      failedTasks: failedTasksCount,
      tasks: reportTasks,
      summary: `${completedTasksCount} tasks completed, ${failedTasksCount} tasks failed`,
    };
  }
}
