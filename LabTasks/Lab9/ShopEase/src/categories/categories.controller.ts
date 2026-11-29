import { Body, Controller, Get, Post } from '@nestjs/common';
import { CategoryBodyPipe } from '../common/validation.pipes';
import { CategoriesService } from './categories.service';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  findAll() {
    return this.categories.findAll();
  }

  @Post()
  create(@Body(CategoryBodyPipe) name: string) {
    return { name: this.categories.create(name) };
  }
}
