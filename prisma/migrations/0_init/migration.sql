/*==============================================================*/
/* DBMS name:      PostgreSQL (Adaptado para FerroCasa S.A.)    */
/* Base template:  SIS_FACT_INV.sql                             */
/* Proyecto:       Sistema de Ferreteria E-Commerce & Inventario*/
/* Caracteristicas: Usuarios con Roles (RBAC), Venta a Granel / */
/*                  Presentaciones Fraccionadas, Cupones,       */
/*                  Multi-Sucursal, Kardex y Facturacion SRI    */
/* Created on:     26/11/2026                                   */
/*==============================================================*/

/*==============================================================*/
/* Limpieza segura de objetos existentes (ejecucion repetible)  */
/*==============================================================*/
DROP TABLE IF EXISTS RESENA_PRODUCTO CASCADE;
DROP TABLE IF EXISTS ESPECIFICACION_PRODUCTO CASCADE;
DROP TABLE IF EXISTS PROMO_PROD CASCADE;
DROP TABLE IF EXISTS PROMOCION CASCADE;
DROP TABLE IF EXISTS PROVE_PROD CASCADE;
DROP TABLE IF EXISTS PROD_ORDENCOMPRA CASCADE;
DROP TABLE IF EXISTS KARDEX CASCADE;
DROP TABLE IF EXISTS LOTE_ENTRADA CASCADE;
DROP TABLE IF EXISTS ORDEN_COMPRA CASCADE;
DROP TABLE IF EXISTS PROVEEDOR CASCADE;
DROP TABLE IF EXISTS TRANSACCION CASCADE;
DROP TABLE IF EXISTS DETALLE_FACTURA CASCADE;
DROP TABLE IF EXISTS FACTURA CASCADE;
DROP TABLE IF EXISTS PROD_CARRITO CASCADE;
DROP TABLE IF EXISTS CARRITO CASCADE;
DROP TABLE IF EXISTS CUPON CASCADE;
DROP TABLE IF EXISTS PROD_BODGA CASCADE;
DROP TABLE IF EXISTS PRESENTACION_PRODUCTO CASCADE;
DROP TABLE IF EXISTS PRODUCTO CASCADE;
DROP TABLE IF EXISTS MARCA CASCADE;
DROP TABLE IF EXISTS CATEGORIA CASCADE;
DROP TABLE IF EXISTS UNIDAD_MEDIDA CASCADE;
DROP TABLE IF EXISTS DIRECCION_CLIENTE CASCADE;
DROP TABLE IF EXISTS USUARIO_ROL CASCADE;
DROP TABLE IF EXISTS ROL CASCADE;
DROP TABLE IF EXISTS USUARIO CASCADE;
DROP TABLE IF EXISTS CLIENTE CASCADE;
DROP TABLE IF EXISTS EMPLEADO CASCADE;
DROP TABLE IF EXISTS DEPARTAMENTO CASCADE;
DROP TABLE IF EXISTS CARGO CASCADE;
DROP TABLE IF EXISTS BODEGA CASCADE;
DROP TABLE IF EXISTS SUCURSAL CASCADE;
DROP TABLE IF EXISTS CIUDAD CASCADE;
DROP TABLE IF EXISTS PROVINCIA CASCADE;
DROP TABLE IF EXISTS EMPRESA CASCADE;

/*==============================================================*/
/* Tablespaces (opcionales: descomentar y asignar ruta fisica)  */
/*==============================================================*/
-- create tablespace DATOS location '/ruta/datos';
-- create tablespace INDICES location '/ruta/indices';

/*==============================================================*/
/* Table: EMPRESA                                               */
/*==============================================================*/
create table EMPRESA (
   EMP_RUC              VARCHAR(13)          not null
      constraint CKC_EMP_RUC_EMPRESA check (EMP_RUC = upper(EMP_RUC)),
   EMP_DESCRIPCION      VARCHAR(100)         not null,
   EMP_DIRECCION        VARCHAR(200)         not null,
   EMP_TELEFONO         VARCHAR(15)          not null,
   EMP_CORREO           VARCHAR(120)         not null
      constraint CKC_EMP_CORREO_EMPRESA check (EMP_CORREO = lower(EMP_CORREO)),
   EMP_REPRESENTANTE    VARCHAR(60)          not null,
   EMP_IVA              NUMERIC(10,4)        not null
      constraint CKC_EMP_IVA_EMPRESA check (EMP_IVA >= 0),
   EMP_PRC_UTILIDAD     NUMERIC(10,4)        not null,
   EMP_COSTO_ENVIO_BASE NUMERIC(10,2)        not null default 5.00
      constraint CKC_EMP_ENVIO_EMPRESA check (EMP_COSTO_ENVIO_BASE >= 0),
   EMP_UMBRAL_ENVIO_GRATIS NUMERIC(10,2)     not null default 50.00
      constraint CKC_EMP_UMBRAL_EMPRESA check (EMP_UMBRAL_ENVIO_GRATIS >= 0),
   EMP_CODIGO_SRI       VARCHAR(20)          not null
      constraint CKC_EMP_CODIGO_SRI_EMPRESA check (EMP_CODIGO_SRI = upper(EMP_CODIGO_SRI)),
   constraint PK_EMPRESA primary key (EMP_RUC)
);

comment on table EMPRESA is
'Tabla que contiene la informacion general y parametros comerciales de la empresa (FerroCasa S.A.)';

comment on column EMPRESA.EMP_RUC is
'RUC de la empresa (ej. 1792048592001)';

comment on column EMPRESA.EMP_IVA is
'Porcentaje del IVA aplicable a la facturacion (ej. 15.0000 en Ecuador)';

comment on column EMPRESA.EMP_COSTO_ENVIO_BASE is
'Tarifa base de envio a domicilio (ej. 5.00 USD)';

comment on column EMPRESA.EMP_UMBRAL_ENVIO_GRATIS is
'Monto minimo de compra para otorgar envio gratuito (ej. 50.00 USD)';

/*==============================================================*/
/* Table: PROVINCIA                                             */
/*==============================================================*/
create table PROVINCIA (
   PRO_CODIGO           VARCHAR(2)           not null
      constraint CKC_PRO_CODIGO_PROVINCI check (PRO_CODIGO = upper(PRO_CODIGO)),
   PRO_DESCRIPCION      VARCHAR(100)         not null,
   constraint PK_PROVINCIA primary key (PRO_CODIGO)
);

comment on table PROVINCIA is
'Tabla que contiene las provincias de cobertura';

/*==============================================================*/
/* Table: CIUDAD                                                */
/*==============================================================*/
create table CIUDAD (
   CIU_CODIGO           VARCHAR(4)           not null
      constraint CKC_CIU_CODIGO_CIUDAD check (CIU_CODIGO = upper(CIU_CODIGO)),
   PRO_CODIGO           VARCHAR(2)           not null
      constraint CKC_PRO_CODIGO_CIUDAD check (PRO_CODIGO = upper(PRO_CODIGO)),
   CIU_NOMBRE           VARCHAR(50)          not null,
   CIU_TIEMPO_ENTREGA_H INT4                 not null default 24
      constraint CKC_CIU_TIEMPO_CIUDAD check (CIU_TIEMPO_ENTREGA_H > 0),
   constraint PK_CIUDAD primary key (CIU_CODIGO)
);

comment on table CIUDAD is
'Tabla que contiene las ciudades disponibles para seleccion de ubicacion y envio (Quito, Guayaquil, Cuenca, Ambato, Santo Domingo)';

comment on column CIUDAD.CIU_TIEMPO_ENTREGA_H is
'Tiempo estimado de entrega en horas para la ciudad (ej. 24 o 48)';

create index PROVINCIA_CIUDAD_FK on CIUDAD (
   PRO_CODIGO
);

/*==============================================================*/
/* Table: SUCURSAL                                              */
/*==============================================================*/
create table SUCURSAL (
   SUC_CODIGO           VARCHAR(8)           not null
      constraint CKC_SUC_CODIGO_SUCURSAL check (SUC_CODIGO = upper(SUC_CODIGO)),
   EMP_RUC              VARCHAR(13)          not null
      constraint CKC_EMP_RUC_SUCURSAL check (EMP_RUC = upper(EMP_RUC)),
   CIU_CODIGO           VARCHAR(4)           not null
      constraint CKC_CIU_CODIGO_SUCURSAL check (CIU_CODIGO = upper(CIU_CODIGO)),
   SUC_DESCRIPCION      VARCHAR(100)         not null,
   SUC_DIRECCION        VARCHAR(200)         not null,
   SUC_TELEFONO         VARCHAR(15)          not null,
   SUC_CORREO           VARCHAR(120)         not null
      constraint CKC_SUC_CORREO_SUCURSAL check (SUC_CORREO = lower(SUC_CORREO)),
   SUC_RESPONSABLE      VARCHAR(80)          not null,
   SUC_HORARIO          VARCHAR(120)         null,
   SUC_CODIGO_SRI       VARCHAR(20)          not null
      constraint CKC_SUC_CODIGO_SRI_SUCURSAL check (SUC_CODIGO_SRI = upper(SUC_CODIGO_SRI)),
   SUC_NUMFACINI        VARCHAR(17)          not null,
   SUC_PERMITE_RETIRO   CHAR(1)              not null default 'S'
      constraint CKC_SUC_RETIRO_SUCURSAL check (SUC_PERMITE_RETIRO in ('S','N')),
   constraint PK_SUCURSAL primary key (SUC_CODIGO)
);

