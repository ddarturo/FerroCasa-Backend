import Database from './database/Database.js';

const prisma = Database.getInstance().client;

class AdminModel {
  /**
   * Retorna un resumen completo de las tablas principales de ferrocasa_sis_fact_inv.sql
   * para el panel de administración (sin exponer password hashes).
   */
  async getTablesData() {
    const [productos, usuarios, facturas, categorias, marcas, stockBodega, cupones, clientes] =
      await Promise.all([
        prisma.producto.findMany({
          where: { prd_estado: 'A' },
          orderBy: { prd_codigo: 'asc' },
          include: { categoria: true, marca: true, prod_bodga: true },
        }),
        prisma.usuario.findMany({
          orderBy: { usr_id: 'asc' },
          select: {
            usr_id: true,
            usr_username: true,
            usr_correo: true,
            cli_ci_ruc: true,
            usr_estado: true,
            usr_fecha_creacion: true,
            usr_ultimo_acceso: true,
            usuario_rol: { select: { rol_codigo: true } },
            cliente: { select: { cli_nombre: true } },
          },
        }),
        prisma.factura.findMany({
          orderBy: { fac_fecha: 'desc' },
          include: {
            cliente: { select: { cli_nombre: true, cli_correo: true } },
            detalle_factura: { include: { presentacion_producto: true } },
          },
        }),
        prisma.categoria.findMany({ orderBy: { cat_codigo: 'asc' } }),
        prisma.marca.findMany({ orderBy: { mar_codigo: 'asc' } }),
        prisma.prod_bodga.findMany({
          orderBy: { prd_codigo: 'asc' },
          include: {
            producto: { select: { prd_nombre: true } },
            bodega: { select: { bod_descripcion: true } },
          },
        }),
        prisma.cupon.findMany({ orderBy: { cup_codigo: 'asc' } }),
        prisma.cliente.findMany({ orderBy: { cli_nombre: 'asc' } }),
      ]);

    return {
      productos: productos.map((p) => ({
        codigo: p.prd_codigo,
        nombre: p.prd_nombre,
        categoria: p.categoria?.cat_nombre,
        marca: p.marca?.mar_nombre,
        precio: parseFloat(p.prd_precio_venta),
        stock: p.prod_bodga.reduce((s, b) => s + parseFloat(b.prb_existencia || 0), 0),
      })),
      usuarios: usuarios.map((u) => ({
        id: u.usr_id,
        username: u.usr_username,
        correo: u.usr_correo,
        nombre: u.cliente?.cli_nombre || u.usr_username,
        roles: u.usuario_rol.map((r) => r.rol_codigo),
        estado: u.usr_estado,
        ultimoAcceso: u.usr_ultimo_acceso,
      })),
      pedidos: facturas.map((f) => ({
        numero: Number(f.fac_numero),
        codigo: `FC-2026-${String(Number(f.fac_numero)).padStart(6, '0')}`,
        cliente: f.cliente?.cli_nombre || f.cli_ci_ruc,
        fecha: f.fac_fecha,
        metodoPago: f.fac_metodo_pago,
        entrega: f.fac_tipo_entrega,
        estado: f.fac_estado_pedido,
        itemsCount: f.detalle_factura.length,
        total: parseFloat(f.fac_total),
      })),
      categorias,
      marcas,
      stockBodega: stockBodega.map((sb) => ({
        productoCodigo: sb.prd_codigo,
        productoNombre: sb.producto?.prd_nombre,
        bodega: sb.bodega?.bod_descripcion || sb.bod_codigo,
        existencia: parseFloat(sb.prb_existencia),
        pasillo: sb.prb_ubicacion_pasillo,
      })),
      cupones: cupones.map((c) => ({
        codigo: c.cup_codigo,
        descripcion: c.cup_descripcion,
        porcentaje: parseFloat(c.cup_porcentaje),
        estado: c.cup_estado,
      })),
      clientes,
    };
  }
}

export default new AdminModel();
