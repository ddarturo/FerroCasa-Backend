import adminModel from '../models/admin.model.js';
import adminEntityModel from '../models/adminEntity.model.js';

class AdminController {
  async getAllTables(req, res, next) {
    try {
      const tables = await adminModel.getTablesData();
      return res.status(200).json({
        success: true,
        data: tables,
      });
    } catch (err) {
      next(err);
    }
  }

  async getSchema(req, res, next) {
    try {
      const schema = await adminEntityModel.getFullSchemaWithCounts();
      return res.status(200).json({ success: true, data: schema });
    } catch (err) {
      next(err);
    }
  }

  async listEntity(req, res, next) {
    try {
      const data = await adminEntityModel.listEntity(req.params.entity);
      return res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async createEntity(req, res, next) {
    try {
      const created = await adminEntityModel.createEntity(req.params.entity, req.body);
      return res.status(201).json({
        success: true,
        message: 'Registro creado exitosamente.',
        data: created,
      });
    } catch (err) {
      next(err);
    }
  }

  async updateEntity(req, res, next) {
    try {
      const updated = await adminEntityModel.updateEntity(req.params.entity, req.params.id, req.body);
      return res.status(200).json({
        success: true,
        message: 'Registro actualizado exitosamente.',
        data: updated,
      });
    } catch (err) {
      next(err);
    }
  }

  async deleteEntity(req, res, next) {
    try {
      const deleted = await adminEntityModel.deleteEntity(req.params.entity, req.params.id);
      return res.status(200).json({
        success: true,
        message: 'Registro eliminado exitosamente.',
        data: deleted,
      });
    } catch (err) {
      next(err);
    }
  }
}

export default new AdminController();