comment on table SUCURSAL is
'Tabla que contiene las sucursales fisicas de la ferreteria habilitadas para despacho y retiro en tienda';

create index EMPRESA_SUCURSAL_FK on SUCURSAL (
   EMP_RUC
);

create index CIUDAD_SUCURSAL_FK on SUCURSAL (
   CIU_CODIGO
);

/*==============================================================*/
/* Table: BODEGA                                                */
/*==============================================================*/
create table BODEGA (
   BOD_CODIGO           VARCHAR(4)           not null
      constraint CKC_BOD_CODIGO_BODEGA check (BOD_CODIGO = upper(BOD_CODIGO)),
   SUC_CODIGO           VARCHAR(8)           not null
      constraint CKC_SUC_CODIGO_BODEGA check (SUC_CODIGO = upper(SUC_CODIGO)),
   BOD_DESCRIPCION      VARCHAR(100)         not null,
   constraint PK_BODEGA primary key (BOD_CODIGO)
);

comment on table BODEGA is
'Tabla que contiene las bodegas donde se almacenan los productos de cada sucursal';

create index SUCURSAL_BODEGA_FK on BODEGA (
   SUC_CODIGO
);

/*==============================================================*/
/* Table: CARGO                                                 */
/*==============================================================*/
create table CARGO (
   CRG_CODIGO           VARCHAR(3)           not null
      constraint CKC_CRG_CODIGO_CARGO check (CRG_CODIGO = upper(CRG_CODIGO)),
   CRG_DESCRIPCION      VARCHAR(200)         not null,
   constraint PK_CARGO primary key (CRG_CODIGO)
);

comment on table CARGO is
'Tabla que contiene los cargos de los empleados de la ferreteria';

/*==============================================================*/
/* Table: DEPARTAMENTO                                          */
/*==============================================================*/
create table DEPARTAMENTO (
   DPT_CODIGO           VARCHAR(4)           not null
      constraint CKC_DPT_CODIGO_DEPARTAM check (DPT_CODIGO = upper(DPT_CODIGO)),
   EMP_RUC              VARCHAR(13)          not null
      constraint CKC_EMP_RUC_DEPARTAM check (EMP_RUC = upper(EMP_RUC)),
   DPT_DESCRIPCION      VARCHAR(200)         not null,
   constraint PK_DEPARTAMENTO primary key (DPT_CODIGO)
);

comment on table DEPARTAMENTO is
'Tabla que contiene los departamentos internos de la empresa';

create index EMPRESA_DEPARTAMENTO_FK on DEPARTAMENTO (
   EMP_RUC
);

/*==============================================================*/
/* Table: EMPLEADO                                              */
/*==============================================================*/
create table EMPLEADO (
   PLE_CEDULA           VARCHAR(10)          not null
      constraint CKC_PLE_CEDULA_EMPLEADO check (PLE_CEDULA = upper(PLE_CEDULA)),
   EMP_RUC              VARCHAR(13)          not null
      constraint CKC_EMP_RUC_EMPLEADO check (EMP_RUC = upper(EMP_RUC)),
   SUC_CODIGO           VARCHAR(8)           not null
      constraint CKC_SUC_CODIGO_EMPLEADO check (SUC_CODIGO = upper(SUC_CODIGO)),
   CIU_CODIGO           VARCHAR(4)           null
      constraint CKC_CIU_CODIGO_EMPLEADO check (CIU_CODIGO is null or (CIU_CODIGO = upper(CIU_CODIGO))),
   CRG_CODIGO           VARCHAR(3)           not null
      constraint CKC_CRG_CODIGO_EMPLEADO check (CRG_CODIGO = upper(CRG_CODIGO)),
   DPT_CODIGO           VARCHAR(4)           not null
      constraint CKC_DPT_CODIGO_EMPLEADO check (DPT_CODIGO = upper(DPT_CODIGO)),
   PLE_CODIGO           VARCHAR(12)          not null
      constraint CKC_PLE_CODIGO_EMPLEADO check (PLE_CODIGO = upper(PLE_CODIGO)),
   PLE_NOMBRE           VARCHAR(100)         not null,
   PLE_DIRECCION        VARCHAR(200)         not null,
   PLE_TELEFONO         VARCHAR(15)          not null,
   PLE_CORREO           VARCHAR(120)         not null
      constraint CKC_PLE_CORREO_EMPLEADO check (PLE_CORREO = lower(PLE_CORREO)),
   PLE_SUELDO           NUMERIC(10,4)        not null
      constraint CKC_PLE_SUELDO_EMPLEADO check (PLE_SUELDO >= 0),
   PLE_ESTADO           CHAR(1)              not null default 'A'
      constraint CKC_PLE_ESTADO_EMPLEADO check (PLE_ESTADO in ('A','I')),
   constraint PK_EMPLEADO primary key (PLE_CEDULA)
);

comment on table EMPLEADO is
'Tabla que contiene los empleados de la ferreteria (administradores, vendedores, bodegueros, despachadores)';

create index EMPRESA_EMPLEADO_FK on EMPLEADO (
   EMP_RUC
);

create index SUCURSAL_EMPLEADO_FK on EMPLEADO (
   SUC_CODIGO
);

create index CIUDA_EMPLEADO_FK on EMPLEADO (
   CIU_CODIGO
);

create index CARGO_EMPLEADO_FK on EMPLEADO (
   CRG_CODIGO
);

create index DEPARTAM_EMPLEADO_FK on EMPLEADO (
   DPT_CODIGO
);

/*==============================================================*/
/* Table: CLIENTE                                               */
/*==============================================================*/
create table CLIENTE (
   CLI_CI_RUC           VARCHAR(13)          not null
      constraint CKC_CLI_CI_RUC_CLIENTE check (CLI_CI_RUC = upper(CLI_CI_RUC)),
   EMP_RUC              VARCHAR(13)          not null
      constraint CKC_EMP_RUC_CLIENTE check (EMP_RUC = upper(EMP_RUC)),
   CIU_CODIGO           VARCHAR(4)           null
      constraint CKC_CIU_CODIGO_CLIENTE check (CIU_CODIGO is null or (CIU_CODIGO = upper(CIU_CODIGO))),
   CLI_NOMBRE           VARCHAR(100)         not null,
   CLI_DIRECCION        VARCHAR(200)         not null,
   CLI_TELEFONO         VARCHAR(15)          not null,
   CLI_CORREO           VARCHAR(120)         not null
      constraint CKC_CLI_CORREO_CLIENTE check (CLI_CORREO = lower(CLI_CORREO)),
   CLI_CODIGO_POSTAL    VARCHAR(10)          null
      constraint CKC_CLI_CODIGO_POSTAL_CLIENTE check (CLI_CODIGO_POSTAL is null or (CLI_CODIGO_POSTAL = upper(CLI_CODIGO_POSTAL))),
   CLI_TIPO_CLIENTE     VARCHAR(20)          not null default 'MINORISTA'
      constraint CKC_CLI_TIPO_CLIENTE check (CLI_TIPO_CLIENTE in ('MINORISTA','CONTRATISTA','EMPRESA')),
   constraint PK_CLIENTE primary key (CLI_CI_RUC)
);

comment on table CLIENTE is
'Tabla que contiene los clientes de la ferreteria con su ciudad preferida y datos fiscales';

create index EMPRESA_CLIENTE_FK on CLIENTE (
   EMP_RUC
);

create index CIUDAD_CLIENTE_FK on CLIENTE (
   CIU_CODIGO
);

/*==============================================================*/
/* Table: DIRECCION_CLIENTE (NUEVA)                             */
/*==============================================================*/
create table DIRECCION_CLIENTE (
   DIR_CODIGO           SERIAL               not null,
   CLI_CI_RUC           VARCHAR(13)          not null
      constraint CKC_CLI_CI_RUC_DIRECCION check (CLI_CI_RUC = upper(CLI_CI_RUC)),
   CIU_CODIGO           VARCHAR(4)           not null
      constraint CKC_CIU_CODIGO_DIRECCION check (CIU_CODIGO = upper(CIU_CODIGO)),
   DIR_ALIAS            VARCHAR(60)          not null default 'Principal',
   DIR_CALLE_PRINCIPAL  VARCHAR(200)         not null,
   DIR_REFERENCIA       VARCHAR(250)         null,
   DIR_CODIGO_POSTAL    VARCHAR(10)          null,
   DIR_ES_PRINCIPAL     CHAR(1)              not null default 'N'
      constraint CKC_DIR_PRINCIPAL_DIRECCION check (DIR_ES_PRINCIPAL in ('S','N')),
   constraint PK_DIRECCION_CLIENTE primary key (DIR_CODIGO)
);

