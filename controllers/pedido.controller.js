import pedidoModel from '../models/pedido.model.js';

class PedidoController {
  async create(req, res, next) {
    try {
      const { items, tipoEntrega, metodoPago, cupon, direccion, ciudad, notas, sucursalCodigo } = req.body;
      const order = await pedidoModel.createOrder({
        cliCiRuc: req.user.cli_ci_ruc,
        items,
        tipoEntrega,
        metodoPago,
        cuponCodigo: cupon,
        direccion,
        ciudad,
        notas,
        sucursalCodigo,
      });

      return res.status(201).json({
        success: true,
        message: 'Pedido confirmado y registrado en la base de datos.',
        data: order,
      });
    } catch (err) {
      next(err);
    }
  }

  async getMyOrders(req, res, next) {
    try {
      const orders = await pedidoModel.findByCliente(req.user.cli_ci_ruc);
      return res.status(200).json({
        success: true,
        count: orders.length,
        data: orders,
      });
    } catch (err) {
      next(err);
    }
  }

  async getAll(req, res, next) {
    try {
      const orders = await pedidoModel.findAll();
      return res.status(200).json({
        success: true,
        count: orders.length,
        data: orders,
      });
    } catch (err) {
      next(err);
    }
  }

  async updateStatus(req, res, next) {
    try {
      const { estadoPedido } = req.body;
      const valid = ['PENDIENTE', 'PAGADO', 'EN_PREPARACION', 'ENVIADO', 'ENTREGADO', 'CANCELADO'];
      if (!estadoPedido || !valid.includes(estadoPedido.toUpperCase())) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_STATUS',
            message: `Estado inválido. Valores permitidos: ${valid.join(', ')}`,
          },
        });
      }
      const updated = await pedidoModel.updateStatus(req.params.id, estadoPedido);
      return res.status(200).json({
        success: true,
        message: 'Estado del pedido actualizado.',
        data: updated,
      });
    } catch (err) {
      next(err);
    }
  }
}

export default new PedidoController();
