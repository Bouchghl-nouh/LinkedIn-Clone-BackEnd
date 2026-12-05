import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import { Queue } from "bullmq";

export const PASSWORD_RESET_QUEUE = "password-reset";
export const PASSWORD_RESET_JOB = "send-password-reset-email";

const PASSWORD_RESET_MAX_ATTEMPTS = 3;
const PASSWORD_RESET_RETRY_DELAY_MS = 1_000;
const ONE_HOUR_IN_SECONDS = 60 * 60;
const ONE_DAY_IN_SECONDS = 24 * ONE_HOUR_IN_SECONDS;
const COMPLETED_JOB_RETENTION_COUNT = 1_000;

export interface PasswordResetJobData {
  email: string;
}

@Injectable()
export class PasswordResetQueue {
  constructor(
    @InjectQueue(PASSWORD_RESET_QUEUE)
    private readonly queue: Queue<PasswordResetJobData>,
  ) {}

  async enqueue(email: string): Promise<void> {
    await this.queue.add(
      PASSWORD_RESET_JOB,
      { email },
      {
        attempts: PASSWORD_RESET_MAX_ATTEMPTS,
        backoff: {
          type: "exponential",
          delay: PASSWORD_RESET_RETRY_DELAY_MS,
        },
        removeOnComplete: {
          age: ONE_HOUR_IN_SECONDS,
          count: COMPLETED_JOB_RETENTION_COUNT,
        },
        removeOnFail: {
          age: ONE_DAY_IN_SECONDS,
        },
      },
    );
  }
}