comment on table DIRECCION_CLIENTE is
'Tabla que almacena multiples direcciones de entrega (domicilio u obra) por cliente para el checkout web';

create index CLIENTE_DIRECCION_FK on DIRECCION_CLIENTE (
   CLI_CI_RUC
);

create index CIUDAD_DIRECCION_FK on DIRECCION_CLIENTE (
   CIU_CODIGO
);

/*==============================================================*/
/* Table: USUARIO (NUEVA - reemplaza USUARIO_A)                 */
/*==============================================================*/
create table USUARIO (
   USR_ID               SERIAL               not null,
   USR_USERNAME         VARCHAR(50)          not null,
   USR_CORREO           VARCHAR(120)         not null
      constraint CKC_USR_CORREO_USUARIO check (USR_CORREO = lower(USR_CORREO)),
   USR_PASSWORD_HASH    VARCHAR(255)         not null,
   CLI_CI_RUC           VARCHAR(13)          null
      constraint CKC_CLI_CI_RUC_USUARIO check (CLI_CI_RUC is null or (CLI_CI_RUC = upper(CLI_CI_RUC))),
   PLE_CEDULA           VARCHAR(10)          null
      constraint CKC_PLE_CEDULA_USUARIO check (PLE_CEDULA is null or (PLE_CEDULA = upper(PLE_CEDULA))),
   USR_ESTADO           CHAR(1)              not null default 'A'
      constraint CKC_USR_ESTADO_USUARIO check (USR_ESTADO in ('A','I','B')),
   USR_FECHA_CREACION   TIMESTAMP            not null default current_timestamp,
   USR_ULTIMO_ACCESO    TIMESTAMP            null,
   constraint PK_USUARIO primary key (USR_ID),
   constraint UQ_USUARIO_USERNAME unique (USR_USERNAME),
   constraint UQ_USUARIO_CORREO unique (USR_CORREO)
);

comment on table USUARIO is
'Tabla unificada de cuentas de acceso al sistema web y administrativo (clientes, empleados y administradores)';

comment on column USUARIO.USR_ESTADO is
'Estado de la cuenta: A=Activo, I=Inactivo, B=Bloqueado';

create index CLIENTE_USUARIO_FK on USUARIO (
   CLI_CI_RUC
);

create index EMPLEADO_USUARIO_FK on USUARIO (
   PLE_CEDULA
);

/*==============================================================*/
/* Table: ROL (NUEVA)                                           */
/*==============================================================*/
create table ROL (
   ROL_CODIGO           VARCHAR(20)          not null
      constraint CKC_ROL_CODIGO_ROL check (ROL_CODIGO = upper(ROL_CODIGO)),
   ROL_NOMBRE           VARCHAR(60)          not null,
   ROL_DESCRIPCION      VARCHAR(200)         not null,
   ROL_ESTADO           CHAR(1)              not null default 'A'
      constraint CKC_ROL_ESTADO_ROL check (ROL_ESTADO in ('A','I')),
   constraint PK_ROL primary key (ROL_CODIGO)
);

comment on table ROL is
'Catalogo de roles de seguridad para control de acceso (ej. ADMIN, BODEGUERO, VENDEDOR, CLIENTE)';

/*==============================================================*/
/* Table: USUARIO_ROL (NUEVA)                                   */
/*==============================================================*/
create table USUARIO_ROL (
   USR_ID               INT4                 not null,
   ROL_CODIGO           VARCHAR(20)          not null
      constraint CKC_ROL_CODIGO_USU_ROL check (ROL_CODIGO = upper(ROL_CODIGO)),
   URO_FECHA_ASIGNACION TIMESTAMP            not null default current_timestamp,
   URO_ESTADO           CHAR(1)              not null default 'A'
      constraint CKC_URO_ESTADO_USU_ROL check (URO_ESTADO in ('A','I')),
   constraint PK_USUARIO_ROL primary key (USR_ID, ROL_CODIGO)
);

comment on table USUARIO_ROL is
'Tabla asociativa N:M que asigna uno o varios roles a cada usuario del sistema';

create index USUARIO_USUROL_FK on USUARIO_ROL (
   USR_ID
);

create index ROL_USUROL_FK on USUARIO_ROL (
   ROL_CODIGO
);

/*==============================================================*/
/* Table: CATEGORIA                                             */
/*==============================================================*/
create table CATEGORIA (
   CAT_CODIGO           VARCHAR(4)           not null
      constraint CKC_CAT_CODIGO_CATEGORI check (CAT_CODIGO = upper(CAT_CODIGO)),
   CAT_NOMBRE           VARCHAR(60)          not null,
   CAT_DESCRIPCION      VARCHAR(150)         not null,
   CAT_ESTADO           CHAR(1)              not null default 'A'
      constraint CKC_CAT_ESTADO_CATEGORI check (CAT_ESTADO in ('A','I')),
   constraint PK_CATEGORIA primary key (CAT_CODIGO)
);

comment on table CATEGORIA is
'Tabla que contiene las categorias del catalogo de ferreteria (Herramientas, Construccion, Pintura, Jardineria)';

/*==============================================================*/
/* Table: MARCA (NUEVA)                                         */
/*==============================================================*/
create table MARCA (
   MAR_CODIGO           VARCHAR(6)           not null
      constraint CKC_MAR_CODIGO_MARCA check (MAR_CODIGO = upper(MAR_CODIGO)),
   MAR_NOMBRE           VARCHAR(80)          not null,
   MAR_GARANTIA_MESES   INT4                 not null default 12
      constraint CKC_MAR_GARANTIA_MARCA check (MAR_GARANTIA_MESES >= 0),
   MAR_ESTADO           CHAR(1)              not null default 'A'
      constraint CKC_MAR_ESTADO_MARCA check (MAR_ESTADO in ('A','I')),
   constraint PK_MARCA primary key (MAR_CODIGO)
);

comment on table MARCA is
'Catalogo de marcas comerciales de productos ferreteros (ej. Stanley Pro, ColorMax Ultra, GardenMaster)';

/*==============================================================*/
/* Table: UNIDAD_MEDIDA (MODIFICADA PARA GRANEL)                */
/*==============================================================*/
create table UNIDAD_MEDIDA (
   UNM_CODIGO           VARCHAR(6)           not null
      constraint CKC_UNM_CODIGO_UNIDAD_M check (UNM_CODIGO = upper(UNM_CODIGO)),
   UNM_DESCRIPCION      VARCHAR(100)         not null,
   UNM_ABREVIATURA      VARCHAR(10)          not null,
   UNM_MAGNITUD         VARCHAR(20)          not null default 'UNIDAD'
      constraint CKC_UNM_MAGNITUD_UNIDAD_M check (UNM_MAGNITUD in ('UNIDAD','MASA','VOLUMEN','LONGITUD','AREA')),
   UNM_PERMITE_DECIMAL  CHAR(1)              not null default 'N'
      constraint CKC_UNM_DECIMAL_UNIDAD_M check (UNM_PERMITE_DECIMAL in ('S','N')),
   constraint PK_UNIDAD_MEDIDA primary key (UNM_CODIGO)
);

comment on table UNIDAD_MEDIDA is
'Catalogo de unidades de medida de inventario y venta fraccionada/granel (UND, KG, LB, L, ML, GAL, M, SACO)';

comment on column UNIDAD_MEDIDA.UNM_PERMITE_DECIMAL is
'Indica si la unidad admite cantidades fraccionadas/decimales (S=Si, N=No)';

