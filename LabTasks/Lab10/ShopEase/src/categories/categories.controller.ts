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
  async create(@Body(CategoryBodyPipe) name: string) {
    return { name: await this.categories.create(name) };
  }
}
