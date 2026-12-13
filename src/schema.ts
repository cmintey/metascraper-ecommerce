import { decodeHTML } from "entities";
import { z } from "zod";

const DecodedStringSchema = z
    .string()
    .trim()
    .transform((value) => decodeHTML(value))
    .transform((value) => (value === null ? undefined : value));

const SchemaSchema = (schemaName: string) =>
    z
        .union([
            z.literal(schemaName),
            z.literal("https://schema.org/" + schemaName),
            z.literal("http://schema.org/" + schemaName),
        ])
        .optional();

const ImageObjectSchema = z.object({
    "@type": SchemaSchema("ImageObject"),
    url: z.string().optional(),
    contentUrl: z.string().optional(),
});

const ImageSchema = z
    .union([z.string(), ImageObjectSchema, z.array(z.union([z.string(), ImageObjectSchema]))])
    .optional()
    .transform((value) => {
        if (!value) {
            return undefined;
        }
        if (typeof value === "string") {
            return value;
        }
        if (Array.isArray(value)) {
            const first = value[0];
            if (!first) {
                return undefined;
            }
            if (typeof first === "string") {
                return first;
            }
            return first.url ?? first.contentUrl;
        }

        return value.url ?? value.contentUrl;
    });

const OrganizationSchema = z.object({
    "@type": z.string().optional(),
    name: DecodedStringSchema.optional(),
    url: z.string().optional(),
});

const BrandSchema = z.union([z.string(), OrganizationSchema]).transform((value) => {
    if (!value) {
        return undefined;
    }
    if (typeof value === "string") {
        return value;
    }
    return value.name;
});

const OfferSchema = z.object({
    "@type": z.union([SchemaSchema("Offer"), SchemaSchema("AggregateOffer")]).optional(),
    price: z.union([z.string(), z.number()]).optional(),
    lowPrice: z.union([z.string(), z.number()]).optional(),
    highPrice: z.union([z.string(), z.number()]).optional(),
    priceCurrency: z.string().optional(),
    seller: BrandSchema.optional(),
    sku: z.string().optional(),
});

export const ProductSchema = z.object({
    "@type": z.union([SchemaSchema("Product"), z.array(z.string())]),
    name: DecodedStringSchema.optional(),
    url: z.string().optional(),
    image: ImageSchema,
    sku: z.string().optional(),
    seller: BrandSchema.optional(),
    brand: BrandSchema.optional(),
    offers: z
        .union([OfferSchema, z.array(z.union([OfferSchema]))])
        .optional()
        .transform((value) => {
            if (!value) {
                return undefined;
            }

            return Array.isArray(value) ? value[0] : value;
        }),
});

export type Product = z.infer<typeof ProductSchema>;

export const ProductGroupSchema = z.object({
    "@type": z.union([SchemaSchema("ProductGroup"), z.array(z.string())]),
    name: DecodedStringSchema.optional(),
    url: z.string().optional(),
    image: ImageSchema,
    brand: BrandSchema.optional(),
    hasVariant: z
        .union([ProductSchema, z.array(ProductSchema)])
        .optional()
        .transform((value) => {
            if (!value) {
                return undefined;
            }

            return Array.isArray(value) ? value[0] : value;
        }),
});

export type ProductGroup = z.infer<typeof ProductGroupSchema>;