/*==============================================================*/
/* Table: PRODUCTO (MODIFICADA PARA E-COMMERCE Y GRANEL)        */
/*==============================================================*/
create table PRODUCTO (
   PRD_CODIGO           VARCHAR(13)          not null
      constraint CKC_PRD_CODIGO_PRODUCTO check (PRD_CODIGO = upper(PRD_CODIGO)),
   UNM_CODIGO           VARCHAR(6)           not null
      constraint CKC_UNM_CODIGO_PRODUCTO check (UNM_CODIGO = upper(UNM_CODIGO)),
   CAT_CODIGO           VARCHAR(4)           not null
      constraint CKC_CAT_CODIGO_PRODUCTO check (CAT_CODIGO = upper(CAT_CODIGO)),
   MAR_CODIGO           VARCHAR(6)           not null
      constraint CKC_MAR_CODIGO_PRODUCTO check (MAR_CODIGO = upper(MAR_CODIGO)),
   PRD_CODIGO_BARRA     VARCHAR(20)          null,
   PRD_NOMBRE           VARCHAR(120)         not null,
   PRD_DESC_CORTA       VARCHAR(250)         null,
   PRD_DESCRIPCION      TEXT                 not null,
   PRD_IMAGEN_URL       VARCHAR(300)         null,
   PRD_BADGE            VARCHAR(20)          null
      constraint CKC_PRD_BADGE_PRODUCTO check (PRD_BADGE is null or (PRD_BADGE in ('NUEVO','BESTSELLER','OFERTA','GRANEL'))),
   PRD_PRECIO_COMPRA    NUMERIC(12,4)        not null
      constraint CKC_PRD_PCOMPRA_PRODUCTO check (PRD_PRECIO_COMPRA >= 0),
   PRD_PRECIO_VENTA     NUMERIC(12,4)        not null
      constraint CKC_PRD_PVENTA_PRODUCTO check (PRD_PRECIO_VENTA >= 0),
   PRD_PRECIO_VEN_ANT   NUMERIC(12,4)        null
      constraint CKC_PRD_PVENANT_PRODUCTO check (PRD_PRECIO_VEN_ANT is null or PRD_PRECIO_VEN_ANT >= 0),
   PRD_PAGA_IVA         CHAR(1)              not null default 'S'
      constraint CKC_PRD_PAGA_IVA_PRODUCTO check (PRD_PAGA_IVA in ('S','N') and PRD_PAGA_IVA = upper(PRD_PAGA_IVA)),
   PRD_ES_GRANEL        CHAR(1)              not null default 'N'
      constraint CKC_PRD_GRANEL_PRODUCTO check (PRD_ES_GRANEL in ('S','N')),
   PRD_ES_PELIGROSO     CHAR(1)              not null default 'N'
      constraint CKC_PRD_PELIGRO_PRODUCTO check (PRD_ES_PELIGROSO in ('S','N')),
   PRD_STOCK_MIN        NUMERIC(12,4)        not null default 0
      constraint CKC_PRD_STOCKMIN_PRODUCTO check (PRD_STOCK_MIN >= 0),
   PRD_METODO_VALORA    VARCHAR(1)           null default 'P'
      constraint CKC_PRD_METODO_VALORA_PRODUCTO check (PRD_METODO_VALORA is null or (PRD_METODO_VALORA in ('F','L','P','E') and PRD_METODO_VALORA = upper(PRD_METODO_VALORA))),
   PRD_CALIFICACION     NUMERIC(3,2)         not null default 0.00
      constraint CKC_PRD_CALIF_PRODUCTO check (PRD_CALIFICACION between 0 and 5),
   PRD_ESTADO           CHAR(1)              not null default 'A'
      constraint CKC_PRD_ESTADO_PRODUCTO check (PRD_ESTADO in ('A','I')),
   constraint PK_PRODUCTO primary key (PRD_CODIGO)
);

comment on table PRODUCTO is
'Catalogo maestro de productos de la ferreteria (PRD_CODIGO funciona como SKU, ej. HER-001; UNM_CODIGO es la unidad base de control en bodega)';

comment on column PRODUCTO.UNM_CODIGO is
'Unidad de medida base en la que se controla el inventario en PROD_BODGA y KARDEX (ej. L para Thinner, LB o KG para Cemento)';

comment on column PRODUCTO.PRD_ES_GRANEL is
'Indica si el producto se comercializa de forma fraccionada o a granel (S=Si, N=No)';

create index UNIDAMEDI_PRODUCTO_FK on PRODUCTO (
   UNM_CODIGO
);

create index CATEGORIA_PRODUCTO_FK on PRODUCTO (
   CAT_CODIGO
);

create index MARCA_PRODUCTO_FK on PRODUCTO (
   MAR_CODIGO
);

/*==============================================================*/
/* Table: PRESENTACION_PRODUCTO (NUEVA - CLAVE PARA GRANEL)     */
/*==============================================================*/
create table PRESENTACION_PRODUCTO (
   PRP_CODIGO           VARCHAR(20)          not null
      constraint CKC_PRP_CODIGO_PRES_PRO check (PRP_CODIGO = upper(PRP_CODIGO)),
   PRD_CODIGO           VARCHAR(13)          not null
      constraint CKC_PRD_CODIGO_PRES_PRO check (PRD_CODIGO = upper(PRD_CODIGO)),
   UNM_CODIGO           VARCHAR(6)           not null
      constraint CKC_UNM_CODIGO_PRES_PRO check (UNM_CODIGO = upper(UNM_CODIGO)),
   PRP_DESCRIPCION      VARCHAR(100)         not null,
   PRP_FACTOR_CONVERSION NUMERIC(12,6)       not null
      constraint CKC_PRP_FACTOR_PRES_PRO check (PRP_FACTOR_CONVERSION > 0),
   PRP_PRECIO_VENTA     NUMERIC(12,4)        not null
      constraint CKC_PRP_PRECIO_PRES_PRO check (PRP_PRECIO_VENTA >= 0),
   PRP_PRECIO_ANTERIOR  NUMERIC(12,4)        null
      constraint CKC_PRP_PANT_PRES_PRO check (PRP_PRECIO_ANTERIOR is null or PRP_PRECIO_ANTERIOR >= 0),
   PRP_PERMITE_FRACCION CHAR(1)              not null default 'N'
      constraint CKC_PRP_FRACC_PRES_PRO check (PRP_PERMITE_FRACCION in ('S','N')),
   PRP_VENTA_MINIMA     NUMERIC(12,4)        not null default 1
      constraint CKC_PRP_VMIN_PRES_PRO check (PRP_VENTA_MINIMA > 0),
   PRP_CODIGO_BARRA     VARCHAR(20)          null,
   PRP_ESTADO           CHAR(1)              not null default 'A'
      constraint CKC_PRP_ESTADO_PRES_PRO check (PRP_ESTADO in ('A','I')),
   constraint PK_PRESENTACION_PRODUCTO primary key (PRP_CODIGO)
);

comment on table PRESENTACION_PRODUCTO is
'Define cada formato o fraccion de venta de un producto (ej. Cemento por Libra o Saco 50kg; Thinner por Mililitro, 500ml o Galon) y su factor de conversion a la unidad base de bodega';

comment on column PRESENTACION_PRODUCTO.PRP_FACTOR_CONVERSION is
'Equivalencia de 1 unidad de esta presentacion en la unidad base del producto (ej. 0.001 si se vende en ML y la bodega controla en Litros; 110 si se vende en Saco 50kg y la bodega controla en Libras)';

create index PRODUCTO_PRESENTACION_FK on PRESENTACION_PRODUCTO (
   PRD_CODIGO
);

create index UNIDAMEDI_PRESENTACION_FK on PRESENTACION_PRODUCTO (
   UNM_CODIGO
);

/*==============================================================*/
/* Table: ESPECIFICACION_PRODUCTO (NUEVA)                       */
/*==============================================================*/
create table ESPECIFICACION_PRODUCTO (
   ESP_ID               SERIAL               not null,
   PRD_CODIGO           VARCHAR(13)          not null
      constraint CKC_PRD_CODIGO_ESPECIF check (PRD_CODIGO = upper(PRD_CODIGO)),
   ESP_ETIQUETA         VARCHAR(80)          not null,
   ESP_VALOR            VARCHAR(150)         not null,
   constraint PK_ESPECIFICACION_PRODUCTO primary key (ESP_ID)
);

comment on table ESPECIFICACION_PRODUCTO is
'Tabla de fichas tecnicas clave-valor mostradas en producto-detalle.html (ej. Voltaje: 110V, Material: Acero Cromo-Vanadio)';

create index PRODUCTO_ESPECIFICACION_FK on ESPECIFICACION_PRODUCTO (
   PRD_CODIGO
);

/*==============================================================*/
/* Table: RESENA_PRODUCTO (NUEVA)                               */
/*==============================================================*/
create table RESENA_PRODUCTO (
   RES_ID               SERIAL               not null,
   PRD_CODIGO           VARCHAR(13)          not null
      constraint CKC_PRD_CODIGO_RESENA check (PRD_CODIGO = upper(PRD_CODIGO)),
   CLI_CI_RUC           VARCHAR(13)          not null
      constraint CKC_CLI_CI_RUC_RESENA check (CLI_CI_RUC = upper(CLI_CI_RUC)),
   RES_CALIFICACION     INT4                 not null
      constraint CKC_RES_CALIF_RESENA check (RES_CALIFICACION between 1 and 5),
   RES_COMENTARIO       VARCHAR(500)         null,
   RES_FECHA            TIMESTAMP            not null default current_timestamp,
   constraint PK_RESENA_PRODUCTO primary key (RES_ID)
);

comment on table RESENA_PRODUCTO is
'Tabla de valoraciones y comentarios de clientes que alimentan el promedio de estrellas en el catalogo';

create index PRODUCTO_RESENA_FK on RESENA_PRODUCTO (
   PRD_CODIGO
);

create index CLIENTE_RESENA_FK on RESENA_PRODUCTO (
   CLI_CI_RUC
);

