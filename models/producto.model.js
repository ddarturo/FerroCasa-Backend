import Database from './database/Database.js';

const prisma = Database.getInstance().client;

const DEFAULT_IMG =
  'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=700&q=80';

class ProductoModel {
  formatProduct(p) {
    if (!p) return null;
    const stockTotal = (p.prod_bodga || []).reduce(
      (sum, b) => sum + parseFloat(b.prb_existencia || 0),
      0
    );
    const presentaciones = (p.presentacion_producto || []).map((pr) => ({
      codigo: pr.prp_codigo,
      descripcion: pr.prp_descripcion,
      unmCodigo: pr.unm_codigo,
      precioVenta: parseFloat(pr.prp_precio_venta),
      precioAnterior: pr.prp_precio_anterior ? parseFloat(pr.prp_precio_anterior) : null,
      factorConversion: parseFloat(pr.prp_factor_conversion || 1),
      permiteFraccion: pr.prp_permite_fraccion === 'S' || p.prd_es_granel === 'S',
      ventaMinima: parseFloat(pr.prp_venta_minima || 1),
    }));
    const presentacionPrincipal = presentaciones[0] || null;
    const esGranel = p.prd_es_granel === 'S';
    const permiteFraccion = Boolean(presentacionPrincipal?.permiteFraccion || esGranel);
    const ventaMinima = presentacionPrincipal
      ? presentacionPrincipal.ventaMinima
      : permiteFraccion
        ? 0.25
        : 1;

    return {
      id: p.prd_codigo,
      codigo: p.prd_codigo,
      nombre: p.prd_nombre,
      descripcionCorta: p.prd_desc_corta || '',
      descripcion: p.prd_descripcion,
      imagen: p.prd_imagen_url || DEFAULT_IMG,
      badge: p.prd_badge ? p.prd_badge.toLowerCase() : '',
      precio: parseFloat(p.prd_precio_venta),
      precioAnterior: p.prd_precio_ven_ant ? parseFloat(p.prd_precio_ven_ant) : null,
      precioCompra: parseFloat(p.prd_precio_compra),
      stock: Number(stockTotal.toFixed(3)),
      stockMinimo: parseFloat(p.prd_stock_min || 0),
      categoria: p.categoria?.cat_nombre || p.cat_codigo,
      catCodigo: p.cat_codigo,
      marca: p.marca?.mar_nombre || p.mar_codigo,
      marCodigo: p.mar_codigo,
      unidad: p.unidad_medida?.unm_abreviatura || p.unm_codigo,
      unmCodigo: presentacionPrincipal?.unmCodigo || p.unm_codigo,
      unidadPermiteDecimal: p.unidad_medida?.unm_permite_decimal === 'S',
      esGranel,
      permiteFraccion,
      ventaMinima,
      calificacion: parseFloat(p.prd_calificacion || 4.5),
      presentacionCodigo: presentacionPrincipal?.codigo || null,
      presentaciones,
      specs: (p.especificacion_producto || []).map((s) => ({
        label: s.esp_etiqueta,
        value: s.esp_valor,
      })),
    };
  }

