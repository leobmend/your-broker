import { expect } from 'chai';
import { Request, Response } from 'express';
import { spy } from 'sinon';
import operacao from '../../../src/middlewares/operacoes.validations.middleware';
import transacao from '../../../src/middlewares/transacoes.validations.middleware';

describe('Movement validation', () => {
  const cases = [
    {
      validate: transacao,
      input: { tipo: 'DEPOSITO', valor: '25' },
      expected: { tipo: 'deposito', valor: 25 },
      missingType: { valor: 25 },
    },
    {
      validate: operacao,
      input: { tipo: 'COMPRA', codAtivo: 'ABC1', qtdeAtivo: '2' },
      expected: { tipo: 'compra', codAtivo: 'ABC1', qtdeAtivo: 2 },
      missingType: { codAtivo: 'ABC1', qtdeAtivo: 2 },
    },
  ];

  cases.forEach(({
    validate, input, expected, missingType,
  }) => {
    it(`passes normalized values to the ${expected.tipo} controller`, () => {
      const req = { body: input } as Request;
      const next = spy();
      validate(req, {} as Response, next);
      expect(next.calledOnce).to.be.true;
      expect(req.body).to.deep.equal(expected);
    });

    it(`rejects a missing type for ${expected.tipo} with HTTP 400`, () => {
      const req = { body: missingType } as Request;
      expect(() => validate(req, {} as Response, spy())).to.throw().with.property('status', 400);
    });
  });
});
