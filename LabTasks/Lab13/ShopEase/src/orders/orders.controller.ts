import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CartIdPipe, OrderBodyPipe } from '../common/validation.pipes';
import { NewOrder, OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  findAll(@Query('cartId', CartIdPipe) cartId = 'demo') {
    return this.orders.findAll(cartId);
  }

  @Post()
  create(@Query('cartId', CartIdPipe) cartId = 'demo', @Body(OrderBodyPipe) order: NewOrder) {
    return this.orders.create(cartId, order);
  }
}
