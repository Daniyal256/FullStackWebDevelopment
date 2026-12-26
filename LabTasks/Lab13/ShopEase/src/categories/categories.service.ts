import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
@Injectable()
export class CategoriesService {
  constructor(private readonly db: DatabaseService) {}
  async findAll(): Promise<string[]> { return (await this.db.pool.query('SELECT name FROM categories ORDER BY name')).rows.map(row => row.name); }
  async create(name: string) {
    if (typeof name !== 'string' || !name.trim()) throw new BadRequestException('Enter a category name');
    const category = name.trim().toLowerCase();
    const result = await this.db.pool.query('INSERT INTO categories(name) VALUES($1) ON CONFLICT DO NOTHING RETURNING name', [category]);
    if (!result.rowCount) throw new ConflictException('Category already exists');
    return category;
  }
}