/*==============================================================*/
/* Table: PROD_BODGA (MODIFICADA A NUMERIC PARA GRANEL)         */
/*==============================================================*/
create table PROD_BODGA (
   PRD_CODIGO           VARCHAR(13)          not null
      constraint CKC_PRD_CODIGO_PROD_BOD check (PRD_CODIGO = upper(PRD_CODIGO)),
   BOD_CODIGO           VARCHAR(4)           not null
      constraint CKC_BOD_CODIGO_PROD_BOD check (BOD_CODIGO = upper(BOD_CODIGO)),
   PRB_EXISTENCIA       NUMERIC(12,4)        not null default 0
      constraint CKC_PRB_EXISTENCIA_PROD_BOD check (PRB_EXISTENCIA >= 0),
   PRB_UBICACION_PASILLO VARCHAR(30)         null,
   constraint PK_PROD_BODGA primary key (PRD_CODIGO, BOD_CODIGO)
);

comment on table PROD_BODGA is
'Tabla de existencias por bodega expresadas en la unidad base del producto (admite decimales para productos a granel)';

create index BODEGA_PRODUCBODE_FK on PROD_BODGA (
   BOD_CODIGO
);

create index PRODUCTO_PRODBODE_FK on PROD_BODGA (
   PRD_CODIGO
);

/*==============================================================*/
/* Table: CUPON (NUEVA)                                         */
/*==============================================================*/
create table CUPON (
   CUP_CODIGO           VARCHAR(20)          not null
      constraint CKC_CUP_CODIGO_CUPON check (CUP_CODIGO = upper(CUP_CODIGO)),
   CUP_DESCRIPCION      VARCHAR(150)         not null,
   CUP_PORCENTAJE       NUMERIC(5,2)         not null
      constraint CKC_CUP_PORC_CUPON check (CUP_PORCENTAJE > 0 and CUP_PORCENTAJE <= 100),
   CUP_MONTO_MINIMO     NUMERIC(10,2)        not null default 0.00
      constraint CKC_CUP_MIN_CUPON check (CUP_MONTO_MINIMO >= 0),
   CUP_FECHA_INI        DATE                 not null,
   CUP_FECHA_FIN        DATE                 not null,
   CUP_ESTADO           CHAR(1)              not null default 'A'
      constraint CKC_CUP_ESTADO_CUPON check (CUP_ESTADO in ('A','I')),
   constraint PK_CUPON primary key (CUP_CODIGO)
);

comment on table CUPON is
'Tabla de cupones promocionales aplicables en el carrito de compras (ej. FERRO10, DESCUENTO10, ENVIOGRATIS)';

/*==============================================================*/
/* Table: CARRITO (MODIFICADA PARA UBICACION Y CUPONES)         */
/*==============================================================*/
create table CARRITO (
   CRR_ID               SERIAL               not null,
   CLI_CI_RUC           VARCHAR(13)          not null
      constraint CKC_CLI_CI_RUC_CARRITO check (CLI_CI_RUC = upper(CLI_CI_RUC)),
   SUC_CODIGO           VARCHAR(8)           not null
      constraint CKC_SUC_CODIGO_CARRITO check (SUC_CODIGO = upper(SUC_CODIGO)),
   CUP_CODIGO           VARCHAR(20)          null
      constraint CKC_CUP_CODIGO_CARRITO check (CUP_CODIGO is null or (CUP_CODIGO = upper(CUP_CODIGO))),
   CRR_FECHA_C          TIMESTAMP            not null default current_timestamp,
   CRR_FECHA_A          TIMESTAMP            not null default current_timestamp,
   CRR_ESTADO           CHAR(1)              not null default 'A'
      constraint CKC_CRR_ESTADO_CARRITO check (CRR_ESTADO in ('A','P','X')),
   constraint PK_CARRITO primary key (CRR_ID)
);

comment on table CARRITO is
'Tabla cabecera del carrito de compras del cliente vinculado a la sucursal de su ubicacion y cupon aplicado (A=Activo, P=Procesado, X=Abandonado)';

create index CLIENTE_CARRITO2_FK on CARRITO (
   CLI_CI_RUC
);

create index SUCURSAL_CARRITO_FK on CARRITO (
   SUC_CODIGO
);

create index CUPON_CARRITO_FK on CARRITO (
   CUP_CODIGO
);

/*==============================================================*/
/* Table: PROD_CARRITO (MODIFICADA PARA PRESENTACIONES/GRANEL)  */
/*==============================================================*/
create table PROD_CARRITO (
   CRR_ID               INT4                 not null,
   PRP_CODIGO           VARCHAR(20)          not null
      constraint CKC_PRP_CODIGO_PROD_CAR check (PRP_CODIGO = upper(PRP_CODIGO)),
   PCA_CANTIDAD         NUMERIC(12,4)        not null
      constraint CKC_PCA_CANTIDAD_PROD_CAR check (PCA_CANTIDAD > 0),
   PCA_CANTIDAD_BASE    NUMERIC(12,4)        not null
      constraint CKC_PCA_CANTBASE_PROD_CAR check (PCA_CANTIDAD_BASE > 0),
   constraint PK_PROD_CARRITO primary key (CRR_ID, PRP_CODIGO)
);

comment on table PROD_CARRITO is
'Detalle de presentaciones/productos agregados al carrito (ej. 500 de presentacion ML de Thinner = 0.5000 en unidad base Litros)';

create index CARRITO_PRODCARRITO_FK on PROD_CARRITO (
   CRR_ID
);

create index PRESENTACION_PRODCARR_FK on PROD_CARRITO (
   PRP_CODIGO
);

/*==============================================================*/
/* Table: FACTURA (MODIFICADA PARA PEDIDO WEB Y CHECKOUT)       */
/*==============================================================*/
create table FACTURA (
   FAC_NUMERO           NUMERIC(10)          not null
      constraint CKC_FAC_NUMERO_FACTURA check (FAC_NUMERO >= 1),
   SUC_CODIGO           VARCHAR(8)           not null
      constraint CKC_SUC_CODIGO_FACTURA check (SUC_CODIGO = upper(SUC_CODIGO)),
   PLE_CEDULA           VARCHAR(10)          null
      constraint CKC_PLE_CEDULA_FACTURA check (PLE_CEDULA is null or (PLE_CEDULA = upper(PLE_CEDULA))),
   CLI_CI_RUC           VARCHAR(13)          not null
      constraint CKC_CLI_CI_RUC_FACTURA check (CLI_CI_RUC = upper(CLI_CI_RUC)),
   DIR_CODIGO           INT4                 null,
   CUP_CODIGO           VARCHAR(20)          null
      constraint CKC_CUP_CODIGO_FACTURA check (CUP_CODIGO is null or (CUP_CODIGO = upper(CUP_CODIGO))),
   FAC_FECHA            TIMESTAMP            not null default current_timestamp,
   FAC_TIPO_ENTREGA     VARCHAR(20)          not null default 'DOMICILIO'
      constraint CKC_FAC_ENTREGA_FACTURA check (FAC_TIPO_ENTREGA in ('DOMICILIO','RETIRO_TIENDA')),
   FAC_METODO_PAGO      VARCHAR(20)          not null default 'TARJETA'
      constraint CKC_FAC_PAGO_FACTURA check (FAC_METODO_PAGO in ('TARJETA','TRANSFERENCIA','CONTRAENTREGA','EFECTIVO')),
   FAC_SUBTOTAL         NUMERIC(12,2)        not null default 0.00
      constraint CKC_FAC_SUBTOTAL_FACTURA check (FAC_SUBTOTAL >= 0),
   FAC_DESCUENTO        NUMERIC(12,2)        not null default 0.00
      constraint CKC_FAC_DESC_FACTURA check (FAC_DESCUENTO >= 0),
   FAC_IVA              NUMERIC(12,2)        not null default 0.00
      constraint CKC_FAC_IVA_FACTURA check (FAC_IVA >= 0),
   FAC_COSTO_ENVIO      NUMERIC(10,2)        not null default 0.00
      constraint CKC_FAC_ENVIO_FACTURA check (FAC_COSTO_ENVIO >= 0),
   FAC_TOTAL            NUMERIC(12,2)        not null default 0.00
      constraint CKC_FAC_TOTAL_FACTURA check (FAC_TOTAL >= 0),
   FAC_ESTADO_PEDIDO    VARCHAR(20)          not null default 'PENDIENTE'
      constraint CKC_FAC_ESTPED_FACTURA check (FAC_ESTADO_PEDIDO in ('PENDIENTE','PAGADO','EN_PREPARACION','ENVIADO','ENTREGADO','CANCELADO')),
   FAC_ESTADO           CHAR(1)              not null default 'V'
      constraint CKC_FAC_ESTADO_FACTURA check (FAC_ESTADO in ('V','A')),
   constraint PK_FACTURA primary key (FAC_NUMERO)
);

