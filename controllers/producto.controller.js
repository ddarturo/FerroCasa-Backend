import productoModel from '../models/producto.model.js';

class ProductoController {
  async getAll(req, res, next) {
    try {
      const { limit, offset, page } = req.pagination || { limit: 9, offset: 0, page: 1 };
      const { categoria, q, maxPrice, onlyStock, sort } = req.query;

      const { total, items } = await productoModel.findAll({
        categoria,
        q,
        maxPrice,
        onlyStock,
        sort,
        limit,
        offset,
      });

      const totalPages = Math.ceil(total / limit) || 1;

      return res.status(200).json({
        success: true,
        count: items.length,
        data: items,
        pagination: {
          totalItems: total,
          itemsPerPage: limit,
          currentPage: page,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  async getById(req, res, next) {
    try {
      const producto = await productoModel.findById(req.params.id);
      if (!producto) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'PRODUCT_NOT_FOUND',
            message: `No se encontró el producto '${req.params.id}'.`,
          },
        });
      }
      return res.status(200).json({
        success: true,
        data: producto,
      });
    } catch (err) {
      next(err);
    }
  }

  async create(req, res, next) {
    try {
      const created = await productoModel.create(req.body);
      return res.status(201).json({
        success: true,
        message: 'Producto creado exitosamente.',
        data: created,
      });
    } catch (err) {
      next(err);
    }
  }

  async update(req, res, next) {
    try {
      const updated = await productoModel.update(req.params.id, req.body);
      if (!updated) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'PRODUCT_NOT_FOUND',
            message: `No se encontró el producto '${req.params.id}' para actualizar.`,
          },
        });
      }
      return res.status(200).json({
        success: true,
        message: 'Producto actualizado exitosamente.',
        data: updated,
      });
    } catch (err) {
      next(err);
    }
  }

  async remove(req, res, next) {
    try {
      const result = await productoModel.remove(req.params.id);
      if (!result) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'PRODUCT_NOT_FOUND',
            message: `No se encontró el producto '${req.params.id}' para eliminar.`,
          },
        });
      }
      return res.status(200).json({
        success: true,
        message: 'Producto eliminado exitosamente.',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
}

export default new ProductoController();
