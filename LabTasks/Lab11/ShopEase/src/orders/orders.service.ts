import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { CartService } from '../cart/cart.service';
import { DatabaseService } from '../database/database.service';
interface Delivery { name: string; phone: string; address: string; city: string; postal?: string; }
export interface NewOrder { delivery: Delivery; paymentMethod: 'COD'; }
@Injectable()
export class OrdersService {
  constructor(private readonly carts: CartService, private readonly db: DatabaseService) {}
  async findAll(cartId: string) {
    return (await this.db.pool.query('SELECT payload FROM orders WHERE cart_id=$1 ORDER BY created_at,id', [cartId])).rows.map(row => row.payload);
  }
  async create(cartId: string, input: NewOrder) {
    const { name, phone, address, city, postal } = input?.delivery ?? {};
    if ([name,phone,address,city].some(value => typeof value !== 'string' || !value.trim())) throw new BadRequestException('Enter a name, phone, address, and city');
    if (input.paymentMethod !== 'COD') throw new BadRequestException('Choose cash on delivery');
    return this.db.transaction(async client => {
      await this.db.lockCart(client, cartId);
      await client.query('SELECT p.id FROM products p JOIN cart_items c ON c.product_id=p.id WHERE c.cart_id=$1 ORDER BY p.id FOR UPDATE OF p', [cartId]);
      const cart = await this.carts.getCart(cartId, client);
      if (!cart.items.length) throw new BadRequestException('Cart is empty');
      for (const item of cart.items) {
        const result = await client.query('UPDATE products SET stock=stock-$1 WHERE id=$2 AND stock >= $1', [item.quantity,item.productId]);
        if (!result.rowCount) throw new ConflictException(`Insufficient stock for ${item.name}`);
      }
      const order = { ...cart, id: randomUUID(), createdAt: new Date().toISOString(), paymentMethod: 'COD', delivery: {name,phone,address,city,postal} };
      await client.query('INSERT INTO orders(id,cart_id,payload) VALUES($1,$2,$3)', [order.id,cartId,JSON.stringify(order)]);
      await client.query('DELETE FROM cart_items WHERE cart_id=$1', [cartId]);
      return order;
    });
  }
}