comment on table FACTURA is
'Tabla de pedidos confirmados y facturas electronicas SRI; integra totales, metodo de pago, envio y estado logistico';

comment on column FACTURA.PLE_CEDULA is
'Cedula del empleado vendedor o despachador (puede ser NULL en pedidos autonomos online hasta ser asignados)';

create index SUCURSAL_FACTURA_FK on FACTURA (
   SUC_CODIGO
);

create index EMPLEADO_FACTURA_FK on FACTURA (
   PLE_CEDULA
);

create index CLIENTE_FACTURA_FK on FACTURA (
   CLI_CI_RUC
);

create index DIRECCION_FACTURA_FK on FACTURA (
   DIR_CODIGO
);

create index CUPON_FACTURA_FK on FACTURA (
   CUP_CODIGO
);

/*==============================================================*/
/* Table: DETALLE_FACTURA (MODIFICADA PARA PRESENTACIONES)      */
/*==============================================================*/
create table DETALLE_FACTURA (
   FAC_NUMERO           NUMERIC(10)          not null
      constraint CKC_FAC_NUMERO_DETALLE_ check (FAC_NUMERO >= 1),
   PRP_CODIGO           VARCHAR(20)          not null
      constraint CKC_PRP_CODIGO_DETALLE_ check (PRP_CODIGO = upper(PRP_CODIGO)),
   DFA_CANTIDAD         NUMERIC(12,4)        not null
      constraint CKC_DFA_CANTIDAD_DETALLE_ check (DFA_CANTIDAD > 0),
   DFA_CANTIDAD_BASE    NUMERIC(12,4)        not null
      constraint CKC_DFA_CANTBASE_DETALLE_ check (DFA_CANTIDAD_BASE > 0),
   DFA_PRECIO_UNI       NUMERIC(12,4)        not null
      constraint CKC_DFA_PRECIO_UNI_DETALLE_ check (DFA_PRECIO_UNI >= 0.00),
   DFA_COSTO_UNI        NUMERIC(15,6)        null,
   DFA_SUBTOTAL_LINEA   NUMERIC(12,2)        not null default 0.00
      constraint CKC_DFA_SUBTOT_DETALLE_ check (DFA_SUBTOTAL_LINEA >= 0.00),
   constraint PK_DETALLE_FACTURA primary key (FAC_NUMERO, PRP_CODIGO)
);

comment on table DETALLE_FACTURA is
'Detalle de lineas vendidas por presentacion (entera o a granel), congelando precio historico y cantidad base descontada del inventario';

create index PRESENTACION_DETAFACT_FK on DETALLE_FACTURA (
   PRP_CODIGO
);

create index FACTURA_DETAFACTU_FK on DETALLE_FACTURA (
   FAC_NUMERO
);

/*==============================================================*/
/* Table: PROMOCION                                             */
/*==============================================================*/
create table PROMOCION (
   PRM_NUMERO           NUMERIC(10)          not null
      constraint CKC_PRM_NUMERO_PROMOCIO check (PRM_NUMERO >= 1),
   PRM_DESCRIPCION      VARCHAR(150)         not null,
   PRM_FECHA_INI        DATE                 not null,
   PRM_FECHA_FIN        DATE                 not null,
   PRM_DETALLE          VARCHAR(200)         not null,
   PRM_PORCENTAJE       NUMERIC(5,2)         not null
      constraint CKC_PRM_PORC_PROMOCIO check (PRM_PORCENTAJE > 0 and PRM_PORCENTAJE <= 100),
   constraint PK_PROMOCION primary key (PRM_NUMERO)
);

comment on table PROMOCION is
'Tabla que contiene las campanas promocionales aplicadas directamente sobre productos del catalogo';

/*==============================================================*/
/* Table: PROMO_PROD                                            */
/*==============================================================*/
create table PROMO_PROD (
   PRD_CODIGO           VARCHAR(13)          not null
      constraint CKC_PRD_CODIGO_PROMO_PR check (PRD_CODIGO = upper(PRD_CODIGO)),
   PRM_NUMERO           NUMERIC(10)          not null
      constraint CKC_PRM_NUMERO_PROMO_PR check (PRM_NUMERO >= 1),
   constraint PK_PROMO_PROD primary key (PRD_CODIGO, PRM_NUMERO)
);

comment on table PROMO_PROD is
'Tabla interseccion que relaciona los productos incluidos en una promocion determinada';

create index PROMOCION_PRODPROMO_FK on PROMO_PROD (
   PRM_NUMERO
);

create index PRODUCTO_PRODPROMO_FK on PROMO_PROD (
   PRD_CODIGO
);

/*==============================================================*/
/* Table: PROVEEDOR                                             */
/*==============================================================*/
create table PROVEEDOR (
   PRV_CI_RUC           VARCHAR(13)          not null
      constraint CKC_PRV_CI_RUC_PROVEEDO check (PRV_CI_RUC = upper(PRV_CI_RUC)),
   PRV_NOMBRE           VARCHAR(100)         not null,
   PRV_DIRECCION        VARCHAR(200)         not null,
   PRV_TELEFONO         VARCHAR(15)          not null,
   PRV_CORREO           VARCHAR(120)         not null
      constraint CKC_PRV_CORREO_PROVEEDO check (PRV_CORREO = lower(PRV_CORREO)),
   PRV_CONTACTO         VARCHAR(100)         not null,
   PRV_DIAS_ENTREGA     INT4                 not null
      constraint CKC_PRV_DIAS_PROVEEDO check (PRV_DIAS_ENTREGA >= 0),
   constraint PK_PROVEEDOR primary key (PRV_CI_RUC)
);

comment on table PROVEEDOR is
'Tabla que contiene los proveedores de mercaderia de la ferreteria';

/*==============================================================*/
/* Table: PROVE_PROD                                            */
/*==============================================================*/
create table PROVE_PROD (
   PRD_CODIGO           VARCHAR(13)          not null
      constraint CKC_PRD_CODIGO_PROVE_PR check (PRD_CODIGO = upper(PRD_CODIGO)),
   PRV_CI_RUC           VARCHAR(13)          not null
      constraint CKC_PRV_CI_RUC_PROVE_PR check (PRV_CI_RUC = upper(PRV_CI_RUC)),
   constraint PK_PROVE_PROD primary key (PRD_CODIGO, PRV_CI_RUC)
);

comment on table PROVE_PROD is
'Tabla interseccion que relaciona los productos suministrados por cada proveedor';

create index PROVEEDOR_PRODPROVEE_FK on PROVE_PROD (
   PRV_CI_RUC
);

create index PRODUCTO_PRODPROVEE_FK on PROVE_PROD (
   PRD_CODIGO
);

/*==============================================================*/
/* Table: ORDEN_COMPRA                                          */
/*==============================================================*/
create table ORDEN_COMPRA (
   ORC_NUMERO           NUMERIC(10)          not null
      constraint CKC_ORC_NUMERO_ORDEN_CO check (ORC_NUMERO >= 1),
   PRV_CI_RUC           VARCHAR(13)          not null
      constraint CKC_PRV_CI_RUC_ORDEN_CO check (PRV_CI_RUC = upper(PRV_CI_RUC)),
   PLE_CEDULA           VARCHAR(10)          not null
      constraint CKC_PLE_CEDULA_ORDEN_CO check (PLE_CEDULA = upper(PLE_CEDULA)),
   ORC_FECHA_COM        DATE                 not null,
   ORC_FECHA_ENTREGA    DATE                 not null,
   ORC_ESTADO           CHAR(1)              not null
      constraint CKC_ORC_ESTADO_ORDEN_CO check (ORC_ESTADO in ('P','R','A')),
   ORC_MONTO            NUMERIC(12,2)        not null
      constraint CKC_ORC_MONTO_ORDEN_CO check (ORC_MONTO >= 0),
   constraint PK_ORDEN_COMPRA primary key (ORC_NUMERO)
);

comment on table ORDEN_COMPRA is
'Tabla que contiene las ordenes de compra emitidas a proveedores (P=Pendiente, R=Recibida, A=Anulada)';

create index PROVEEDOR_ORDENCOMP_FK on ORDEN_COMPRA (
   PRV_CI_RUC
);

create index EMPLEADO_ORDECOMP_FK on ORDEN_COMPRA (
   PLE_CEDULA
);

/*==============================================================*/
/* Table: PROD_ORDENCOMPRA (MODIFICADA A NUMERIC PARA GRANEL)   */
/*==============================================================*/
create table PROD_ORDENCOMPRA (
   PRD_CODIGO           VARCHAR(13)          not null
      constraint CKC_PRD_CODIGO_PROD_ORD check (PRD_CODIGO = upper(PRD_CODIGO)),
   ORC_NUMERO           NUMERIC(10)          not null
      constraint CKC_ORC_NUMERO_PROD_ORD check (ORC_NUMERO >= 1),
   POR_CANTIDAD         NUMERIC(12,4)        not null
      constraint CKC_POR_CANTIDAD_PROD_ORD check (POR_CANTIDAD > 0),
   constraint PK_PROD_ORDENCOMPRA primary key (PRD_CODIGO, ORC_NUMERO)
);

