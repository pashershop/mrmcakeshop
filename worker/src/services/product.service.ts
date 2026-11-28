import { CategoryRepository } from '../repositories/category.repository.ts';
import { ProductRepository } from '../repositories/product.repository.ts';
import { generateId } from '../utils/crypto.ts';
import { badRequest, conflict, notFound } from '../utils/errors.ts';
import { validateCreateProductBody } from '../validators/product.validator.ts';
import { AuditService } from './audit.service.ts';

function minorToBdt(minor: number): number {
  return Math.round(minor / 100);
}

export class ProductService {
  constructor(
    private readonly productRepo: ProductRepository,
    private readonly categoryRepo: CategoryRepository,
    private readonly audit?: AuditService
  ) {}

  async listPublicProducts(url: URL) {
    const categorySlug = url.searchParams.get('category') || undefined;
    const search = url.searchParams.get('search') || undefined;
    const bestsellerOnly = url.searchParams.get('bestseller') === '1';
    const featuredOnly = url.searchParams.get('featured') === '1';
    const sort = url.searchParams.get('sort') || 'featured';
    const pageRaw = url.searchParams.get('page');
    const limitRaw = url.searchParams.get('limit');
    const limit = limitRaw ? Math.min(100, Math.max(1, Number.parseInt(limitRaw, 10) || 24)) : undefined;
    const page = pageRaw ? Math.max(1, Number.parseInt(pageRaw, 10) || 1) : 1;
    const offset = limit ? (page - 1) * limit : undefined;

    const rows = await this.productRepo.listPublicProducts({
      categorySlug,
      search,
      bestsellerOnly,
      featuredOnly,
      sort,
      limit,
      offset,
    });

    const variants = await this.productRepo.listAllVariantsForProducts(rows.map((r) => r.id));
    const variantMap = new Map<string, typeof variants>();
    for (const v of variants) {
      if (v.is_available !== 1) continue;
      const list = variantMap.get(v.product_id) ?? [];
      list.push(v);
      variantMap.set(v.product_id, list);
    }

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      shortDescription: row.short_description,
      description: row.description,
      categoryId: row.category_id,
      categoryName: row.category_name || '',
      categorySlug: row.category_slug || '',
      thumbnailUrl: row.thumbnail_url,
      gallery: safeParseStringArray(row.gallery_json),
      basePrice: minorToBdt(row.base_price),
      originalPrice: row.original_price !== null ? minorToBdt(row.original_price) : null,
      isFeatured: row.is_featured === 1,
      isBestseller: row.is_bestseller === 1,
      isAvailable: row.is_available === 1,
      preparationTime: row.preparation_time,
      createdAt: row.created_at,
      variants: (variantMap.get(row.id) ?? []).map((v) => ({
        id: v.id,
        size: v.size,
        flavour: v.flavour,
        eggType: v.egg_type,
        additionalPrice: minorToBdt(v.additional_price),
        isAvailable: v.is_available === 1,
      })),
    }));
  }

  async getPublicProductBySlug(slug: string) {
    const { product, variants } = await this.productRepo.findPublicBySlug(slug);
    if (!product) {
      throw notFound('Product not found', 'PRODUCT_NOT_FOUND');
    }

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      shortDescription: product.short_description,
      description: product.description,
      categoryId: product.category_id,
      categoryName: product.category_name || '',
      categorySlug: product.category_slug || '',
      thumbnailUrl: product.thumbnail_url,
      gallery: safeParseStringArray(product.gallery_json),
      basePrice: minorToBdt(product.base_price),
      originalPrice:
        product.original_price !== null ? minorToBdt(product.original_price) : null,
      isFeatured: product.is_featured === 1,
      isBestseller: product.is_bestseller === 1,
      isAvailable: product.is_available === 1,
      preparationTime: product.preparation_time,
      variants: variants.map((v) => ({
        id: v.id,
        size: v.size,
        flavour: v.flavour,
        eggType: v.egg_type,
        additionalPrice: minorToBdt(v.additional_price),
        isAvailable: v.is_available === 1,
      })),
    };
  }

  async listAdminProducts() {
    const rows = await this.productRepo.listAdminProducts();
    const variants = await this.productRepo.listAllVariantsForProducts(rows.map((r) => r.id));
    const variantMap = new Map<string, typeof variants>();
    for (const v of variants) {
      const list = variantMap.get(v.product_id) ?? [];
      list.push(v);
      variantMap.set(v.product_id, list);
    }

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      shortDescription: row.short_description,
      description: row.description,
      categoryId: row.category_id,
      categoryName: row.category_name || '',
      thumbnailUrl: row.thumbnail_url,
      gallery: safeParseStringArray(row.gallery_json),
      basePrice: minorToBdt(row.base_price),
      originalPrice: row.original_price !== null ? minorToBdt(row.original_price) : null,
      isFeatured: row.is_featured === 1,
      isBestseller: row.is_bestseller === 1,
      isAvailable: row.is_available === 1,
      preparationTime: row.preparation_time,
      createdAt: row.created_at,
      variants: (variantMap.get(row.id) ?? []).map((v) => ({
        id: v.id,
        size: v.size,
        flavour: v.flavour,
        eggType: v.egg_type,
        additionalPrice: minorToBdt(v.additional_price),
        isAvailable: v.is_available === 1,
      })),
    }));
  }

  async getAdminProductById(id: string) {
    const { product, variants } = await this.productRepo.findAdminById(id);
    if (!product) {
      throw notFound('Product not found', 'PRODUCT_NOT_FOUND');
    }
    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      shortDescription: product.short_description,
      description: product.description,
      categoryId: product.category_id,
      categoryName: product.category_name || '',
      thumbnailUrl: product.thumbnail_url,
      gallery: safeParseStringArray(product.gallery_json),
      basePrice: minorToBdt(product.base_price),
      originalPrice:
        product.original_price !== null ? minorToBdt(product.original_price) : null,
      isFeatured: product.is_featured === 1,
      isBestseller: product.is_bestseller === 1,
      isAvailable: product.is_available === 1,
      preparationTime: product.preparation_time,
      createdAt: product.created_at,
      variants: variants.map((v) => ({
        id: v.id,
        size: v.size,
        flavour: v.flavour,
        eggType: v.egg_type,
        additionalPrice: minorToBdt(v.additional_price),
        isAvailable: v.is_available === 1,
      })),
    };
  }

  async createAdminProduct(body: unknown, adminId: string | null = null) {
    const input = validateCreateProductBody(body);
    const category = await this.categoryRepo.findById(input.category_id);
    if (!category) {
      throw badRequest('Referenced category does not exist', 'INVALID_CATEGORY');
    }

    const id = generateId();
    try {
      await this.productRepo.createProduct({
        id,
        name: input.name,
        slug: input.slug,
        short_description: input.short_description,
        description: input.description,
        category_id: input.category_id,
        thumbnail_url: input.thumbnail_url,
        gallery_json: input.gallery_json,
        base_price: input.base_price_minor,
        original_price: input.original_price_minor,
        is_featured: input.is_featured,
        is_bestseller: input.is_bestseller,
        is_available: input.is_available,
        preparation_time: input.preparation_time,
        variants: input.variants,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('UNIQUE')) {
        throw conflict('A product with this slug already exists', 'DUPLICATE_SLUG');
      }
      throw err;
    }

    await this.audit?.log({
      adminId,
      actionType: 'PRODUCT_CREATED',
      resourceType: 'product',
      resourceId: id,
      metadata: { name: input.name, slug: input.slug, variantCount: input.variants.length },
    });

    return this.getAdminProductById(id);
  }

  async updateAdminProduct(id: string, body: unknown, adminId: string | null = null) {
    const { product } = await this.productRepo.findAdminById(id);
    if (!product) {
      throw notFound('Product not found', 'PRODUCT_NOT_FOUND');
    }

    const input = validateCreateProductBody(body);
    const category = await this.categoryRepo.findById(input.category_id);
    if (!category) {
      throw badRequest('Referenced category does not exist', 'INVALID_CATEGORY');
    }

    try {
      await this.productRepo.updateProduct(id, {
        name: input.name,
        slug: input.slug,
        short_description: input.short_description,
        description: input.description,
        category_id: input.category_id,
        thumbnail_url: input.thumbnail_url,
        gallery_json: input.gallery_json,
        base_price: input.base_price_minor,
        original_price: input.original_price_minor,
        is_featured: input.is_featured,
        is_bestseller: input.is_bestseller,
        is_available: input.is_available,
        preparation_time: input.preparation_time,
        variants: input.variants,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('UNIQUE')) {
        throw conflict('Another product with this slug already exists', 'DUPLICATE_SLUG');
      }
      throw err;
    }

    await this.audit?.log({
      adminId,
      actionType: 'PRODUCT_UPDATED',
      resourceType: 'product',
      resourceId: id,
      metadata: { name: input.name, slug: input.slug, variantCount: input.variants.length },
    });

    return this.getAdminProductById(id);
  }

  async deleteAdminProduct(id: string, adminId: string | null = null) {
    const { product } = await this.productRepo.findAdminById(id);
    if (!product) {
      throw notFound('Product not found', 'PRODUCT_NOT_FOUND');
    }

    await this.productRepo.deleteProduct(id);
    await this.audit?.log({
      adminId,
      actionType: 'PRODUCT_DELETED',
      resourceType: 'product',
      resourceId: id,
      metadata: { name: product.name, slug: product.slug },
    });

    return { deleted: true, id };
  }
}

function safeParseStringArray(json: string): string[] {
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
