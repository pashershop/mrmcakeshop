import { ProductRow, ProductVariantRow } from '../types/api.ts';
import { D1Database } from '../types/env.ts';
import { generateId } from '../utils/crypto.ts';
import { ProductVariantInput } from '../validators/product.validator.ts';

export class ProductRepository {
  constructor(private readonly db: D1Database) {}

  async listPublicProducts(filters: {
    categorySlug?: string;
    search?: string;
    bestsellerOnly?: boolean;
    featuredOnly?: boolean;
    sort?: string;
    limit?: number;
    offset?: number;
  }): Promise<ProductRow[]> {
    const conditions: string[] = ['p.is_available = 1', 'c.is_active = 1'];
    const params: unknown[] = [];

    if (filters.categorySlug && filters.categorySlug !== 'all') {
      conditions.push('c.slug = ?');
      params.push(filters.categorySlug);
    }
    if (filters.bestsellerOnly) {
      conditions.push('p.is_bestseller = 1');
    }
    if (filters.featuredOnly) {
      conditions.push('p.is_featured = 1');
    }
    if (filters.search) {
      conditions.push("(LOWER(p.name) LIKE ? ESCAPE '\\' OR LOWER(p.short_description) LIKE ? ESCAPE '\\')");
      const escaped = filters.search.toLowerCase().replace(/[\\%_]/g, '\\$&');
      const term = `%${escaped}%`;
      params.push(term, term);
    }

    let orderClause = 'p.is_featured DESC, p.created_at DESC';
    switch (filters.sort) {
      case 'price-asc':
        orderClause = 'p.base_price ASC';
        break;
      case 'price-desc':
        orderClause = 'p.base_price DESC';
        break;
      case 'newest':
        orderClause = 'p.created_at DESC';
        break;
    }

    const limitClause =
      typeof filters.limit === 'number' && filters.limit > 0
        ? ` LIMIT ${Math.min(100, Math.floor(filters.limit))} OFFSET ${Math.max(0, Math.floor(filters.offset ?? 0))}`
        : '';

    const sql = `
      SELECT p.id, p.name, p.slug, p.short_description, p.description,
             p.category_id, c.name AS category_name, c.slug AS category_slug,
             p.thumbnail_url, p.gallery_json, p.base_price, p.original_price,
             p.is_featured, p.is_bestseller, p.is_available, p.preparation_time,
             p.created_at, p.updated_at
      FROM products p
      INNER JOIN categories c ON c.id = p.category_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY ${orderClause}${limitClause}
    `;

    const res = await this.db.prepare(sql).bind(...params).all<ProductRow>();
    return res.results;
  }

  async listAllVariantsForProducts(productIds: string[]): Promise<ProductVariantRow[]> {
    if (productIds.length === 0) return [];
    const placeholders = productIds.map(() => '?').join(',');
    const res = await this.db
      .prepare(
        `SELECT id, product_id, size, flavour, egg_type, additional_price, is_available, created_at, updated_at
         FROM product_variants
         WHERE product_id IN (${placeholders})`
      )
      .bind(...productIds)
      .all<ProductVariantRow>();
    return res.results;
  }

  async findPublicBySlug(slug: string): Promise<{
    product: ProductRow | null;
    variants: ProductVariantRow[];
  }> {
    const product = await this.db
      .prepare(
        `SELECT p.id, p.name, p.slug, p.short_description, p.description,
                p.category_id, c.name AS category_name, c.slug AS category_slug,
                p.thumbnail_url, p.gallery_json, p.base_price, p.original_price,
                p.is_featured, p.is_bestseller, p.is_available, p.preparation_time,
                p.created_at, p.updated_at
         FROM products p
         INNER JOIN categories c ON c.id = p.category_id
         WHERE p.slug = ? AND p.is_available = 1 AND c.is_active = 1
         LIMIT 1`
      )
      .bind(slug)
      .first<ProductRow>();

    if (!product) {
      return { product: null, variants: [] };
    }

    const variantsRes = await this.db
      .prepare(
        `SELECT id, product_id, size, flavour, egg_type, additional_price, is_available, created_at, updated_at
         FROM product_variants
         WHERE product_id = ? AND is_available = 1`
      )
      .bind(product.id)
      .all<ProductVariantRow>();

    return { product, variants: variantsRes.results };
  }