  async findAll({ categoria, q, maxPrice, onlyStock, sort, limit = 9, offset = 0 } = {}) {
    const where = { prd_estado: 'A' };

    if (categoria && categoria.toLowerCase() !== 'all') {
      where.OR = [
        { cat_codigo: categoria.toUpperCase() },
        { categoria: { cat_nombre: { equals: categoria, mode: 'insensitive' } } },
      ];
    }

    if (q && q.trim()) {
      const term = q.trim();
      where.AND = [
        {
          OR: [
            { prd_nombre: { contains: term, mode: 'insensitive' } },
            { prd_descripcion: { contains: term, mode: 'insensitive' } },
            { prd_codigo: { contains: term, mode: 'insensitive' } },
            { categoria: { cat_nombre: { contains: term, mode: 'insensitive' } } },
            { marca: { mar_nombre: { contains: term, mode: 'insensitive' } } },
          ],
        },
      ];
    }

    if (maxPrice !== undefined && !isNaN(parseFloat(maxPrice))) {
      where.prd_precio_venta = { lte: parseFloat(maxPrice) };
    }

    if (onlyStock === 'true' || onlyStock === true) {
      where.prod_bodga = {
        some: {
          prb_existencia: { gt: 0 },
        },
      };
    }

    let orderBy = { prd_codigo: 'asc' };
    if (sort === 'price-asc') orderBy = { prd_precio_venta: 'asc' };
    if (sort === 'price-desc') orderBy = { prd_precio_venta: 'desc' };
    if (sort === 'rating-desc') orderBy = { prd_calificacion: 'desc' };

    const [total, rows] = await Promise.all([
      prisma.producto.count({ where }),
      prisma.producto.findMany({
        where,
        orderBy,
        skip: offset,
        take: limit,
        include: {
          categoria: true,
          marca: true,
          unidad_medida: true,
          prod_bodga: true,
          presentacion_producto: { where: { prp_estado: 'A' } },
          especificacion_producto: true,
        },
      }),
    ]);

    return {
      total,
      items: rows.map((r) => this.formatProduct(r)),
    };
  }

  async findById(idOrCode) {
    const code = String(idOrCode).trim().toUpperCase();
    let row = await prisma.producto.findFirst({
      where: { prd_codigo: code, prd_estado: 'A' },
      include: {
        categoria: true,
        marca: true,
        unidad_medida: true,
        prod_bodga: true,
        presentacion_producto: { where: { prp_estado: 'A' } },
        especificacion_producto: true,
      },
    });

    // Compatibilidad si alguien consulta por índice numérico (ej. /api/productos/1)
    if (!row && /^\d+$/.test(code)) {
      const idx = parseInt(code, 10) - 1;
      if (idx >= 0) {
        const list = await prisma.producto.findMany({
          where: { prd_estado: 'A' },
          orderBy: { prd_codigo: 'asc' },
          skip: idx,
          take: 1,
          include: {
            categoria: true,
            marca: true,
            unidad_medida: true,
            prod_bodga: true,
            presentacion_producto: { where: { prp_estado: 'A' } },
            especificacion_producto: true,
          },
        });
        row = list[0] || null;
      }
    }

    return this.formatProduct(row);
  }

  async resolveCategoria(catInput) {
    if (!catInput) return 'HERR';
    const clean = catInput.trim();
    const found = await prisma.categoria.findFirst({
      where: {
        OR: [
          { cat_codigo: clean.toUpperCase() },
          { cat_nombre: { equals: clean, mode: 'insensitive' } },
        ],
      },
    });
    if (!found) {
      const err = new Error(`La categoría '${clean}' no existe.`);
      err.status = 400;
      err.code = 'INVALID_CATEGORY';
      throw err;
    }
    return found.cat_codigo;
  }

  async resolveMarca(marInput) {
    if (!marInput) return 'FERR';
    const clean = marInput.trim();
    const found = await prisma.marca.findFirst({
      where: {
        OR: [
          { mar_codigo: clean.toUpperCase() },
          { mar_nombre: { equals: clean, mode: 'insensitive' } },
        ],
      },
    });
    if (!found) {
      const err = new Error(`La marca '${clean}' no existe.`);
      err.status = 400;
      err.code = 'INVALID_MARCA';
      throw err;
    }
    return found.mar_codigo;
  }

  async resolveUnidad(unmInput) {
    if (!unmInput) return 'UND';
    const clean = unmInput.trim().toUpperCase();
    const found = await prisma.unidad_medida.findUnique({ where: { unm_codigo: clean } });
    if (!found) {
      const err = new Error(`La unidad de medida '${clean}' no existe.`);
      err.status = 400;
      err.code = 'INVALID_UNIT';
      throw err;
    }
    return found.unm_codigo;
  }

