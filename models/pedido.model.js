import Database from './database/Database.js';

const prisma = Database.getInstance().client;

class PedidoModel {
  formatOrder(fac) {
    if (!fac) return null;
    const facNum = Number(fac.fac_numero);
    return {
      id: facNum,
      orderNumber: `FC-2026-${String(facNum).padStart(6, '0')}`,
      fecha: fac.fac_fecha,
      cliente: {
        cedula: fac.cli_ci_ruc,
        nombre: fac.cliente?.cli_nombre || 'Cliente FerroCasa',
        correo: fac.cliente?.cli_correo || '',
        telefono: fac.cliente?.cli_telefono || '',
        direccion: fac.direccion_cliente?.dir_calle_principal || fac.cliente?.cli_direccion || '',
      },
      sucursal: fac.sucursal?.suc_descripcion || fac.suc_codigo,
      tipoEntrega: fac.fac_tipo_entrega,
      metodoPago: fac.fac_metodo_pago,
      cupon: fac.cup_codigo || null,
      subtotal: parseFloat(fac.fac_subtotal),
      descuento: parseFloat(fac.fac_descuento),
      iva: parseFloat(fac.fac_iva),
      costoEnvio: parseFloat(fac.fac_costo_envio),
      total: parseFloat(fac.fac_total),
      estadoPedido: fac.fac_estado_pedido,
      items: (fac.detalle_factura || []).map((d) => ({
        productoId: d.presentacion_producto?.prd_codigo || d.prp_codigo,
        presentacionCodigo: d.prp_codigo,
        nombre: d.presentacion_producto?.producto?.prd_nombre || d.prp_codigo,
        imagen: d.presentacion_producto?.producto?.prd_imagen_url || '',
        cantidad: parseFloat(d.dfa_cantidad),
        precioUnitario: parseFloat(d.dfa_precio_uni),
        subtotalLinea: parseFloat(d.dfa_subtotal_linea),
      })),
    };
  }

