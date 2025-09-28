import {AppDataSource} from '../data-source';
import {Task} from '../models/Task';
import {TaskRunner, TaskStatus} from './taskRunner';

export async function taskWorker() {
    const taskRepository = AppDataSource.getRepository(Task);
    const taskRunner = new TaskRunner(taskRepository);

    while (true) {
        const queuedTasks = await taskRepository.find({
            where: { status: TaskStatus.Queued },
            relations: ['workflow', 'dependency'], // Ensure workflow is loaded
            order: { stepNumber: 'ASC' },
        });

        let runnableTask: Task | null = null;

        for (const task of queuedTasks) {
            if (task.dependency) {
                if (task.dependency.status === TaskStatus.Failed) {
                    task.status = TaskStatus.Failed;
                    task.progress = `Dependency task ${task.dependency.taskId} failed.`;
                    task.output = null;
                    await taskRepository.save(task);
                    continue;
                }

                if (task.dependency.status !== TaskStatus.Completed) {
                    continue;
                }
            }

            runnableTask = task;
            break;
        }

        if (runnableTask) {
            try {
                await taskRunner.run(runnableTask);
            } catch (error) {
                console.error('Task execution failed. Task status has already been updated by TaskRunner.');
                console.error(error);
            }
        }

        // Wait before checking for the next task again
        await new Promise(resolve => setTimeout(resolve, 5000));
    }
}