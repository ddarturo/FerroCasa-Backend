import bcrypt from 'bcryptjs';
import Database from './database/Database.js';
import { TABLE_REGISTRY, TABLE_MAP } from './tableRegistry.js';

const prisma = Database.getInstance().client;

class AdminEntityModel {
  getMeta(entityKey) {
    const meta = TABLE_MAP.get(entityKey);
    if (!meta) {
      const err = new Error(`Tabla '${entityKey}' no registrada en el sistema.`);
      err.status = 404;
      err.code = 'ENTITY_NOT_FOUND';
      throw err;
    }
    return meta;
  }

  /**
   * Codifica la clave primaria (simple o compuesta) en un string seguro para URL
   */
  encodePk(meta, row) {
    if (meta.pk.length === 1) {
      return String(row[meta.pk[0]]);
    }
    return meta.pk.map((k) => encodeURIComponent(String(row[k]))).join('::');
  }

  coerceValue(field, rawValue) {
    if (rawValue === undefined || rawValue === null || rawValue === '') {
      return field.required ? undefined : null;
    }

    const type = field.valueType || field.type;
    if (type === 'int') {
      const n = parseInt(rawValue, 10);
      if (Number.isNaN(n)) {
        const err = new Error(`El campo '${field.label}' debe ser un número entero válido.`);
        err.status = 400;
        throw err;
      }
      return n;
    }

    if (type === 'decimal') {
      const n = parseFloat(rawValue);
      if (Number.isNaN(n)) {
        const err = new Error(`El campo '${field.label}' debe ser un número decimal válido.`);
        err.status = 400;
        throw err;
      }
      return n;
    }

    if (type === 'date' || type === 'datetime') {
      const d = new Date(rawValue);
      if (Number.isNaN(d.getTime())) {
        const err = new Error(`El campo '${field.label}' debe ser una fecha válida.`);
        err.status = 400;
        throw err;
      }
      return d;
    }

    let str = String(rawValue).trim();
    if (field.case === 'upper') str = str.toUpperCase();
    if (field.case === 'lower') str = str.toLowerCase();
    return str;
  }

  parsePkWhere(meta, rawId) {
    if (meta.pk.length === 1) {
      const pkFieldName = meta.pk[0];
      const fieldMeta = meta.fields.find((f) => f.name === pkFieldName);
      const val = this.coerceValue(fieldMeta, decodeURIComponent(String(rawId)));
      return { [pkFieldName]: val };
    }

    const parts = String(rawId).split('::');
    if (parts.length !== meta.pk.length) {
      const err = new Error('Clave primaria compuesta inválida.');
      err.status = 400;
      throw err;
    }

    const compositeKeyName = meta.pk.join('_');
    const compositeObj = {};
    meta.pk.forEach((pkName, idx) => {
      const fMeta = meta.fields.find((f) => f.name === pkName);
      compositeObj[pkName] = this.coerceValue(fMeta, decodeURIComponent(parts[idx]));
    });
    return { [compositeKeyName]: compositeObj };
  }

  sanitizeRowForOutput(meta, row) {
    const out = {};
    for (const [k, v] of Object.entries(row)) {
      if (k === 'usr_password_hash') continue; // Nunca exponer hash de contraseña
      if (v instanceof Date) {
        out[k] = v.toISOString();
      } else if (v !== null && typeof v === 'object' && typeof v.toNumber === 'function') {
        out[k] = v.toNumber();
      } else {
        out[k] = v;
      }
    }
    out.__pk = this.encodePk(meta, row);
    return out;
  }

  async getFkOptionsForMeta(meta) {
    const fkKeys = new Set();
    meta.fields.forEach((f) => {
      if (f.type === 'fk' && f.fkEntity) fkKeys.add(f.fkEntity);
    });

    const fkOptions = {};
    await Promise.all(
      Array.from(fkKeys).map(async (fkKey) => {
        const fkMeta = TABLE_MAP.get(fkKey);
        if (!fkMeta) return;
        const rows = await prisma[fkKey].findMany({
          take: 300,
          orderBy: { [fkMeta.pk[0]]: 'asc' },
        });
        fkOptions[fkKey] = rows.map((r) => {
          const rawId = r[fkMeta.pk[0]];
          const idVal =
            typeof rawId === 'object' && typeof rawId?.toNumber === 'function'
              ? rawId.toNumber()
              : rawId;
          const lblVal = r[fkMeta.labelField];
          return {
            value: idVal,
            label:
              lblVal && String(lblVal) !== String(idVal)
                ? `${idVal} — ${lblVal}`
                : String(idVal),
          };
        });
      })
    );
    return fkOptions;
  }

