import { stub, SinonStub } from 'sinon';
import chai from 'chai';
import chaiAsPromised from 'chai-as-promised';

import operacoesService from '../../../src/services/operacoes.service';
import clientesService from '../../../src/services/clientes.service';
import ativosService from '../../../src/services/ativos.service';
import investimentosService from '../../../src/services/investimentos.service';

import { IOperacao, IPostOperacaoFull } from '../../../src/interfaces/operacoes.interface';

import Operacao from '../../../src/database/models/operacoes.model';

import {
  qtdeNotEnoughMock, operacaoFullListMock, balanceNotEnoughMock,
  balanceAndQtdeEnoughMock, operacaoFullMock, investQtdeNotEnoughMock, investQtdeEnoughMock,
} from '../../mocks/operacao.mock';

chai.use(chaiAsPromised);
const { expect } = chai;

describe('Service "Operacoes":', () => {
  let findAllStub: SinonStub;
  let createStub: SinonStub;
  let clientesGetByCodStub: SinonStub;
  let ativosGetByCodStub: SinonStub;
  let investimentosGetByCodStub: SinonStub;

  before(() => {
    findAllStub = stub(Operacao, 'findAll');
    createStub = stub(Operacao, 'create');
    clientesGetByCodStub = stub(clientesService, 'getByCod');
    ativosGetByCodStub = stub(ativosService, 'getByCod');
    investimentosGetByCodStub = stub(investimentosService, 'getByCod');
  });

  after(() => {
    findAllStub.restore();
    createStub.restore();
    clientesGetByCodStub.restore();
    ativosGetByCodStub.restore();
    investimentosGetByCodStub.restore();
  });

  describe('method "getByCliente" should', () => {
    let operacoes: IOperacao[];

    before(async () => {
      findAllStub.resolves(operacaoFullListMock);
      operacoes = await operacoesService.getByCliente(1);
    });

    after(() => {
      findAllStub.reset();
    });

    it('call the Operacao.findAll once', () => {
      expect(findAllStub.calledOnce).to.be.true;
    });

    it('return an array', () => {
      expect(operacoes).to.be.an('array');
    });

    it('return an array of objects, containing follow properties: "codOperacao", "data", '
        + '"codCliente", "codAtivo", "qtdeAtivo" and "valor', () => {
      ['codOperacao', 'data', 'codCliente', 'codAtivo', 'qtdeAtivo', 'valor']
        .forEach((property) => {
          expect(operacoes[0]).to.have.property(property);
        });
    });
  });

  describe('method "createCompra" should', () => {
    describe('when asset quantity avaiable is not enough', () => {
      before(() => {
        clientesGetByCodStub.resolves(qtdeNotEnoughMock.cliente);
        ativosGetByCodStub.resolves(qtdeNotEnoughMock.ativo);
      });

      after(() => {
        clientesGetByCodStub.reset();
        ativosGetByCodStub.reset();
      });

      it(
        'throw an error with the message "Quantidade insuficiente de ativos disponíveis para compra"',
        async () => (
          expect(operacoesService.createCompra(qtdeNotEnoughMock.operacao as IPostOperacaoFull))
            .to.eventually.be.rejected
            .and.have.property('message', 'Quantidade insuficiente de ativos disponíveis para compra')
        ),
      );
    });

    describe('when account balance is not enough', () => {
      before(() => {
        clientesGetByCodStub.resolves(balanceNotEnoughMock.cliente);
        ativosGetByCodStub.resolves(balanceNotEnoughMock.ativo);
      });

      after(() => {
        clientesGetByCodStub.reset();
        ativosGetByCodStub.reset();
      });

      it(
        'throw an error with the message "Saldo insuficiente para realizar compra"',
        async () => (
          expect(operacoesService.createCompra(balanceNotEnoughMock.operacao as IPostOperacaoFull))
            .to.eventually.be.rejected
            .and.have.property('message', 'Saldo insuficiente para realizar compra')
        ),
      );
    });

    it('accept a purchase that uses the exact balance in cents', async () => {
      const saldo = stub(clientesService, 'updateSaldo');
      const estoque = stub(ativosService, 'updateQtde');
      const posicao = stub(investimentosService, 'updateQtde');
      try {
        clientesGetByCodStub.resolves({ ...balanceAndQtdeEnoughMock.cliente, saldo: 14.70 });
        ativosGetByCodStub.resolves({ ...balanceAndQtdeEnoughMock.ativo, valor: 4.90 });
        investimentosGetByCodStub.resolves({ codCliente: 1, codAtivo: 'ABC1', qtdeAtivo: 20 });

        await operacoesService.createCompra({
          codCliente: 1, codAtivo: 'ABC1', qtdeAtivo: 3, tipo: 'compra',
        });
        expect(saldo.calledOnceWithExactly(1, 0)).to.be.true;
      } finally {
        saldo.restore();
        estoque.restore();
        posicao.restore();
        createStub.reset();
        clientesGetByCodStub.reset();
        ativosGetByCodStub.reset();
        investimentosGetByCodStub.reset();
      }
    });

    describe('when account balance and asset quantity avaiable are enough', () => {
      let operacao: IOperacao;
      let clientesUpdateSaldoStub: SinonStub;
      let ativosUpdateQtdeStub: SinonStub;
      let investimentosUpdateQtdeStub: SinonStub;

      before(async () => {
        clientesUpdateSaldoStub = stub(clientesService, 'updateSaldo');
        ativosUpdateQtdeStub = stub(ativosService, 'updateQtde');
        investimentosUpdateQtdeStub = stub(investimentosService, 'updateQtde');

        clientesGetByCodStub.resolves(balanceAndQtdeEnoughMock.cliente);
        ativosGetByCodStub.resolves(balanceAndQtdeEnoughMock.ativo);
        investimentosGetByCodStub.resolves({ codCliente: 1, codAtivo: 'ABC1', qtdeAtivo: 20 });
        createStub.callsFake(async (input) => ({ ...operacaoFullMock, ...input }));

        operacao = await operacoesService.createCompra(
          balanceAndQtdeEnoughMock.operacao as IPostOperacaoFull,
        );
      });

      after(() => {
        clientesUpdateSaldoStub.restore();
        ativosUpdateQtdeStub.restore();
        investimentosUpdateQtdeStub.restore();

        clientesGetByCodStub.reset();
        ativosGetByCodStub.reset();
        investimentosGetByCodStub.reset();
        createStub.reset();
      });

      it('update cash, stock and holdings after the purchase', () => {
        expect(clientesUpdateSaldoStub.calledOnceWithExactly(1, 700)).to.be.true;
        expect(ativosUpdateQtdeStub.calledOnceWithExactly('ABC1', 80)).to.be.true;
        expect(investimentosUpdateQtdeStub.calledOnceWithExactly({
          codCliente: 1, codAtivo: 'ABC1', qtdeAtivo: 40,
        })).to.be.true;
      });

      it('record the unit price of the purchase', () => {
        expect(createStub.calledOnceWithExactly({
          ...balanceAndQtdeEnoughMock.operacao, valor: 15,
        })).to.be.true;
      });

      it('return an object', () => {
        expect(operacao).to.be.an('object');
      });

      it('return an object with the follow properties: "codOperacao", "data", "codCliente", '
        + '"codAtivo", "qtdeAtivo" and "valor', () => {
        ['codOperacao', 'data', 'codCliente', 'codAtivo', 'qtdeAtivo', 'valor']
          .forEach((property) => {
            expect(operacao).to.have.property(property);
          });
      });
    });
  });

  describe('method "createVenda" should', () => {
    describe('when client asset quantity is not enough', () => {
      before(() => {
        clientesGetByCodStub.resolves(investQtdeNotEnoughMock.cliente);
        ativosGetByCodStub.resolves(investQtdeNotEnoughMock.ativo);
        investimentosGetByCodStub.resolves(investQtdeNotEnoughMock.investimento);
      });

      after(() => {
        clientesGetByCodStub.reset();
        ativosGetByCodStub.reset();
        investimentosGetByCodStub.reset();
      });

      it(
        'throw an error with the message "Quantidade insuficiente de ativos disponíveis para venda"',
        async () => (
          expect(operacoesService.createVenda(
            investQtdeNotEnoughMock.operacao as IPostOperacaoFull,
          ))
            .to.eventually.be.rejected
            .and.have.property('message', 'Quantidade insuficiente de ativos disponíveis para venda')
        ),
      );
    });

    describe('when client asset quantity is enough', () => {
      let operacao: IOperacao;
      let clientesUpdateSaldoStub: SinonStub;
      let ativosUpdateQtdeStub: SinonStub;
      let investimentosUpdateQtdeStub: SinonStub;

      before(async () => {
        clientesUpdateSaldoStub = stub(clientesService, 'updateSaldo');
        ativosUpdateQtdeStub = stub(ativosService, 'updateQtde');
        investimentosUpdateQtdeStub = stub(investimentosService, 'updateQtde');

        clientesGetByCodStub.resolves(investQtdeEnoughMock.cliente);
        ativosGetByCodStub.resolves(investQtdeEnoughMock.ativo);
        investimentosGetByCodStub.resolves(investQtdeEnoughMock.investimento);
        createStub.callsFake(async (input) => ({ ...operacaoFullMock, ...input }));

        operacao = await operacoesService.createVenda(
          investQtdeEnoughMock.operacao as IPostOperacaoFull,
        );
      });

      after(() => {
        clientesUpdateSaldoStub.restore();
        ativosUpdateQtdeStub.restore();
        investimentosUpdateQtdeStub.restore();

        clientesGetByCodStub.reset();
        ativosGetByCodStub.reset();
        investimentosGetByCodStub.reset();
        createStub.reset();
      });

      it('update cash, stock and holdings after the sale', () => {
        expect(clientesUpdateSaldoStub.calledOnceWithExactly(1, 10150)).to.be.true;
        expect(ativosUpdateQtdeStub.calledOnceWithExactly('ABC1', 11)).to.be.true;
        expect(investimentosUpdateQtdeStub.calledOnceWithExactly({
          codCliente: 1, codAtivo: 'ABC1', qtdeAtivo: 90,
        })).to.be.true;
      });

      it('record the unit price of the sale', () => {
        expect(createStub.calledOnceWithExactly({
          ...investQtdeEnoughMock.operacao, valor: 15,
        })).to.be.true;
      });

      it('return an object', () => {
        expect(operacao).to.be.an('object');
      });

      it('return an object with the follow properties: "codOperacao", "data", "codCliente", '
        + '"codAtivo", "qtdeAtivo" and "valor', () => {
        ['codOperacao', 'data', 'codCliente', 'codAtivo', 'qtdeAtivo', 'valor']
          .forEach((property) => {
            expect(operacao).to.have.property(property);
          });
      });
    });
  });
});