  async findAdminById(id: string): Promise<{
    product: ProductRow | null;
    variants: ProductVariantRow[];
  }> {
    const product = await this.db
      .prepare(
        `SELECT p.id, p.name, p.slug, p.short_description, p.description,
                p.category_id, c.name AS category_name, c.slug AS category_slug,
                p.thumbnail_url, p.gallery_json, p.base_price, p.original_price,
                p.is_featured, p.is_bestseller, p.is_available, p.preparation_time,
                p.created_at, p.updated_at
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE p.id = ?
         LIMIT 1`
      )
      .bind(id)
      .first<ProductRow>();

    if (!product) {
      return { product: null, variants: [] };
    }

    const variantsRes = await this.db
      .prepare(
        `SELECT id, product_id, size, flavour, egg_type, additional_price, is_available, created_at, updated_at
         FROM product_variants
         WHERE product_id = ?
         ORDER BY created_at ASC`
      )
      .bind(id)
      .all<ProductVariantRow>();

    return { product, variants: variantsRes.results };
  }

  async listAdminProducts(): Promise<ProductRow[]> {
    const res = await this.db
      .prepare(
        `SELECT p.id, p.name, p.slug, p.short_description, p.description,
                p.category_id, c.name AS category_name, c.slug AS category_slug,
                p.thumbnail_url, p.gallery_json, p.base_price, p.original_price,
                p.is_featured, p.is_bestseller, p.is_available, p.preparation_time,
                p.created_at, p.updated_at
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         ORDER BY p.created_at DESC`
      )
      .all<ProductRow>();
    return res.results;
  }

  private buildVariantStatements(productId: string, variants: ProductVariantInput[]) {
    return variants.map((v) =>
      this.db
        .prepare(
          `INSERT INTO product_variants (id, product_id, size, flavour, egg_type, additional_price, is_available)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          v.id || generateId(),
          productId,
          v.size,
          v.flavour,
          v.egg_type,
          v.additional_price_minor,
          v.is_available
        )
    );
  }

  async createProduct(params: {
    id: string;
    name: string;
    slug: string;
    short_description: string;
    description: string;
    category_id: string;
    thumbnail_url: string;
    gallery_json: string;
    base_price: number;
    original_price: number | null;
    is_featured: number;
    is_bestseller: number;
    is_available: number;
    preparation_time: string;
    variants?: ProductVariantInput[];
  }): Promise<void> {
    const statements = [
      this.db
        .prepare(
          `INSERT INTO products (
             id, name, slug, short_description, description, category_id,
             thumbnail_url, gallery_json, base_price, original_price,
             is_featured, is_bestseller, is_available, preparation_time
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          params.id,
          params.name,
          params.slug,
          params.short_description,
          params.description,
          params.category_id,
          params.thumbnail_url,
          params.gallery_json,
          params.base_price,
          params.original_price,
          params.is_featured,
          params.is_bestseller,
          params.is_available,
          params.preparation_time
        ),
      ...this.buildVariantStatements(params.id, params.variants ?? []),
    ];

    await this.db.batch(statements);
  }

  async updateProduct(
    id: string,
    params: {
      name: string;
      slug: string;
      short_description: string;
      description: string;
      category_id: string;
      thumbnail_url: string;
      gallery_json: string;
      base_price: number;
      original_price: number | null;
      is_featured: number;
      is_bestseller: number;
      is_available: number;
      preparation_time: string;
      variants: ProductVariantInput[];
    }
  ): Promise<void> {
    const statements = [
      this.db
        .prepare(
          `UPDATE products
           SET name = ?, slug = ?, short_description = ?, description = ?, category_id = ?,
               thumbnail_url = ?, gallery_json = ?, base_price = ?, original_price = ?,
               is_featured = ?, is_bestseller = ?, is_available = ?, preparation_time = ?,
               updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ?`
        )
        .bind(
          params.name,
          params.slug,
          params.short_description,
          params.description,
          params.category_id,
          params.thumbnail_url,
          params.gallery_json,
          params.base_price,
          params.original_price,
          params.is_featured,
          params.is_bestseller,
          params.is_available,
          params.preparation_time,
          id
        ),
      this.db.prepare('DELETE FROM product_variants WHERE product_id = ?').bind(id),
      ...this.buildVariantStatements(id, params.variants),
    ];

    await this.db.batch(statements);
  }

  async deleteProduct(id: string): Promise<void> {
    await this.db.prepare('DELETE FROM products WHERE id = ?').bind(id).run();
  }
}