  async create(data) {
    const codigo = (data.codigo || `PRD-${Date.now().toString().slice(-6)}`).toUpperCase();
    const catCodigo = await this.resolveCategoria(data.categoria || data.catCodigo);
    const marCodigo = await this.resolveMarca(data.marca || data.marCodigo);
    const unmCodigo = await this.resolveUnidad(data.unmCodigo);
    const precio = parseFloat(data.precio);
    const stock = Number((parseFloat(data.stock) || 0).toFixed(4));
    const esGranel =
      data.esGranel === true || String(data.esGranel || '').toUpperCase() === 'S' ? 'S' : 'N';
    const permiteFraccion =
      data.permiteFraccion !== undefined
        ? data.permiteFraccion === true || String(data.permiteFraccion).toUpperCase() === 'S'
          ? 'S'
          : 'N'
        : esGranel;
    const ventaMinima =
      data.ventaMinima !== undefined && parseFloat(data.ventaMinima) > 0
        ? Number(parseFloat(data.ventaMinima).toFixed(4))
        : permiteFraccion === 'S'
          ? 0.25
          : 1;

    const validBadges = ['NUEVO', 'BESTSELLER', 'OFERTA', 'GRANEL'];
    const rawBadge = data.badge ? data.badge.toUpperCase() : null;
    const badge = validBadges.includes(rawBadge) ? rawBadge : null;

    const created = await prisma.$transaction(async (tx) => {
      const prod = await tx.producto.create({
        data: {
          prd_codigo: codigo,
          unm_codigo: unmCodigo,
          cat_codigo: catCodigo,
          mar_codigo: marCodigo,
          prd_codigo_barra: `786${Date.now().toString().slice(-10)}`,
          prd_nombre: data.nombre.trim(),
          prd_desc_corta: (data.descripcionCorta || data.descripcion || data.nombre).slice(0, 240),
          prd_descripcion: (data.descripcion || data.nombre).trim(),
          prd_imagen_url: data.imagen || DEFAULT_IMG,
          prd_badge: badge,
          prd_precio_compra: Number((precio * 0.7).toFixed(2)),
          prd_precio_venta: precio,
          prd_precio_ven_ant: data.precioAnterior ? parseFloat(data.precioAnterior) : null,
          prd_es_granel: esGranel,
          prd_stock_min: 5,
          prd_calificacion: 4.7,
          prd_estado: 'A',
        },
      });

      await tx.presentacion_producto.create({
        data: {
          prp_codigo: `PRP-${codigo}`,
          prd_codigo: codigo,
          unm_codigo: unmCodigo,
          prp_descripcion: `Presentación estándar (${unmCodigo})`,
          prp_factor_conversion: 1,
          prp_precio_venta: precio,
          prp_permite_fraccion: permiteFraccion,
          prp_venta_minima: ventaMinima,
          prp_estado: 'A',
        },
      });

      await tx.prod_bodga.create({
        data: {
          prd_codigo: codigo,
          bod_codigo: 'BOD1',
          prb_existencia: stock,
          prb_ubicacion_pasillo: 'Pasillo Web',
        },
      });

      return tx.producto.findUnique({
        where: { prd_codigo: prod.prd_codigo },
        include: {
          categoria: true,
          marca: true,
          unidad_medida: true,
          prod_bodga: true,
          presentacion_producto: true,
          especificacion_producto: true,
        },
      });
    });

    return this.formatProduct(created);
  }

