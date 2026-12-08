import { CallHandler, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { lastValueFrom, of } from 'rxjs';
import { TransformResponseInterceptor } from './transform-response.interceptor';

describe('TransformResponseInterceptor', () => {
  it('wraps payloads into the standard response envelope and serializes BigInt values', async () => {
    const reflector = new Reflector();
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue('Wallet retrieved');

    const interceptor = new TransformResponseInterceptor(reflector);
    const context = {
      getHandler: () => ({}),
      getClass: () => ({}),
    } as unknown as ExecutionContext;

    const handler: CallHandler = {
      handle: () =>
        of({
          id: 'w1',
          balanceMinor: 1505000n,
          nested: { openingBalanceMinor: -50n },
        }),
    };

    const output = await lastValueFrom(interceptor.intercept(context, handler));
    expect(output).toEqual({
      success: true,
      message: 'Wallet retrieved',
      data: {
        id: 'w1',
        balanceMinor: '1505000',
        nested: { openingBalanceMinor: '-50' },
      },
      meta: null,
    });
  });
});
