import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
export const productColumns = `id::text AS id, name, price, category, stock, currency, image_url AS "imageUrl"`;
interface NewProduct { name: string; price: number; category: string; stock: number; imageUrl?: string; }
@Injectable()
export class ProductsService {
  constructor(private readonly db: DatabaseService) {}
  async findAll(q = '', category = '') {
    return (await this.db.pool.query(`SELECT ${productColumns} FROM products WHERE strpos(lower(name), lower($1)) > 0 AND ($2 = '' OR category = $2) ORDER BY id`, [q,category])).rows;
  }
  async findOne(id: string) {
    const result = await this.db.pool.query(`SELECT ${productColumns} FROM products WHERE id::text=$1`, [id]);
    if (!result.rowCount) throw new NotFoundException('Product not found');
    return result.rows[0];
  }
  async create(input: NewProduct) {
    if (typeof input?.name !== 'string' || !input.name.trim() || !Number.isSafeInteger(input.price) || input.price < 1 || !Number.isSafeInteger(input.stock) || input.stock < 0)
      throw new BadRequestException('Enter a name, a positive whole PKR price, and a nonnegative whole stock quantity');
    try {
      return (await this.db.pool.query(`INSERT INTO products(name,price,category,stock,image_url) VALUES($1,$2,$3,$4,$5) RETURNING ${productColumns}`, [input.name.trim(),input.price,input.category,input.stock,input.imageUrl ?? null])).rows[0];
    } catch(error) { if ((error as {code?:string}).code === '23503') throw new BadRequestException('Choose an existing category'); throw error; }
  }
}
