import {Task} from "../models/Task";

export interface JobContext {
    dependencyOutput?: unknown;
}

export interface Job {
    run(task: Task, context?: JobContext): Promise<any>;
}