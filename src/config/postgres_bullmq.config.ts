import { ConfigService } from "@nestjs/config";
import { BullRootModuleOptions } from "@nestjs/bullmq";
import { createPostgresBackend } from "bullmq";

export const createPostgresBullMQConfig = (
  configService: ConfigService,
): BullRootModuleOptions => ({
  backendFactory: createPostgresBackend,
  connection: {
    host: configService.getOrThrow<string>("DB_HOST"),
    port: parseInt(configService.get<string>("DB_PORT") ?? "5432", 10),
    user: configService.getOrThrow<string>("DB_USER"),
    password: configService.getOrThrow<string>("DB_PASSWORD"),
    database: configService.getOrThrow<string>("DB_DATABASE"),
    migrate: true,
  },
});
