import { MigrationInterface, QueryRunner } from "typeorm";

export class ChangePasswordToNullable1797465029426 implements MigrationInterface {
  name = "ChangePasswordToNullable1797465029426";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "password" DROP NOT NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "password" SET NOT NULL`);
  }
}
