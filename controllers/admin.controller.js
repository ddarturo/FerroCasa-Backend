import adminModel from '../models/admin.model.js';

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
}

export default new AdminController();
