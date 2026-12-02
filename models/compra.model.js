import Database from './database/Database.js';

const prisma = Database.getInstance().client;

class CompraModel {
  async nextSeq(tx, seqName, tableName, colName, minFloor, lockId) {
    await tx.$executeRawUnsafe(
      `CREATE SEQUENCE IF NOT EXISTS ${seqName} START WITH ${minFloor + 1} INCREMENT BY 1`
    );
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

  formatPurchaseOrder(oc) {
    if (!oc) return null;
    const num = Number(oc.orc_numero);
    const estadoLabels = { P: 'PENDIENTE', A: 'APROBADA', R: 'RECIBIDA' };
    return {
      numero: num,
      codigo: `OC-${String(num).padStart(4, '0')}`,
      proveedorRuc: oc.prv_ci_ruc,
      proveedorNombre: oc.proveedor?.prv_nombre || oc.prv_ci_ruc,
      empleadoCedula: oc.ple_cedula,
      empleadoNombre: oc.empleado?.ple_nombre || oc.ple_cedula,
      fechaCompra: oc.orc_fecha_com,
      fechaEntrega: oc.orc_fecha_entrega,
      estado: oc.orc_estado,
      estadoLabel: estadoLabels[oc.orc_estado] || oc.orc_estado,
      monto: parseFloat(oc.orc_monto),
      items: (oc.prod_ordencompra || []).map((it) => ({
        productoCodigo: it.prd_codigo,
        productoNombre: it.producto?.prd_nombre || it.prd_codigo,
        cantidad: parseFloat(it.por_cantidad),
        costoUnitario: parseFloat(it.producto?.prd_precio_compra || 0),
      })),
      lotes: (oc.lote_entrada || []).map((l) => ({
        lotNumero: Number(l.lot_numero),
        bodega: l.bod_codigo,
        productoCodigo: l.prd_codigo,
        cantidad: parseFloat(l.lot_cantidad),
        costoUnitario: parseFloat(l.lot_costo_unit),
        saldo: parseFloat(l.lot_saldo),
        fechaIngreso: l.lot_fecha_ingreso,
      })),
    };
  }

  async listPurchaseOrders() {
    const rows = await prisma.orden_compra.findMany({
      orderBy: { orc_numero: 'desc' },
      include: {
        proveedor: true,
        empleado: true,
        prod_ordencompra: { include: { producto: true } },
        lote_entrada: true,
      },
    });
    return rows.map((r) => this.formatPurchaseOrder(r));
  }

  async createPurchaseOrder({ prvCiRuc, pleCedula, fechaEntrega, items }) {
    const cleanPrv = String(prvCiRuc).trim().toUpperCase();
    const cleanEmp = String(pleCedula).trim().toUpperCase();

    // Agrupar productos repetidos
    const grouped = new Map();
    for (const it of items) {
      const code = String(it.productoId || it.prd_codigo).trim().toUpperCase();
      const qty = parseFloat(it.cantidad);
      const customCost = it.costoUnitario !== undefined ? parseFloat(it.costoUnitario) : null;
      const prev = grouped.get(code) || { qty: 0, customCost };
      grouped.set(code, { qty: prev.qty + qty, customCost: customCost ?? prev.customCost });
    }

    return prisma.$transaction(async (tx) => {
      const [prv, emp] = await Promise.all([
        tx.proveedor.findUnique({ where: { prv_ci_ruc: cleanPrv } }),
        tx.empleado.findUnique({ where: { ple_cedula: cleanEmp } }),
      ]);
      if (!prv) {
        const err = new Error(`El proveedor '${cleanPrv}' no existe.`);
        err.status = 404;
        throw err;
      }
      if (!emp) {
        const err = new Error(`El empleado '${cleanEmp}' no existe.`);
        err.status = 404;
        throw err;
      }

      let montoTotal = 0;
      const orderLines = [];

      for (const [prdCode, info] of grouped.entries()) {
        const prod = await tx.producto.findFirst({
          where: { prd_codigo: prdCode, prd_estado: 'A' },
        });
        if (!prod) {
          const err = new Error(`Producto '${prdCode}' no encontrado o inactivo.`);
          err.status = 404;
          throw err;
        }
        const unitCost =
          info.customCost !== null && !Number.isNaN(info.customCost) && info.customCost >= 0
            ? info.customCost
            : parseFloat(prod.prd_precio_compra);

        if (info.customCost !== null && info.customCost !== parseFloat(prod.prd_precio_compra)) {
          await tx.producto.update({
            where: { prd_codigo: prdCode },
            data: { prd_precio_compra: unitCost },
          });
        }

        // Registrar vínculo proveedor-producto si no existía
        await tx.prove_prod.upsert({
          where: { prd_codigo_prv_ci_ruc: { prd_codigo: prdCode, prv_ci_ruc: cleanPrv } },
          update: {},
          create: { prd_codigo: prdCode, prv_ci_ruc: cleanPrv },
        });

        montoTotal += unitCost * info.qty;
        orderLines.push({ prd_codigo: prdCode, por_cantidad: info.qty });
      }

      const nextOrc = await this.nextSeq(
        tx,
        'ferrocasa_orc_numero_seq',
        'orden_compra',
        'orc_numero',
        100,
        7201
      );

      const now = new Date();
      const deliveryDate = fechaEntrega
        ? new Date(fechaEntrega)
        : new Date(now.getTime() + (prv.prv_dias_entrega || 2) * 86400000);

      const created = await tx.orden_compra.create({
        data: {
          orc_numero: nextOrc,
          prv_ci_ruc: cleanPrv,
          ple_cedula: cleanEmp,
          orc_fecha_com: now,
          orc_fecha_entrega: deliveryDate,
          orc_estado: 'P',
          orc_monto: Number(montoTotal.toFixed(2)),
          prod_ordencompra: {
            create: orderLines,
          },
        },
        include: {
          proveedor: true,
          empleado: true,
          prod_ordencompra: { include: { producto: true } },
          lote_entrada: true,
        },
      });

      return this.formatPurchaseOrder(created);
    });
  }

  /**
   * Flujo completo de ingreso a bodega:
   * ORDEN_COMPRA ('R') -> LOTE_ENTRADA -> PROD_BODGA (+stock) -> KARDEX ('ING')
   */
  async receivePurchaseOrder(orcNumero, bodCodigo = 'BOD1') {
    const cleanBod = String(bodCodigo || 'BOD1').trim().toUpperCase();
    const num = Number(orcNumero);

    return prisma.$transaction(async (tx) => {
      const bodega = await tx.bodega.findUnique({ where: { bod_codigo: cleanBod } });
      if (!bodega) {
        const err = new Error(`La bodega '${cleanBod}' no existe.`);
        err.status = 404;
        throw err;
      }

      const oc = await tx.orden_compra.findUnique({
        where: { orc_numero: num },
        include: {
          prod_ordencompra: { include: { producto: true } },
        },
      });
      if (!oc) {
        const err = new Error(`La orden de compra #${num} no existe.`);
        err.status = 404;
        throw err;
      }
      if (oc.orc_estado === 'R') {
        const err = new Error(`La orden de compra #${num} ya fue recibida en bodega.`);
        err.status = 409;
        err.code = 'PURCHASE_ALREADY_RECEIVED';
        throw err;
      }

      // Asegurar transacción 'ING'
      await tx.transaccion.upsert({
        where: { trn_codigo: 'ING' },
        update: {},
        create: { trn_codigo: 'ING', trn_descripcion: 'Ingreso a Bodega', trn_tipo: 'I' },
      });

      const today = new Date();
      for (const line of oc.prod_ordencompra) {
        const qty = parseFloat(line.por_cantidad);
        const unitCost = parseFloat(line.producto?.prd_precio_compra || 0);

        const nextLot = await this.nextSeq(
          tx,
          'ferrocasa_lote_numero_seq',
          'lote_entrada',
          'lot_numero',
          0,
          7202
        );

        await tx.lote_entrada.create({
          data: {
            lot_numero: nextLot,
            bod_codigo: cleanBod,
            orc_numero: oc.orc_numero,
            prd_codigo: line.prd_codigo,
            lot_fecha_ingreso: today,
            lot_cantidad: qty,
            lot_costo_unit: unitCost,
            lot_saldo: qty,
          },
        });

        await tx.prod_bodga.upsert({
          where: { prd_codigo_bod_codigo: { prd_codigo: line.prd_codigo, bod_codigo: cleanBod } },
          update: { prb_existencia: { increment: qty } },
          create: {
            prd_codigo: line.prd_codigo,
            bod_codigo: cleanBod,
            prb_existencia: qty,
            prb_ubicacion_pasillo: 'Recepción OC',
          },
        });

        const nextKrd = await this.nextSeq(
          tx,
          'ferrocasa_krd_numero_seq',
          'kardex',
          'krd_numero',
          0,
          7102
        );

        await tx.kardex.create({
          data: {
            krd_numero: nextKrd,
            bod_codigo: cleanBod,
            prd_codigo: line.prd_codigo,
            lot_numero: nextLot,
            unm_codigo: line.producto?.unm_codigo || 'UND',
            trn_codigo: 'ING',
            krd_cantidad: qty,
            krd_costo: unitCost,
          },
        });
      }

      const updatedOc = await tx.orden_compra.update({
        where: { orc_numero: num },
        data: { orc_estado: 'R' },
        include: {
          proveedor: true,
          empleado: true,
          prod_ordencompra: { include: { producto: true } },
          lote_entrada: true,
        },
      });

      return this.formatPurchaseOrder(updatedOc);
    });
  }

  async getKardexMovements(prdCodigo = null) {
    const where = {};
    if (prdCodigo && prdCodigo.trim() && prdCodigo.toUpperCase() !== 'ALL') {
      where.prd_codigo = prdCodigo.trim().toUpperCase();
    }

    const rows = await prisma.kardex.findMany({
      where,
      orderBy: [{ krd_fecha: 'desc' }, { krd_numero: 'desc' }],
      take: 200,
      include: {
        bodega: true,
        producto: true,
        transaccion: true,
        unidad_medida: true,
        lote_entrada: true,
        factura: true,
      },
    });

    return rows.map((k) => ({
      numero: Number(k.krd_numero),
      fecha: k.krd_fecha,
      bodega: k.bodega?.bod_descripcion || k.bod_codigo,
      bodCodigo: k.bod_codigo,
      productoCodigo: k.prd_codigo,
      productoNombre: k.producto?.prd_nombre || k.prd_codigo,
      transaccionCodigo: k.trn_codigo,
      transaccionTipo: k.transaccion?.trn_tipo || 'I',
      transaccionDesc: k.transaccion?.trn_descripcion || k.trn_codigo,
      loteNumero: k.lot_numero ? Number(k.lot_numero) : null,
      ordenCompraNumero: k.lote_entrada?.orc_numero ? Number(k.lote_entrada.orc_numero) : null,
      facturaNumero: k.fac_numero ? Number(k.fac_numero) : null,
      facturaCodigo: k.fac_numero ? `FC-2026-${String(Number(k.fac_numero)).padStart(6, '0')}` : null,
      cantidad: parseFloat(k.krd_cantidad),
      unidad: k.unidad_medida?.unm_abreviatura || k.unm_codigo,
      costoUnitario: k.krd_costo ? parseFloat(k.krd_costo) : null,
    }));
  }
}

export default new CompraModel();
