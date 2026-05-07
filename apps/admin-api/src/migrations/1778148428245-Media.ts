import { MigrationInterface, QueryRunner } from "typeorm";

export class Media1778148428245 implements MigrationInterface {
    name = 'Media1778148428245'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "media_files" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "name" character varying(255) NOT NULL, "original_name" character varying(500) NOT NULL, "mime_type" character varying(100) NOT NULL, "file_size" integer NOT NULL, "storage_path" character varying(500) NOT NULL, "uploaded_by_id" uuid NOT NULL, CONSTRAINT "PK_93b4da6741cd150e76f9ac035d8" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_597a7ac56a3d17461223660487" ON "media_files" ("mime_type") `);
        await queryRunner.query(`CREATE INDEX "IDX_e000583d9dc9cd632c8f358b5b" ON "media_files" ("uploaded_by_id") `);
        await queryRunner.query(`ALTER TABLE "media_files" ADD CONSTRAINT "FK_e000583d9dc9cd632c8f358b5bc" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "posts" ADD CONSTRAINT "FK_posts_featured_image_id" FOREIGN KEY ("featured_image_id") REFERENCES "media_files"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "pages" ADD CONSTRAINT "FK_pages_featured_image_id" FOREIGN KEY ("featured_image_id") REFERENCES "media_files"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "pages" DROP CONSTRAINT IF EXISTS "FK_pages_featured_image_id"`);
        await queryRunner.query(`ALTER TABLE "posts" DROP CONSTRAINT IF EXISTS "FK_posts_featured_image_id"`);
        await queryRunner.query(`ALTER TABLE "media_files" DROP CONSTRAINT "FK_e000583d9dc9cd632c8f358b5bc"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_e000583d9dc9cd632c8f358b5b"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_597a7ac56a3d17461223660487"`);
        await queryRunner.query(`DROP TABLE "media_files"`);
    }

}
