import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { AddCartBodyPipe, UpdateCartBodyPipe, CartIdPipe, TextPipe } from '../common/validation.pipes';
import { CartService } from './cart.service';

@Controller('cart')
export class CartController {
  constructor(private readonly carts: CartService) {}

  @Get()
  getCart(@Query('cartId', CartIdPipe) cartId = 'demo') {
    return this.carts.getCart(cartId);
  }

  @Post()
  add(@Query('cartId', CartIdPipe) cartId = 'demo', @Body(AddCartBodyPipe) body: { productId: string; quantity: number }) {
    return this.carts.add(cartId, body.productId, body.quantity);
  }

  @Post('merge')
  merge(@Body() body: { guestCartId?: unknown; userCartId?: unknown }) {
    if (typeof body?.guestCartId !== 'string' || typeof body?.userCartId !== 'string')
      throw new BadRequestException('Provide guestCartId and userCartId');
    return this.carts.merge(body.guestCartId, body.userCartId);
  }

  @Patch('items/:id')
  update(@Query('cartId', CartIdPipe) cartId = 'demo', @Param('id', TextPipe) id: string, @Body(UpdateCartBodyPipe) body: { quantity: number }) {
    return this.carts.update(cartId, id, body.quantity);
  }

  @Delete('items/:id')
  remove(@Query('cartId', CartIdPipe) cartId = 'demo', @Param('id', TextPipe) id: string) {
    return this.carts.remove(cartId, id);
  }
}
