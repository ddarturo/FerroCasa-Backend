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
      referencia: fac.direccion_cliente?.dir_referencia || '',
      },
      sucursal: fac.sucursal?.suc_descripcion || fac.suc_codigo,
      sucursalCodigo: fac.suc_codigo,
      sucursalDireccion: fac.sucursal?.suc_direccion || '',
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
   * Obtiene el siguiente valor seguro desde secuencia PostgreSQL dentro de la transacción
   */
  async nextSequenceValue(tx, seqName, tableName, colName, minFloor) {
    await tx.$executeRawUnsafe(
      `CREATE SEQUENCE IF NOT EXISTS ${seqName} START WITH ${minFloor + 1} INCREMENT BY 1`
    );
    const lockId = seqName === 'ferrocasa_fac_numero_seq' ? 7101 : 7102;
    await tx.$executeRawUnsafe(`SELECT pg_advisory_xact_lock(${lockId})`);
    const maxRows = await tx.$queryRawUnsafe(
      `SELECT COALESCE(MAX(${colName}), ${minFloor})::bigint AS max_val FROM ${tableName}`
    );
    const maxVal = Number(maxRows?.[0]?.max_val ?? minFloor);
    const seqRows = await tx.$queryRawUnsafe(
      `SELECT setval('${seqName}', GREATEST(nextval('${seqName}'), ${maxVal + 1}), true) AS val`
    );
    return Number(seqRows[0].val);
  }

  /**
   * Crea un pedido completo (FACTURA + DETALLE_FACTURA + descuento atómico multi-bodega + KARDEX)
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
    notas = null,
    sucursalCodigo = null,
  }) {
    if (!cliCiRuc) {
      const err = new Error('El usuario autenticado no tiene un perfil de cliente asociado.');
      err.status = 400;
      throw err;
    }

    // Agrupar ítems repetidos por código de producto + presentación antes de consultar/descontar
    const groupedMap = new Map();
    for (const item of items) {
      const prodCode = String(item.productoId).trim().toUpperCase();
      const presCode = item.presentacionCodigo ? String(item.presentacionCodigo).trim().toUpperCase() : '';
      const groupKey = `${prodCode}::${presCode}`;
      const qty = parseFloat(item.cantidad);
      const prev = groupedMap.get(groupKey);
      groupedMap.set(groupKey, {
        prodCode,
        presCode: presCode || null,
        qty: Number((((prev?.qty || 0) + qty)).toFixed(4)),
      });
    }

    return prisma.$transaction(async (tx) => {
      // 1. Obtener parámetros de empresa (IVA 15%, envío $5, umbral gratis $50)
      const empresa = await tx.empresa.findUnique({ where: { emp_ruc: '1792048592001' } });
      const ivaRate = empresa ? parseFloat(empresa.emp_iva) / 100 : 0.15;
      const baseShipping = empresa ? parseFloat(empresa.emp_costo_envio_base) : 5.0;
      const freeThreshold = empresa ? parseFloat(empresa.emp_umbral_envio_gratis) : 50.0;

      // 2. Validar y calcular ítems agrupados desde BD (nunca confiar en precios del cliente)
      const lineItems = [];
      let subtotal = 0;

      for (const { prodCode, presCode, qty } of groupedMap.values()) {
        const producto = await tx.producto.findFirst({
          where: { prd_codigo: prodCode, prd_estado: 'A' },
          include: {
            presentacion_producto: { where: { prp_estado: 'A' } },
            prod_bodga: true,
          },
        });

        if (!producto) {
          const err = new Error(`El producto '${prodCode}' no existe o está inactivo.`);
          err.status = 404;
          throw err;
        }

        const presentacion = presCode
          ? producto.presentacion_producto.find((pr) => pr.prp_codigo === presCode) || producto.presentacion_producto[0]
          : producto.presentacion_producto[0];
        if (!presentacion) {
          const err = new Error(`El producto '${prodCode}' no tiene presentación de venta configurada.`);
          err.status = 400;
          throw err;
        }

        const allowsFraction =
          producto.prd_es_granel === 'S' || presentacion.prp_permite_fraccion === 'S';
        if (!allowsFraction && !Number.isInteger(qty)) {
          const err = new Error(
            `El producto '${producto.prd_nombre}' se vende por unidades enteras.`
          );
          err.status = 400;
          err.code = 'INVALID_QUANTITY';
          throw err;
        }

        const minPurchase = parseFloat(presentacion.prp_venta_minima || 1);
        if (qty + 1e-9 < minPurchase) {
          const err = new Error(
            `La compra mínima para '${producto.prd_nombre}' es ${minPurchase} ${presentacion.unm_codigo}.`
          );
          err.status = 400;
          err.code = 'MIN_PURCHASE_NOT_MET';
          throw err;
        }

        const bodegasSorted = [...producto.prod_bodga].sort((a, b) =>
          a.bod_codigo === 'BOD1' ? -1 : b.bod_codigo === 'BOD1' ? 1 : a.bod_codigo.localeCompare(b.bod_codigo)
        );
        const totalAvailable = bodegasSorted.reduce(
          (sum, b) => sum + parseFloat(b.prb_existencia || 0),
          0
        );
        const qtyBase = Number((qty * parseFloat(presentacion.prp_factor_conversion)).toFixed(4));

        if (totalAvailable < qtyBase) {
          const err = new Error(
            `Stock insuficiente para '${producto.prd_nombre}'. Disponible: ${totalAvailable}, solicitado: ${qtyBase}.`
          );
          err.status = 409;
          err.code = 'INSUFFICIENT_STOCK';
          throw err;
        }

        const unitPrice = parseFloat(presentacion.prp_precio_venta);
        const lineSubtotal = Number((unitPrice * qty).toFixed(2));
        subtotal += lineSubtotal;

        lineItems.push({
          prd_codigo: producto.prd_codigo,
          prd_nombre: producto.prd_nombre,
          unm_codigo: producto.unm_codigo,
          prp_codigo: presentacion.prp_codigo,
          cantidad: qty,
          cantidadBase: qtyBase,
          precioUni: unitPrice,
          costoUni: parseFloat(producto.prd_precio_compra),
          subtotalLinea: lineSubtotal,
          bodegas: bodegasSorted,
        });
      }

      subtotal = Number(subtotal.toFixed(2));

      // 3. Validar cupón (existencia, estado activo, vigencia y monto mínimo)
      let validCouponCode = null;
      let discount = 0;
      if (cuponCodigo && cuponCodigo.trim()) {
        const cleanCup = cuponCodigo.trim().toUpperCase();
        const cupon = await tx.cupon.findUnique({ where: { cup_codigo: cleanCup } });
        const now = new Date();
        if (
          !cupon ||
          cupon.cup_estado !== 'A' ||
          now < new Date(cupon.cup_fecha_ini) ||
          now > new Date(cupon.cup_fecha_fin)
        ) {
          const err = new Error(`El cupón '${cleanCup}' no es válido o ha expirado.`);
          err.status = 400;
          err.code = 'INVALID_COUPON';
          throw err;
        }
        const minAmount = parseFloat(cupon.cup_monto_minimo || 0);
        if (subtotal < minAmount) {
          const err = new Error(
            `El cupón '${cleanCup}' requiere un consumo mínimo de $${minAmount.toFixed(2)}.`
          );
          err.status = 400;
          err.code = 'COUPON_MIN_NOT_MET';
          throw err;
        }
        validCouponCode = cupon.cup_codigo;
        const pct = parseFloat(cupon.cup_porcentaje) / 100;
        discount = Number((subtotal * pct).toFixed(2));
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

      // 4. Registrar dirección y ciudad si aplica (prioriza ciudades reales de BD)
      let dirCodigo = null;
      if (direccion && direccion.trim()) {
        const cleanCity = String(ciudad || '').trim();
        const cityFirst = cleanCity.split(',')[0].trim();
        let resolvedCiuCodigo = null;

        if (cleanCity) {
          const existingCity = await tx.ciudad.findFirst({
            where: {
              OR: [
                { ciu_codigo: cleanCity.toUpperCase().slice(0, 4) },
                { ciu_nombre: { equals: cleanCity, mode: 'insensitive' } },
                ...(cityFirst ? [{ ciu_nombre: { contains: cityFirst, mode: 'insensitive' } }] : []),
              ],
            },
          });
          if (existingCity) {
            resolvedCiuCodigo = existingCity.ciu_codigo;
          }
        }

        if (!resolvedCiuCodigo) {
          const cityMeta = [
            { match: 'Guayaquil', ciu: 'GYE', pro: 'GU', proName: 'Guayas', ciuName: 'Guayaquil, Guayas', hours: 24 },
            { match: 'Cuenca', ciu: 'CUE', pro: 'AZ', proName: 'Azuay', ciuName: 'Cuenca, Azuay', hours: 48 },
            { match: 'Ambato', ciu: 'AMB', pro: 'TU', proName: 'Tungurahua', ciuName: 'Ambato, Tungurahua', hours: 24 },
            { match: 'Santo Domingo', ciu: 'STO', pro: 'SD', proName: 'Santo Domingo', ciuName: 'Santo Domingo', hours: 24 },
          ];
          let chosen = { ciu: 'UIO', pro: 'PI', proName: 'Pichincha', ciuName: 'Quito, Pichincha', hours: 24 };
          for (const item of cityMeta) {
            if (cleanCity.toLowerCase().includes(item.match.toLowerCase())) {
              chosen = item;
              break;
            }
          }

          await tx.provincia.upsert({
            where: { pro_codigo: chosen.pro },
            update: {},
            create: { pro_codigo: chosen.pro, pro_descripcion: chosen.proName },
          });
          await tx.ciudad.upsert({
            where: { ciu_codigo: chosen.ciu },
            update: {},
            create: {
              ciu_codigo: chosen.ciu,
              pro_codigo: chosen.pro,
              ciu_nombre: chosen.ciuName,
              ciu_tiempo_entrega_h: chosen.hours,
            },
          });
          resolvedCiuCodigo = chosen.ciu;
        }

        const newDir = await tx.direccion_cliente.create({
          data: {
            cli_ci_ruc: cliCiRuc,
            ciu_codigo: resolvedCiuCodigo,
            dir_alias: 'Entrega Web',
            dir_calle_principal: direccion.trim().slice(0, 200),
            dir_referencia: notas ? notas.trim().slice(0, 180) : null,
            dir_es_principal: 'N',
          },
        });
        dirCodigo = newDir.dir_codigo;
      }

      // 5. Resolver sucursal de despacho o retiro en tienda y generar número de factura
      let resolvedSucCodigo = 'SUC-UIO1';
      if (sucursalCodigo && String(sucursalCodigo).trim()) {
        const cleanSuc = String(sucursalCodigo).trim().toUpperCase();
        const foundSuc = await tx.sucursal.findUnique({ where: { suc_codigo: cleanSuc } });
        if (foundSuc) {
          resolvedSucCodigo = foundSuc.suc_codigo;
        }
      } else if (ciudad) {
        const cityFirst = String(ciudad).split(',')[0].trim();
        if (cityFirst) {
          const matchedSuc = await tx.sucursal.findFirst({
            where: {
              suc_permite_retiro: 'S',
              ciudad: { ciu_nombre: { contains: cityFirst, mode: 'insensitive' } },
            },
            orderBy: { suc_codigo: 'asc' },
          });
          if (matchedSuc) resolvedSucCodigo = matchedSuc.suc_codigo;
        }
      }

      const nextFacNum = await this.nextSequenceValue(
        tx,
        'ferrocasa_fac_numero_seq',
        'factura',
        'fac_numero',
        1001
      );

      // 6. Crear factura y detalles
      const factura = await tx.factura.create({
        data: {
          fac_numero: nextFacNum,
          suc_codigo: resolvedSucCodigo,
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

      // 7. Descuento condicional atómico multi-bodega en PROD_BODGA + KARDEX por secuencia
      for (const li of lineItems) {
        let remaining = li.cantidadBase;

        for (const bod of li.bodegas) {
          if (remaining <= 0) break;
          const bodAvail = parseFloat(bod.prb_existencia || 0);
          if (bodAvail <= 0) continue;

          const takeQty = Number(Math.min(remaining, bodAvail).toFixed(3));
          const dec = await tx.prod_bodga.updateMany({
            where: {
              prd_codigo: li.prd_codigo,
              bod_codigo: bod.bod_codigo,
              prb_existencia: { gte: takeQty },
            },
            data: { prb_existencia: { decrement: takeQty } },
          });

          if (dec.count > 0) {
            remaining = Number((remaining - takeQty).toFixed(3));

            // Descontar saldo FIFO en LOTE_ENTRADA si existen lotes recibidos para este producto
            let lotRemaining = takeQty;
            let primaryLotNum = null;
            const openLots = await tx.lote_entrada.findMany({
              where: {
                prd_codigo: li.prd_codigo,
                bod_codigo: bod.bod_codigo,
                lot_saldo: { gt: 0 },
              },
              orderBy: [{ lot_fecha_ingreso: 'asc' }, { lot_numero: 'asc' }],
            });
            for (const lot of openLots) {
              if (lotRemaining <= 0) break;
              const availLot = parseFloat(lot.lot_saldo);
              const consume = Number(Math.min(lotRemaining, availLot).toFixed(4));
              if (consume > 0) {
                if (primaryLotNum === null) primaryLotNum = lot.lot_numero;
                await tx.lote_entrada.update({
                  where: { lot_numero: lot.lot_numero },
                  data: { lot_saldo: { decrement: consume } },
                });
                lotRemaining = Number((lotRemaining - consume).toFixed(4));
              }
            }

            const nextKrdNum = await this.nextSequenceValue(
              tx,
              'ferrocasa_krd_numero_seq',
              'kardex',
              'krd_numero',
              0
            );
            await tx.kardex.create({
              data: {
                krd_numero: nextKrdNum,
                bod_codigo: bod.bod_codigo,
                prd_codigo: li.prd_codigo,
                lot_numero: primaryLotNum,
                unm_codigo: li.unm_codigo,
                trn_codigo: 'VTA',
                fac_numero: factura.fac_numero,
                krd_cantidad: takeQty,
                krd_costo: li.costoUni,
              },
            });
          }
        }

        if (remaining > 0) {
          const err = new Error(
            `Stock concurrente insuficiente para '${li.prd_nombre}'. Intenta nuevamente.`
          );
          err.status = 409;
          err.code = 'INSUFFICIENT_STOCK';
          throw err;
        }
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
    const targetStatus = nuevoEstado.toUpperCase();
    const facId = Number(facNumero);

    const updated = await prisma.$transaction(async (tx) => {
      const current = await tx.factura.findUnique({
        where: { fac_numero: facId },
        include: {
          detalle_factura: {
            include: {
              presentacion_producto: { include: { producto: true } },
            },
          },
        },
      });

      if (!current) {
        const err = new Error('El pedido solicitado no existe.');
        err.status = 404;
        err.code = 'NOT_FOUND';
        throw err;
      }

      if (current.fac_estado_pedido === 'CANCELADO') {
        const err = new Error('Un pedido ya cancelado no puede cambiar de estado.');
        err.status = 409;
        err.code = 'ORDER_ALREADY_CANCELED';
        throw err;
      }

      if (targetStatus === 'CANCELADO') {
        for (const det of current.detalle_factura) {
          const prod = det.presentacion_producto?.producto;
          if (!prod) continue;
          const restoreQty = parseFloat(det.dfa_cantidad_base);

          await tx.prod_bodga.upsert({
            where: { prd_codigo_bod_codigo: { prd_codigo: prod.prd_codigo, bod_codigo: 'BOD1' } },
            update: { prb_existencia: { increment: restoreQty } },
            create: {
              prd_codigo: prod.prd_codigo,
              bod_codigo: 'BOD1',
              prb_existencia: restoreQty,
            },
          });

          const nextKrdNum = await this.nextSequenceValue(
            tx,
            'ferrocasa_krd_numero_seq',
            'kardex',
            'krd_numero',
            0
          );
          await tx.kardex.create({
            data: {
              krd_numero: nextKrdNum,
              bod_codigo: 'BOD1',
              prd_codigo: prod.prd_codigo,
              unm_codigo: prod.unm_codigo,
              trn_codigo: 'ING',
              fac_numero: current.fac_numero,
              krd_cantidad: restoreQty,
              krd_costo: parseFloat(det.dfa_costo_uni || prod.prd_precio_compra || 0),
            },
          });
        }
      }

      return tx.factura.update({
        where: { fac_numero: facId },
        data: {
          fac_estado_pedido: targetStatus,
          ...(targetStatus === 'CANCELADO' ? { fac_estado: 'A' } : {}),
        },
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
    });

    return this.formatOrder(updated);
  }
}

export default new PedidoModel();