  async update(idOrCode, data) {
    const existing = await this.findById(idOrCode);
    if (!existing) return null;

    const codigo = existing.codigo;
    const catCodigo = data.categoria || data.catCodigo
      ? await this.resolveCategoria(data.categoria || data.catCodigo)
      : undefined;
    const marCodigo = data.marca || data.marCodigo
      ? await this.resolveMarca(data.marca || data.marCodigo)
      : undefined;
    const unmCodigo = data.unmCodigo ? await this.resolveUnidad(data.unmCodigo) : undefined;

    const validBadges = ['NUEVO', 'BESTSELLER', 'OFERTA', 'GRANEL'];
    let badgeUpdate = undefined;
    if (data.badge !== undefined) {
      const up = String(data.badge || '').toUpperCase();
      badgeUpdate = validBadges.includes(up) ? up : null;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updateData = {};
      if (data.nombre !== undefined) updateData.prd_nombre = data.nombre.trim();
      if (data.descripcion !== undefined) updateData.prd_descripcion = data.descripcion.trim();
      if (data.descripcionCorta !== undefined) updateData.prd_desc_corta = data.descripcionCorta.trim();
      if (data.imagen !== undefined) updateData.prd_imagen_url = data.imagen || DEFAULT_IMG;
      if (catCodigo) updateData.cat_codigo = catCodigo;
      if (marCodigo) updateData.mar_codigo = marCodigo;
      if (unmCodigo) updateData.unm_codigo = unmCodigo;
      if (badgeUpdate !== undefined) updateData.prd_badge = badgeUpdate;
      if (data.esGranel !== undefined) {
        updateData.prd_es_granel =
          data.esGranel === true || String(data.esGranel).toUpperCase() === 'S' ? 'S' : 'N';
      }

      const presUpdate = {};
      if (unmCodigo) presUpdate.unm_codigo = unmCodigo;
      if (data.precio !== undefined) {
        const p = parseFloat(data.precio);
        updateData.prd_precio_venta = p;
        presUpdate.prp_precio_venta = p;
      }
      if (data.permiteFraccion !== undefined || data.esGranel !== undefined) {
        const rawFrac = data.permiteFraccion !== undefined ? data.permiteFraccion : data.esGranel;
        presUpdate.prp_permite_fraccion =
          rawFrac === true || String(rawFrac).toUpperCase() === 'S' ? 'S' : 'N';
      }
      if (data.ventaMinima !== undefined && parseFloat(data.ventaMinima) > 0) {
        presUpdate.prp_venta_minima = Number(parseFloat(data.ventaMinima).toFixed(4));
      }

      if (Object.keys(presUpdate).length > 0) {
        await tx.presentacion_producto.updateMany({
          where: { prd_codigo: codigo },
          data: presUpdate,
        });
      }

      if (Object.keys(updateData).length > 0) {
        await tx.producto.update({
          where: { prd_codigo: codigo },
          data: updateData,
        });
      }

      if (data.stock !== undefined) {
        const parsedStock = Number((parseFloat(data.stock) || 0).toFixed(4));
        await tx.prod_bodga.upsert({
          where: { prd_codigo_bod_codigo: { prd_codigo: codigo, bod_codigo: 'BOD1' } },
          update: { prb_existencia: parsedStock },
          create: {
            prd_codigo: codigo,
            bod_codigo: 'BOD1',
            prb_existencia: parsedStock,
          },
        });
      }

      return tx.producto.findUnique({
        where: { prd_codigo: codigo },
        include: {
          categoria: true,
          marca: true,
          unidad_medida: true,
          prod_bodga: true,
          presentacion_producto: true,
          especificacion_producto: true,
        },
      });
    });

    return this.formatProduct(updated);
  }

  async remove(idOrCode) {
    const existing = await this.findById(idOrCode);
    if (!existing) return null;

    const codigo = existing.codigo;

    // Verificar si tiene detalles de factura o kardex asociados (integridad referencial)
    const refs = await prisma.detalle_factura.count({
      where: { presentacion_producto: { prd_codigo: codigo } },
    });

    if (refs > 0) {
      // Desactivación lógica para preservar integridad de facturas históricas
      await prisma.producto.update({
        where: { prd_codigo: codigo },
        data: { prd_estado: 'I' },
      });
      return { codigo, mode: 'soft-delete' };
    }

    await prisma.$transaction(async (tx) => {
      await tx.kardex.deleteMany({ where: { prd_codigo: codigo } });
      await tx.prod_bodga.deleteMany({ where: { prd_codigo: codigo } });
      await tx.presentacion_producto.deleteMany({ where: { prd_codigo: codigo } });
      await tx.especificacion_producto.deleteMany({ where: { prd_codigo: codigo } });
      await tx.producto.delete({ where: { prd_codigo: codigo } });
    });

    return { codigo, mode: 'hard-delete' };
  }
}

export default new ProductoModel();
