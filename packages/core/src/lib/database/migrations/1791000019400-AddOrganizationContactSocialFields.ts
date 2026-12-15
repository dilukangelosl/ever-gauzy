import { MigrationInterface, QueryRunner } from 'typeorm';
import * as chalk from 'chalk';
import { DatabaseTypeEnum } from '@gauzy/config';

const TABLE = 'organization_contact';
const COLUMNS = ['whatsapp', 'telegram', 'linkedin', 'xProfile'];

/**
 * OneCRM HQ: adds nullable WhatsApp, Telegram, LinkedIn and X profile columns to leads/contacts.
 * Idempotent: Postgres uses IF NOT EXISTS, other dialects check the column first.
 */
export class AddOrganizationContactSocialFields1791000019400 implements MigrationInterface {
	name = 'AddOrganizationContactSocialFields1791000019400';

	public async up(queryRunner: QueryRunner): Promise<void> {
		console.log(chalk.yellow(this.name + ' start running!'));
		if (!(await queryRunner.hasTable(TABLE))) return;
		const type = queryRunner.connection.options.type as DatabaseTypeEnum;

		for (const column of COLUMNS) {
			if (type === DatabaseTypeEnum.postgres) {
				await queryRunner.query(`ALTER TABLE "${TABLE}" ADD COLUMN IF NOT EXISTS "${column}" character varying(255)`);
			} else if (!(await queryRunner.hasColumn(TABLE, column))) {
				const q = type === DatabaseTypeEnum.mysql ? '`' : '"';
				await queryRunner.query(`ALTER TABLE ${q}${TABLE}${q} ADD COLUMN ${q}${column}${q} varchar(255) NULL`);
			}
		}
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		const type = queryRunner.connection.options.type as DatabaseTypeEnum;
		// ponytail: SQLite keeps additive columns, as the platform's other migrations do.
		if (type !== DatabaseTypeEnum.postgres && type !== DatabaseTypeEnum.mysql) return;
		for (const column of COLUMNS) {
			if (await queryRunner.hasColumn(TABLE, column)) {
				const q = type === DatabaseTypeEnum.mysql ? '`' : '"';
				await queryRunner.query(`ALTER TABLE ${q}${TABLE}${q} DROP COLUMN ${q}${column}${q}`);
			}
		}
	}
}
