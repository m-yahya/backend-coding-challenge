import { Repository } from 'typeorm';
import { Task } from '../models/Task';
import { getJobForTaskType } from '../jobs/JobFactory';
import {WorkflowStatus} from "../workflows/WorkflowFactory";
import {Workflow} from "../models/Workflow";
import {Result} from "../models/Result";
import { JobContext } from '../jobs/Job';

export enum TaskStatus {
    Queued = 'queued',
    InProgress = 'in_progress',
    Completed = 'completed',
    Failed = 'failed'
}

export class TaskRunner {
    constructor(
        private taskRepository: Repository<Task>,
    ) {}

    /**
     * Runs the appropriate job based on the task's type, managing the task's status.
     * @param task - The task entity that determines which job to run.
     * @throws If the job fails, it rethrows the error.
     */
    async run(task: Task): Promise<void> {
        task.status = TaskStatus.InProgress;
        task.progress = 'starting job...';
        await this.taskRepository.save(task);
        const job = getJobForTaskType(task.taskType);

        try {
            console.log(`Starting job ${task.taskType} for task ${task.taskId}...`);
            const resultRepository = this.taskRepository.manager.getRepository(Result);
            const context: JobContext = {
                dependencyOutput: await this.resolveDependencyOutput(task),
            };
            const taskResult = await job.run(task, context);
            console.log(`Job ${task.taskType} for task ${task.taskId} completed successfully.`);
            const serializedResult = JSON.stringify(taskResult ?? {});
            const result = new Result();
            result.taskId = task.taskId!;
            result.data = serializedResult;
            await resultRepository.save(result);
            task.resultId = result.resultId!;
            task.output = serializedResult;
            task.status = TaskStatus.Completed;
            task.progress = null;
            await this.taskRepository.save(task);

        } catch (error: any) {
            console.error(`Error running job ${task.taskType} for task ${task.taskId}:`, error);

            task.status = TaskStatus.Failed;
            task.progress = null;
            task.output = null;
            await this.taskRepository.save(task);

            throw error;
        }

        const workflowRepository = this.taskRepository.manager.getRepository(Workflow);
        const currentWorkflow = await workflowRepository.findOne({ where: { workflowId: task.workflow.workflowId }, relations: ['tasks'] });

        if (currentWorkflow) {
            const tasks = currentWorkflow.tasks ?? [];
            const allCompleted = tasks.length > 0 && tasks.every(t => t.status === TaskStatus.Completed);
            const anyFailed = tasks.some(t => t.status === TaskStatus.Failed);

            if (anyFailed) {
                currentWorkflow.status = WorkflowStatus.Failed;
                currentWorkflow.finalResult = JSON.stringify(this.buildFinalResult(currentWorkflow));
            } else if (allCompleted) {
                currentWorkflow.status = WorkflowStatus.Completed;
                currentWorkflow.finalResult = JSON.stringify(this.buildFinalResult(currentWorkflow));
            } else {
                currentWorkflow.status = WorkflowStatus.InProgress;
            }

            await workflowRepository.save(currentWorkflow);
        }
    }

    private async resolveDependencyOutput(task: Task): Promise<unknown | undefined> {
        if (!task.dependencyTaskId) {
            return undefined;
        }

        const dependency = task.dependency ?? await this.taskRepository.findOne({ where: { taskId: task.dependencyTaskId } });

        if (!dependency || dependency.output == null) {
            return undefined;
        }

        try {
            return JSON.parse(dependency.output);
        } catch {
            return dependency.output;
        }
    }

    private buildFinalResult(workflow: Workflow): Record<string, unknown> {
        const tasks = workflow.tasks ?? [];

        const taskSummaries = tasks.map((item) => {
            let parsedOutput: unknown | null = null;
            if (item.output) {
                try {
                    parsedOutput = JSON.parse(item.output);
                } catch {
                    parsedOutput = item.output;
                }
            }

            const entry: Record<string, unknown> = {
                taskId: item.taskId,
                taskType: item.taskType,
                status: item.status,
                output: parsedOutput,
            };

            if (item.status === TaskStatus.Failed) {
                entry.error = item.progress ?? 'Task failed without any additional details.';
            } else if (item.status === TaskStatus.Completed && parsedOutput === null) {
                entry.error = 'Task completed with no output recorded.';
            }

            return entry;
        });

        const completedCount = tasks.filter((item) => item.status === TaskStatus.Completed).length;
        const failedCount = tasks.filter((item) => item.status === TaskStatus.Failed).length;

        return {
            workflowId: workflow.workflowId,
            clientId: workflow.clientId,
            status: workflow.status,
            finalizedAt: new Date().toISOString(),
            totalTasks: tasks.length,
            completedTasks: completedCount,
            failedTasks: failedCount,
            tasks: taskSummaries,
        };
    }
}
