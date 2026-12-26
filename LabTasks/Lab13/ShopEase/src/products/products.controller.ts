import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ProductBodyPipe, OptionalTextPipe, TextPipe } from '../common/validation.pipes';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  findAll(@Query('q', OptionalTextPipe) q?: string, @Query('category', OptionalTextPipe) category?: string) {
    return this.products.findAll(q, category);
  }

  @Get(':id')
  findOne(@Param('id', TextPipe) id: string) {
    return this.products.findOne(id);
  }

  @Post()
  create(@Body(ProductBodyPipe) body: Parameters<ProductsService['create']>[0]) {
    return this.products.create(body);
  }
}
