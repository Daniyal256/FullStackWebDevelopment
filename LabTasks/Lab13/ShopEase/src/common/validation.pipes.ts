import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

function text(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new BadRequestException(`${field} must be a nonempty string`);
  }
  return value.trim();
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new BadRequestException('Body must be a JSON object');
  }
  return value as Record<string, unknown>;
}

function quantity(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 99) {
    throw new BadRequestException('Quantity must be a whole number from 1 to 99');
  }
  return value;
}

@Injectable()
export class TextPipe implements PipeTransform {
  transform(value: unknown) { return text(value, 'Value'); }
}

@Injectable()
export class OptionalTextPipe implements PipeTransform {
  transform(value: unknown) { return value === undefined ? undefined : text(value, 'Query parameter'); }
}

@Injectable()
export class CartIdPipe implements PipeTransform {
  transform(value: unknown) {
    if (value === undefined) return 'demo';
    const id = text(value, 'cartId');
    if (id.length > 128) throw new BadRequestException('cartId must be at most 128 characters');
    return id;
  }
}

@Injectable()
export class ProductBodyPipe implements PipeTransform {
  transform(value: unknown) {
    const body = object(value);
    if (!Number.isSafeInteger(body.price) || (body.price as number) < 1 ||
        !Number.isSafeInteger(body.stock) || (body.stock as number) < 0) {
      throw new BadRequestException('Enter a positive whole PKR price and a nonnegative whole stock quantity');
    }
    return {
      name: text(body.name, 'name'), price: body.price as number,
      stock: body.stock as number, category: text(body.category, 'category').toLowerCase(),
    };
  }
}

@Injectable()
export class CategoryBodyPipe implements PipeTransform {
  transform(value: unknown) { return text(object(value).name, 'name').toLowerCase(); }
}

@Injectable()
export class AddCartBodyPipe implements PipeTransform {
  transform(value: unknown) {
    const body = object(value);
    return { productId: text(body.productId, 'productId'), quantity: quantity(body.quantity === undefined ? 1 : body.quantity) };
  }
}

@Injectable()
export class UpdateCartBodyPipe implements PipeTransform {
  transform(value: unknown) { return { quantity: quantity(object(value).quantity) }; }
}

@Injectable()
export class OrderBodyPipe implements PipeTransform {
  transform(value: unknown) {
    const body = object(value);
    const delivery = object(body.delivery);
    if (body.paymentMethod !== 'COD') throw new BadRequestException('Choose cash on delivery');
    return {
      paymentMethod: 'COD' as const,
      delivery: {
        name: text(delivery.name, 'delivery.name'), phone: text(delivery.phone, 'delivery.phone'),
        address: text(delivery.address, 'delivery.address'), city: text(delivery.city, 'delivery.city'),
        ...(delivery.postal === undefined ? {} : { postal: text(delivery.postal, 'delivery.postal') }),
      },
    };
  }
}
