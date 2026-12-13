import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PoolClient } from 'pg';
import { DatabaseService } from '../database/database.service';
@Injectable()
export class CartService {
  constructor(private readonly db: DatabaseService) {}
  async getCart(cartId: string, client?: PoolClient) {
    const { rows: items } = await (client ?? this.db.pool).query(`SELECT p.id::text AS "productId", c.quantity, p.name, p.price, p.image_url AS "imageUrl", p.price*c.quantity AS "lineTotal" FROM cart_items c JOIN products p ON p.id=c.product_id WHERE c.cart_id=$1 ORDER BY p.id`, [cartId]);
    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const shipping = items.length && subtotal < 2000 ? 200 : 0;
    return { items, subtotal, shipping, total: subtotal + shipping, currency: 'PKR' };
  }
  async merge(guestId: string, userId: string) {
    if (!guestId.startsWith('guest-') || guestId.length > 128 || !userId || userId.length > 128 || guestId === userId)
      throw new BadRequestException('Invalid cart IDs');
    return this.db.transaction(async client => {
      for (const id of [guestId, userId].sort()) await this.db.lockCart(client, id);
      const user = await client.query('SELECT id FROM users WHERE id::text=$1', [userId]);
      if (!user.rowCount) throw new NotFoundException('User not found');
      const items = await client.query(`SELECT p.id, p.name, p.stock, sum(c.quantity)::integer AS quantity
        FROM cart_items c JOIN products p ON p.id=c.product_id
        WHERE c.cart_id IN ($1,$2) GROUP BY p.id ORDER BY p.id`, [guestId,userId]);
      // Lock inventory in the same order as checkout.
      await client.query(`SELECT p.id FROM products p JOIN cart_items c ON c.product_id=p.id
        WHERE c.cart_id IN ($1,$2) ORDER BY p.id FOR UPDATE OF p`, [guestId,userId]);
      for (const item of items.rows) {
        const stock = await client.query('SELECT stock FROM products WHERE id=$1', [item.id]);
        if (item.quantity > 99 || item.quantity > stock.rows[0].stock)
          throw new ConflictException(`Cannot combine carts for ${item.name}. Reduce its quantity in your cart first.`);
        await client.query(`INSERT INTO cart_items VALUES($1,$2,$3)
          ON CONFLICT(cart_id,product_id) DO UPDATE SET quantity=EXCLUDED.quantity`, [userId,item.id,item.quantity]);
      }
      await client.query('DELETE FROM cart_items WHERE cart_id=$1', [guestId]);
      return this.getCart(userId, client);
    });
  }
  private checkQuantity(quantity: number) {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw new BadRequestException('Quantity must be a whole number from 1 to 99');
  }
  private async change(cartId: string, productId: string, quantity: number, adding: boolean) {
    this.checkQuantity(quantity);
    return this.db.transaction(async client => {
      await this.db.lockCart(client, cartId);
      const current = await client.query('SELECT quantity FROM cart_items WHERE cart_id=$1 AND product_id::text=$2', [cartId,productId]);
      if (!adding && !current.rowCount) throw new NotFoundException('Cart item not found');
      const total = quantity + (adding ? current.rows[0]?.quantity ?? 0 : 0);
      this.checkQuantity(total);
      const product = await client.query('SELECT id,stock FROM products WHERE id::text=$1 FOR UPDATE', [productId]);
      if (!product.rowCount) throw new NotFoundException('Product not found');
      if (total > product.rows[0].stock) throw new ConflictException('Insufficient stock');
      await client.query('INSERT INTO cart_items VALUES($1,$2,$3) ON CONFLICT(cart_id,product_id) DO UPDATE SET quantity=EXCLUDED.quantity', [cartId,product.rows[0].id,total]);
      return this.getCart(cartId, client);
    });
  }
  add(cartId: string, productId: string, quantity: number) { return this.change(cartId, productId, quantity, true); }
  update(cartId: string, productId: string, quantity: number) { return this.change(cartId, productId, quantity, false); }
  async remove(cartId: string, productId: string) {
    return this.db.transaction(async client => {
      await this.db.lockCart(client, cartId);
      const result = await client.query('DELETE FROM cart_items WHERE cart_id=$1 AND product_id::text=$2', [cartId,productId]);
      if (!result.rowCount) throw new NotFoundException('Cart item not found');
      return this.getCart(cartId, client);
    });
  }
}