  /**
   * Crea un pedido completo (FACTURA + DETALLE_FACTURA + descuento de stock PROD_BODGA + KARDEX)
   * Todo calculado en el servidor dentro de una transacción atómica (OWASP A04).
   */
  async createOrder({
    cliCiRuc,
    items,
    tipoEntrega = 'DOMICILIO',
    metodoPago = 'TARJETA',
    cuponCodigo = null,
    direccion = null,
    ciudad = 'Quito, Pichincha',
  }) {
    if (!cliCiRuc) {
      const err = new Error('El usuario autenticado no tiene un perfil de cliente asociado.');
      err.status = 400;
      throw err;
    }

    return prisma.$transaction(async (tx) => {
      // 1. Obtener parámetros de empresa (IVA 15%, envío $5, umbral gratis $50)
      const empresa = await tx.empresa.findUnique({ where: { emp_ruc: '1792048592001' } });
      const ivaRate = empresa ? parseFloat(empresa.emp_iva) / 100 : 0.15;
      const baseShipping = empresa ? parseFloat(empresa.emp_costo_envio_base) : 5.0;
      const freeThreshold = empresa ? parseFloat(empresa.emp_umbral_envio_gratis) : 50.0;

      // 2. Validar y agrupar items del carrito desde BD (nunca confiar en precios del cliente)
      const lineItems = [];
      let subtotal = 0;

      for (const item of items) {
        const prodCode = String(item.productoId).trim().toUpperCase();
        const qty = parseFloat(item.cantidad);

        const producto = await tx.producto.findFirst({
          where: { prd_codigo: prodCode, prd_estado: 'A' },
          include: {
            presentacion_producto: { where: { prp_estado: 'A' } },
            prod_bodga: { where: { bod_codigo: 'BOD1' } },
          },
        });

        if (!producto) {
          const err = new Error(`El producto '${prodCode}' no existe o está inactivo.`);
          err.status = 404;
          throw err;
        }

        const presentacion = producto.presentacion_producto[0];
        if (!presentacion) {
          const err = new Error(`El producto '${prodCode}' no tiene presentación de venta configurada.`);
          err.status = 400;
          throw err;
        }

        const bodegaStock = producto.prod_bodga[0];
        const available = bodegaStock ? parseFloat(bodegaStock.prb_existencia) : 0;
        const qtyBase = qty * parseFloat(presentacion.prp_factor_conversion);

        if (available < qtyBase) {
          const err = new Error(
            `Stock insuficiente para '${producto.prd_nombre}'. Disponible: ${available}, solicitado: ${qtyBase}.`
          );
          err.status = 409;
          throw err;
        }

        const unitPrice = parseFloat(presentacion.prp_precio_venta);
        const lineSubtotal = Number((unitPrice * qty).toFixed(2));
        subtotal += lineSubtotal;

        lineItems.push({
          prd_codigo: producto.prd_codigo,
          unm_codigo: producto.unm_codigo,
          prp_codigo: presentacion.prp_codigo,
          cantidad: qty,
          cantidadBase: qtyBase,
          precioUni: unitPrice,
          costoUni: parseFloat(producto.prd_precio_compra),
          subtotalLinea: lineSubtotal,
        });
      }

      subtotal = Number(subtotal.toFixed(2));

      // 3. Validar cupón en BD si se envió alguno
      let validCouponCode = null;
      let discount = 0;
      if (cuponCodigo && cuponCodigo.trim()) {
        const cleanCup = cuponCodigo.trim().toUpperCase();
        const cupon = await tx.cupon.findFirst({
          where: { cup_codigo: cleanCup, cup_estado: 'A' },
        });
        if (cupon) {
          validCouponCode = cupon.cup_codigo;
          const pct = parseFloat(cupon.cup_porcentaje) / 100;
          discount = Number((subtotal * pct).toFixed(2));
        }
      }

      const taxableBase = Math.max(0, subtotal - discount);
      const iva = Number((taxableBase * ivaRate).toFixed(2));
      const shipping =
        tipoEntrega === 'RETIRO_TIENDA' ||
        taxableBase >= freeThreshold ||
        validCouponCode === 'ENVIOGRATIS' ||
        taxableBase === 0
          ? 0
          : baseShipping;
      const total = Number((taxableBase + iva + shipping).toFixed(2));

      // 4. Registrar dirección si fue enviada
      let dirCodigo = null;
      if (direccion && direccion.trim()) {
        const cityMap = {
          Guayaquil: 'GYE',
          Cuenca: 'CUE',
          Ambato: 'AMB',
        };
        let ciuCodigo = 'UIO';
        for (const [key, val] of Object.entries(cityMap)) {
          if (ciudad.includes(key)) ciuCodigo = val;
        }
        const newDir = await tx.direccion_cliente.create({
          data: {
            cli_ci_ruc: cliCiRuc,
            ciu_codigo: ciuCodigo,
            dir_alias: 'Entrega Web',
            dir_calle_principal: direccion.trim().slice(0, 200),
            dir_es_principal: 'N',
          },
        });
        dirCodigo = newDir.dir_codigo;
      }

      // 5. Generar siguiente número secuencial de factura
      const maxFac = await tx.factura.aggregate({ _max: { fac_numero: true } });
      const nextFacNum = maxFac._max.fac_numero ? Number(maxFac._max.fac_numero) + 1 : 1001;

      // 6. Crear factura y detalles
      const factura = await tx.factura.create({
        data: {
          fac_numero: nextFacNum,
          suc_codigo: 'SUC-UIO1',
          cli_ci_ruc: cliCiRuc,
          dir_codigo: dirCodigo,
          cup_codigo: validCouponCode,
          fac_tipo_entrega: tipoEntrega,
          fac_metodo_pago: metodoPago,
          fac_subtotal: subtotal,
          fac_descuento: discount,
          fac_iva: iva,
          fac_costo_envio: shipping,
          fac_total: total,
          fac_estado_pedido: 'PAGADO',
          fac_estado: 'V',
          detalle_factura: {
            create: lineItems.map((li) => ({
              prp_codigo: li.prp_codigo,
              dfa_cantidad: li.cantidad,
              dfa_cantidad_base: li.cantidadBase,
              dfa_precio_uni: li.precioUni,
              dfa_costo_uni: li.costoUni,
              dfa_subtotal_linea: li.subtotalLinea,
            })),
          },
        },
      });

      // 7. Descontar stock en PROD_BODGA y registrar egreso en KARDEX
      const maxKrd = await tx.kardex.aggregate({ _max: { krd_numero: true } });
      let nextKrdNum = maxKrd._max.krd_numero ? Number(maxKrd._max.krd_numero) + 1 : 1;

      for (const li of lineItems) {
        await tx.prod_bodga.update({
          where: { prd_codigo_bod_codigo: { prd_codigo: li.prd_codigo, bod_codigo: 'BOD1' } },
          data: { prb_existencia: { decrement: li.cantidadBase } },
        });

        await tx.kardex.create({
          data: {
            krd_numero: nextKrdNum++,
            bod_codigo: 'BOD1',
            prd_codigo: li.prd_codigo,
            unm_codigo: li.unm_codigo,
            trn_codigo: 'VTA',
            fac_numero: factura.fac_numero,
            krd_cantidad: li.cantidadBase,
            krd_costo: li.costoUni,
          },
        });
      }

      const fullOrder = await tx.factura.findUnique({
        where: { fac_numero: factura.fac_numero },
        include: {
          cliente: true,
          sucursal: true,
          direccion_cliente: true,
          detalle_factura: {
            include: {
              presentacion_producto: {
                include: { producto: true },
              },
            },
          },
        },
      });

      return this.formatOrder(fullOrder);
    });
  }

  async findByCliente(cliCiRuc) {
    if (!cliCiRuc) return [];
    const rows = await prisma.factura.findMany({
      where: { cli_ci_ruc: cliCiRuc },
      orderBy: { fac_fecha: 'desc' },
      include: {
        cliente: true,
        sucursal: true,
        direccion_cliente: true,
        detalle_factura: {
          include: {
            presentacion_producto: {
              include: { producto: true },
            },
          },
        },
      },
    });
    return rows.map((r) => this.formatOrder(r));
  }

  async findAll() {
    const rows = await prisma.factura.findMany({
      orderBy: { fac_fecha: 'desc' },
      include: {
        cliente: true,
        sucursal: true,
        direccion_cliente: true,
        detalle_factura: {
          include: {
            presentacion_producto: {
              include: { producto: true },
            },
          },
        },
      },
    });
    return rows.map((r) => this.formatOrder(r));
  }

  async updateStatus(facNumero, nuevoEstado) {
    const updated = await prisma.factura.update({
      where: { fac_numero: Number(facNumero) },
      data: { fac_estado_pedido: nuevoEstado.toUpperCase() },
      include: {
        cliente: true,
        sucursal: true,
        direccion_cliente: true,
        detalle_factura: {
          include: {
            presentacion_producto: {
              include: { producto: true },
            },
          },
        },
      },
    });
    return this.formatOrder(updated);
  }
}

export default new PedidoModel();
