import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { RequestContextMiddleware } from './common/request-context.middleware';
import { JsonContentTypeGuard } from './common/json-content-type.guard';
import { ResponseTimeInterceptor } from './common/response-time.interceptor';
import { HttpExceptionFilter } from './common/http-exception.filter';
import { DatabaseModule } from './database/database.module';
import { AuthController } from './auth/auth.controller';
import { AppController } from './app.controller';
import { CartModule } from './cart/cart.module';
import { CategoriesModule } from './categories/categories.module';
import { OrdersModule } from './orders/orders.module';
import { ProductsModule } from './products/products.module';

@Module({
  imports: [DatabaseModule, CategoriesModule, ProductsModule, CartModule, OrdersModule],
  controllers: [AppController, AuthController],
  providers: [
    { provide: APP_GUARD, useClass: JsonContentTypeGuard },
    { provide: APP_INTERCEPTOR, useClass: ResponseTimeInterceptor },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestContextMiddleware).forRoutes('*');
  }
}