comment on table PROD_ORDENCOMPRA is
'Detalle de productos solicitados en una orden de compra a proveedor (en unidad base del producto)';

create index ORDENCOMP_PRODORDCOM_FK on PROD_ORDENCOMPRA (
   ORC_NUMERO
);

create index PRODUCTO_PRODORDECOM_FK on PROD_ORDENCOMPRA (
   PRD_CODIGO
);

/*==============================================================*/
/* Table: LOTE_ENTRADA                                          */
/*==============================================================*/
create table LOTE_ENTRADA (
   LOT_NUMERO           NUMERIC(12)          not null,
   BOD_CODIGO           VARCHAR(4)           not null
      constraint CKC_BOD_CODIGO_LOTE_ENT check (BOD_CODIGO = upper(BOD_CODIGO)),
   ORC_NUMERO           NUMERIC(10)          not null
      constraint CKC_ORC_NUMERO_LOTE_ENT check (ORC_NUMERO >= 1),
   PRD_CODIGO           VARCHAR(13)          not null
      constraint CKC_PRD_CODIGO_LOTE_ENT check (PRD_CODIGO = upper(PRD_CODIGO)),
   LOT_FECHA_INGRESO    DATE                 not null,
   LOT_CANTIDAD         NUMERIC(12,4)        not null
      constraint CKC_LOT_CANTIDAD_LOTE_ENT check (LOT_CANTIDAD > 0),
   LOT_COSTO_UNIT       NUMERIC(15,6)        not null
      constraint CKC_LOT_COSTO_UNIT_LOTE_ENT check (LOT_COSTO_UNIT >= 0),
   LOT_SALDO            NUMERIC(12,4)        not null
      constraint CKC_LOT_SALDO_LOTE_ENT check (LOT_SALDO >= 0),
   constraint PK_LOTE_ENTRADA primary key (LOT_NUMERO)
);

comment on table LOTE_ENTRADA is
'Tabla que controla los lotes de ingreso a bodega para valoracion de inventario (FIFO, LIFO, Promedio Ponderado)';

create index PRODUCTO_LOTEENTRA_FK on LOTE_ENTRADA (
   PRD_CODIGO
);

create index ORD_COMP_LOTE_ENTRA_FK on LOTE_ENTRADA (
   ORC_NUMERO
);

create index BODEGA_LOT_ENTRA_FK on LOTE_ENTRADA (
   BOD_CODIGO
);

/*==============================================================*/
/* Table: TRANSACCION                                           */
/*==============================================================*/
create table TRANSACCION (
   TRN_CODIGO           VARCHAR(4)           not null
      constraint CKC_TRN_CODIGO_TRANSACC check (TRN_CODIGO = upper(TRN_CODIGO)),
   TRN_DESCRIPCION      VARCHAR(120)         not null,
   TRN_TIPO             CHAR(1)              not null
      constraint CKC_TRN_TIPO_TRANSACC check (TRN_TIPO in ('I','E') and TRN_TIPO = upper(TRN_TIPO)),
   constraint PK_TRANSACCION primary key (TRN_CODIGO)
);

comment on table TRANSACCION is
'Catalogo de tipos de transaccion de bodega (I=Ingreso, E=Egreso)';

/*==============================================================*/
/* Table: KARDEX (MODIFICADA A NUMERIC(12,4) PARA GRANEL)       */
/*==============================================================*/
create table KARDEX (
   KRD_NUMERO           NUMERIC(10)          not null,
   BOD_CODIGO           VARCHAR(4)           not null
      constraint CKC_BOD_CODIGO_KARDEX check (BOD_CODIGO = upper(BOD_CODIGO)),
   PRD_CODIGO           VARCHAR(13)          not null
      constraint CKC_PRD_CODIGO_KARDEX check (PRD_CODIGO = upper(PRD_CODIGO)),
   LOT_NUMERO           NUMERIC(12)          null,
   UNM_CODIGO           VARCHAR(6)           not null
      constraint CKC_UNM_CODIGO_KARDEX check (UNM_CODIGO = upper(UNM_CODIGO)),
   TRN_CODIGO           VARCHAR(4)           not null
      constraint CKC_TRN_CODIGO_KARDEX check (TRN_CODIGO = upper(TRN_CODIGO)),
   FAC_NUMERO           NUMERIC(10)          null
      constraint CKC_FAC_NUMERO_KARDEX check (FAC_NUMERO is null or (FAC_NUMERO >= 1)),
   KRD_FECHA            TIMESTAMP            not null default current_timestamp,
   KRD_CANTIDAD         NUMERIC(12,4)        not null,
   KRD_COSTO            NUMERIC(15,6)        null
      constraint CKC_KRD_COSTO_KARDEX check (KRD_COSTO is null or (KRD_COSTO >= 0)),
   constraint PK_KARDEX primary key (KRD_NUMERO)
);

comment on table KARDEX is
'Libro de movimientos de ingreso y egreso de bodega en unidad base (con precision de 4 decimales para ventas a granel)';

create index BODEGA_KARDEX_FK on KARDEX (
   BOD_CODIGO
);

create index PRODUCTO_KARDEX_FK on KARDEX (
   PRD_CODIGO
);

create index UNIDAMEDI_KARDEX_FK on KARDEX (
   UNM_CODIGO
);

create index TRANSACCION_KARDEX_FK on KARDEX (
   TRN_CODIGO
);

create index FACTURA_KARDEX_FK on KARDEX (
   FAC_NUMERO
);

create index LOTEENTRA_KARDEX_FK on KARDEX (
   LOT_NUMERO
);

/*==============================================================*/
/* INTEGRIDAD REFERENCIAL (FOREIGN KEYS)                        */
/*==============================================================*/

alter table CIUDAD
   add constraint FK_CIUDAD_PROVINCIA foreign key (PRO_CODIGO)
      references PROVINCIA (PRO_CODIGO)
      on delete restrict on update restrict;

alter table SUCURSAL
   add constraint FK_SUCURSAL_EMPRESA foreign key (EMP_RUC)
      references EMPRESA (EMP_RUC)
      on delete restrict on update restrict;

alter table SUCURSAL
   add constraint FK_SUCURSAL_CIUDAD foreign key (CIU_CODIGO)
      references CIUDAD (CIU_CODIGO)
      on delete restrict on update restrict;

alter table BODEGA
   add constraint FK_BODEGA_SUCURSAL foreign key (SUC_CODIGO)
      references SUCURSAL (SUC_CODIGO)
      on delete restrict on update restrict;

alter table DEPARTAMENTO
   add constraint FK_DEPARTAMENTO_EMPRESA foreign key (EMP_RUC)
      references EMPRESA (EMP_RUC)
      on delete restrict on update restrict;

alter table EMPLEADO
   add constraint FK_EMPLEADO_EMPRESA foreign key (EMP_RUC)
      references EMPRESA (EMP_RUC)
      on delete restrict on update restrict;

alter table EMPLEADO
   add constraint FK_EMPLEADO_SUCURSAL foreign key (SUC_CODIGO)
      references SUCURSAL (SUC_CODIGO)
      on delete restrict on update restrict;

alter table EMPLEADO
   add constraint FK_EMPLEADO_CIUDAD foreign key (CIU_CODIGO)
      references CIUDAD (CIU_CODIGO)
      on delete restrict on update restrict;

alter table EMPLEADO
   add constraint FK_EMPLEADO_CARGO foreign key (CRG_CODIGO)
      references CARGO (CRG_CODIGO)
      on delete restrict on update restrict;

alter table EMPLEADO
   add constraint FK_EMPLEADO_DEPARTAMENTO foreign key (DPT_CODIGO)
      references DEPARTAMENTO (DPT_CODIGO)
      on delete restrict on update restrict;

alter table CLIENTE
   add constraint FK_CLIENTE_EMPRESA foreign key (EMP_RUC)
      references EMPRESA (EMP_RUC)
      on delete restrict on update restrict;

alter table CLIENTE
   add constraint FK_CLIENTE_CIUDAD foreign key (CIU_CODIGO)
      references CIUDAD (CIU_CODIGO)
      on delete restrict on update restrict;

alter table DIRECCION_CLIENTE
   add constraint FK_DIRCLI_CLIENTE foreign key (CLI_CI_RUC)
      references CLIENTE (CLI_CI_RUC)
      on delete cascade on update restrict;

alter table DIRECCION_CLIENTE
   add constraint FK_DIRCLI_CIUDAD foreign key (CIU_CODIGO)
      references CIUDAD (CIU_CODIGO)
      on delete restrict on update restrict;

alter table USUARIO
   add constraint FK_USUARIO_CLIENTE foreign key (CLI_CI_RUC)
      references CLIENTE (CLI_CI_RUC)
      on delete restrict on update restrict;

