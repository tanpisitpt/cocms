import { MigrationInterface, QueryRunner } from "typeorm";

export class PagesSchema1777238594007 implements MigrationInterface {
    name = 'PagesSchema1777238594007'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."pages_status_enum" AS ENUM('draft', 'published', 'archived')`);
        await queryRunner.query(`CREATE TABLE "pages" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "title" character varying(500) NOT NULL, "content" text NOT NULL DEFAULT '', "slug" character varying(500) NOT NULL, "status" "public"."pages_status_enum" NOT NULL DEFAULT 'draft', "author_id" uuid NOT NULL, "parent_id" uuid, "featured_image_id" uuid, CONSTRAINT "UQ_fe66ca6a86dc94233e5d7789535" UNIQUE ("slug"), CONSTRAINT "PK_8f21ed625aa34c8391d636b7d3b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_fe66ca6a86dc94233e5d778953" ON "pages" ("slug") `);
        await queryRunner.query(`CREATE INDEX "IDX_aba05a4338b83bab7a04e0865f" ON "pages" ("status") `);
        await queryRunner.query(`CREATE INDEX "IDX_4cfa4caf7f1c553220d70987fb" ON "pages" ("author_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_65fc17f66b9d5e426eaf942dc8" ON "pages" ("parent_id") `);
        await queryRunner.query(`ALTER TABLE "pages" ADD CONSTRAINT "FK_4cfa4caf7f1c553220d70987fb2" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "pages" ADD CONSTRAINT "FK_65fc17f66b9d5e426eaf942dc86" FOREIGN KEY ("parent_id") REFERENCES "pages"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "pages" DROP CONSTRAINT "FK_65fc17f66b9d5e426eaf942dc86"`);
        await queryRunner.query(`ALTER TABLE "pages" DROP CONSTRAINT "FK_4cfa4caf7f1c553220d70987fb2"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_65fc17f66b9d5e426eaf942dc8"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_4cfa4caf7f1c553220d70987fb"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_aba05a4338b83bab7a04e0865f"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_fe66ca6a86dc94233e5d778953"`);
        await queryRunner.query(`DROP TABLE "pages"`);
        await queryRunner.query(`DROP TYPE "public"."pages_status_enum"`);
    }

}
