import compraModel from '../models/compra.model.js';

class CompraController {
  async list(req, res, next) {
    try {
      const orders = await compraModel.listPurchaseOrders();
      return res.status(200).json({ success: true, count: orders.length, data: orders });
    } catch (err) {
      next(err);
    }
  }

  async create(req, res, next) {
    try {
      const { prvCiRuc, pleCedula, fechaEntrega, items } = req.body;
      const created = await compraModel.createPurchaseOrder({
        prvCiRuc,
        pleCedula: pleCedula || '1710000001',
        fechaEntrega,
        items,
      });
      return res.status(201).json({
        success: true,
        message: `Orden de compra ${created.codigo} generada en estado PENDIENTE.`,
        data: created,
      });
    } catch (err) {
      next(err);
    }
  }

  async receive(req, res, next) {
    try {
      const { bodCodigo } = req.body || {};
      const updated = await compraModel.receivePurchaseOrder(req.params.id, bodCodigo);
      return res.status(200).json({
        success: true,
        message: `Orden ${updated.codigo} recibida en bodega: lotes creados, stock incrementado y Kardex ING registrado.`,
        data: updated,
      });
    } catch (err) {
      next(err);
    }
  }

  async kardex(req, res, next) {
    try {
      const rows = await compraModel.getKardexMovements(req.query.producto);
      return res.status(200).json({ success: true, count: rows.length, data: rows });
    } catch (err) {
      next(err);
    }
  }
}

export default new CompraController();