alter table USUARIO
   add constraint FK_USUARIO_EMPLEADO foreign key (PLE_CEDULA)
      references EMPLEADO (PLE_CEDULA)
      on delete restrict on update restrict;

alter table USUARIO_ROL
   add constraint FK_USUROL_USUARIO foreign key (USR_ID)
      references USUARIO (USR_ID)
      on delete cascade on update restrict;

alter table USUARIO_ROL
   add constraint FK_USUROL_ROL foreign key (ROL_CODIGO)
      references ROL (ROL_CODIGO)
      on delete restrict on update restrict;

alter table PRODUCTO
   add constraint FK_PRODUCTO_UNIDMED foreign key (UNM_CODIGO)
      references UNIDAD_MEDIDA (UNM_CODIGO)
      on delete restrict on update restrict;

alter table PRODUCTO
   add constraint FK_PRODUCTO_CATEGORIA foreign key (CAT_CODIGO)
      references CATEGORIA (CAT_CODIGO)
      on delete restrict on update restrict;

alter table PRODUCTO
   add constraint FK_PRODUCTO_MARCA foreign key (MAR_CODIGO)
      references MARCA (MAR_CODIGO)
      on delete restrict on update restrict;

alter table PRESENTACION_PRODUCTO
   add constraint FK_PRESPROD_PRODUCTO foreign key (PRD_CODIGO)
      references PRODUCTO (PRD_CODIGO)
      on delete restrict on update restrict;

alter table PRESENTACION_PRODUCTO
   add constraint FK_PRESPROD_UNIDMED foreign key (UNM_CODIGO)
      references UNIDAD_MEDIDA (UNM_CODIGO)
      on delete restrict on update restrict;

alter table ESPECIFICACION_PRODUCTO
   add constraint FK_ESPPROD_PRODUCTO foreign key (PRD_CODIGO)
      references PRODUCTO (PRD_CODIGO)
      on delete cascade on update restrict;

alter table RESENA_PRODUCTO
   add constraint FK_RESENA_PRODUCTO foreign key (PRD_CODIGO)
      references PRODUCTO (PRD_CODIGO)
      on delete cascade on update restrict;

alter table RESENA_PRODUCTO
   add constraint FK_RESENA_CLIENTE foreign key (CLI_CI_RUC)
      references CLIENTE (CLI_CI_RUC)
      on delete restrict on update restrict;

alter table PROD_BODGA
   add constraint FK_PRODBOD_PRODUCTO foreign key (PRD_CODIGO)
      references PRODUCTO (PRD_CODIGO)
      on delete restrict on update restrict;

alter table PROD_BODGA
   add constraint FK_PRODBOD_BODEGA foreign key (BOD_CODIGO)
      references BODEGA (BOD_CODIGO)
      on delete restrict on update restrict;

alter table CARRITO
   add constraint FK_CARRITO_CLIENTE foreign key (CLI_CI_RUC)
      references CLIENTE (CLI_CI_RUC)
      on delete restrict on update restrict;

alter table CARRITO
   add constraint FK_CARRITO_SUCURSAL foreign key (SUC_CODIGO)
      references SUCURSAL (SUC_CODIGO)
      on delete restrict on update restrict;

alter table CARRITO
   add constraint FK_CARRITO_CUPON foreign key (CUP_CODIGO)
      references CUPON (CUP_CODIGO)
      on delete set null on update restrict;

alter table PROD_CARRITO
   add constraint FK_PRODCAR_CARRITO foreign key (CRR_ID)
      references CARRITO (CRR_ID)
      on delete cascade on update restrict;

alter table PROD_CARRITO
   add constraint FK_PRODCAR_PRESENTACION foreign key (PRP_CODIGO)
      references PRESENTACION_PRODUCTO (PRP_CODIGO)
      on delete restrict on update restrict;

alter table FACTURA
   add constraint FK_FACTURA_SUCURSAL foreign key (SUC_CODIGO)
      references SUCURSAL (SUC_CODIGO)
      on delete restrict on update restrict;

alter table FACTURA
   add constraint FK_FACTURA_EMPLEADO foreign key (PLE_CEDULA)
      references EMPLEADO (PLE_CEDULA)
      on delete restrict on update restrict;

alter table FACTURA
   add constraint FK_FACTURA_CLIENTE foreign key (CLI_CI_RUC)
      references CLIENTE (CLI_CI_RUC)
      on delete restrict on update restrict;

alter table FACTURA
   add constraint FK_FACTURA_DIRECCION foreign key (DIR_CODIGO)
      references DIRECCION_CLIENTE (DIR_CODIGO)
      on delete restrict on update restrict;

alter table FACTURA
   add constraint FK_FACTURA_CUPON foreign key (CUP_CODIGO)
      references CUPON (CUP_CODIGO)
      on delete restrict on update restrict;

alter table DETALLE_FACTURA
   add constraint FK_DETFACT_FACTURA foreign key (FAC_NUMERO)
      references FACTURA (FAC_NUMERO)
      on delete cascade on update restrict;

alter table DETALLE_FACTURA
   add constraint FK_DETFACT_PRESENTACION foreign key (PRP_CODIGO)
      references PRESENTACION_PRODUCTO (PRP_CODIGO)
      on delete restrict on update restrict;

alter table PROMO_PROD
   add constraint FK_PROMOPROD_PRODUCTO foreign key (PRD_CODIGO)
      references PRODUCTO (PRD_CODIGO)
      on delete cascade on update restrict;

alter table PROMO_PROD
   add constraint FK_PROMOPROD_PROMOCION foreign key (PRM_NUMERO)
      references PROMOCION (PRM_NUMERO)
      on delete cascade on update restrict;

alter table PROVE_PROD
   add constraint FK_PROVEPROD_PRODUCTO foreign key (PRD_CODIGO)
      references PRODUCTO (PRD_CODIGO)
      on delete restrict on update restrict;

alter table PROVE_PROD
   add constraint FK_PROVEPROD_PROVEEDOR foreign key (PRV_CI_RUC)
      references PROVEEDOR (PRV_CI_RUC)
      on delete restrict on update restrict;

alter table ORDEN_COMPRA
   add constraint FK_ORDCOMP_PROVEEDOR foreign key (PRV_CI_RUC)
      references PROVEEDOR (PRV_CI_RUC)
      on delete restrict on update restrict;

alter table ORDEN_COMPRA
   add constraint FK_ORDCOMP_EMPLEADO foreign key (PLE_CEDULA)
      references EMPLEADO (PLE_CEDULA)
      on delete restrict on update restrict;

alter table PROD_ORDENCOMPRA
   add constraint FK_PRODORC_PRODUCTO foreign key (PRD_CODIGO)
      references PRODUCTO (PRD_CODIGO)
      on delete restrict on update restrict;

alter table PROD_ORDENCOMPRA
   add constraint FK_PRODORC_ORDCOMP foreign key (ORC_NUMERO)
      references ORDEN_COMPRA (ORC_NUMERO)
      on delete cascade on update restrict;

alter table LOTE_ENTRADA
   add constraint FK_LOTE_BODEGA foreign key (BOD_CODIGO)
      references BODEGA (BOD_CODIGO)
      on delete restrict on update restrict;

alter table LOTE_ENTRADA
   add constraint FK_LOTE_ORDCOMP foreign key (ORC_NUMERO)
      references ORDEN_COMPRA (ORC_NUMERO)
      on delete restrict on update restrict;

alter table LOTE_ENTRADA
   add constraint FK_LOTE_PRODUCTO foreign key (PRD_CODIGO)
      references PRODUCTO (PRD_CODIGO)
      on delete restrict on update restrict;

alter table KARDEX
   add constraint FK_KARDEX_BODEGA foreign key (BOD_CODIGO)
      references BODEGA (BOD_CODIGO)
      on delete restrict on update restrict;

alter table KARDEX
   add constraint FK_KARDEX_PRODUCTO foreign key (PRD_CODIGO)
      references PRODUCTO (PRD_CODIGO)
      on delete restrict on update restrict;

alter table KARDEX
   add constraint FK_KARDEX_LOTE foreign key (LOT_NUMERO)
      references LOTE_ENTRADA (LOT_NUMERO)
      on delete restrict on update restrict;

alter table KARDEX
   add constraint FK_KARDEX_UNIDMED foreign key (UNM_CODIGO)
      references UNIDAD_MEDIDA (UNM_CODIGO)
      on delete restrict on update restrict;

alter table KARDEX
   add constraint FK_KARDEX_TRANSACCION foreign key (TRN_CODIGO)
      references TRANSACCION (TRN_CODIGO)
      on delete restrict on update restrict;

alter table KARDEX
   add constraint FK_KARDEX_FACTURA foreign key (FAC_NUMERO)
      references FACTURA (FAC_NUMERO)
      on delete restrict on update restrict;