  async getFullSchemaWithCounts() {
    const counts = await Promise.all(
      TABLE_REGISTRY.map(async (t) => {
        const total = await prisma[t.key].count();
        return { key: t.key, count: total };
      })
    );
    const countMap = new Map(counts.map((c) => [c.key, c.count]));

    return {
      totalTables: TABLE_REGISTRY.length,
      tables: TABLE_REGISTRY.map((t) => ({
        ...t,
        count: countMap.get(t.key) || 0,
      })),
    };
  }

  async listEntity(entityKey) {
    const meta = this.getMeta(entityKey);
    const [rows, fkOptions] = await Promise.all([
      prisma[entityKey].findMany({
        take: 500,
        orderBy: meta.pk.map((k) => ({ [k]: 'asc' })),
      }),
      this.getFkOptionsForMeta(meta),
    ]);

    return {
      meta,
      fkOptions,
      rows: rows.map((r) => this.sanitizeRowForOutput(meta, r)),
    };
  }

  async buildDataPayload(meta, body, isCreate) {
    const data = {};

    for (const field of meta.fields) {
      if (field.autoGenerated && isCreate) continue;
      if (field.isPk && !isCreate) continue;

      if (field.type === 'password') {
        const rawPass = body[field.name];
        if (isCreate && (!rawPass || String(rawPass).length < 6)) {
          const err = new Error('La contraseña debe tener al menos 6 caracteres.');
          err.status = 400;
          throw err;
        }
        if (rawPass && String(rawPass).trim()) {
          data.usr_password_hash = await bcrypt.hash(String(rawPass), 10);
        }
        continue;
      }

      if (body[field.name] === undefined) {
        if (isCreate && field.required) {
          if (field.default !== undefined) {
            data[field.name] = field.default;
          } else {
            const err = new Error(`El campo '${field.label}' es obligatorio.`);
            err.status = 400;
            throw err;
          }
        }
        continue;
      }

      const coerced = this.coerceValue(field, body[field.name]);
      if (coerced === undefined && isCreate && field.required) {
        const err = new Error(`El campo '${field.label}' es obligatorio.`);
        err.status = 400;
        throw err;
      }
      data[field.name] = coerced;
    }

    return data;
  }

  async createEntity(entityKey, body) {
    const meta = this.getMeta(entityKey);
    const data = await this.buildDataPayload(meta, body, true);
    const created = await prisma[entityKey].create({ data });
    return this.sanitizeRowForOutput(meta, created);
  }

  async updateEntity(entityKey, rawId, body) {
    const meta = this.getMeta(entityKey);
    const where = this.parsePkWhere(meta, rawId);
    const data = await this.buildDataPayload(meta, body, false);

    if (Object.keys(data).length === 0) {
      const err = new Error('No se enviaron campos modificables para actualizar.');
      err.status = 400;
      throw err;
    }

    const updated = await prisma[entityKey].update({ where, data });
    return this.sanitizeRowForOutput(meta, updated);
  }

  async deleteEntity(entityKey, rawId) {
    const meta = this.getMeta(entityKey);
    const where = this.parsePkWhere(meta, rawId);
    try {
      await prisma[entityKey].delete({ where });
      return { deleted: true, entity: entityKey, id: rawId };
    } catch (err) {
      if (err.code === 'P2003') {
        const customErr = new Error(
          `No se puede eliminar este registro de '${meta.label}' porque tiene registros relacionados activos en otras tablas.`
        );
        customErr.status = 409;
        customErr.code = 'FK_CONSTRAINT_PROTECTED';
        throw customErr;
      }
      throw err;
    }
  }
}

export default new AdminEntityModel();
