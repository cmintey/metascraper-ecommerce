import type { HtmlDomType } from "@metascraper/helpers";

import { memoize, memoizeOne } from "./memoize.js";
import { ProductGroupSchema, ProductSchema, type Product, type ProductGroup } from "./schema.js";

type JsonLdNode = {
    "@type"?: string | string[];
    [key: string]: unknown;
};

function normalizeSchemaType(type: string): string {
    try {
        const url = new URL(type);

        if (url.hostname === "schema.org" || url.hostname === "www.schema.org") {
            return url.pathname.replace(/^\//, "");
        }
    } catch {
        // Not a URL
    }

    return type;
}

function matchesSchemaType(value: string | string[] | undefined, schemaType: string): boolean {
    if (!value) {
        return false;
    }

    const target = normalizeSchemaType(schemaType);

    const types = Array.isArray(value) ? value : [value];

    return types.some((type) => normalizeSchemaType(type) === target);
}

const findSchemaType = memoize((input: unknown, schemaType: string): JsonLdNode[] => {
    const results: JsonLdNode[] = [];

    function visit(node: unknown): void {
        if (!node || typeof node !== "object") {
            return;
        }

        if (Array.isArray(node)) {
            node.forEach(visit);
            return;
        }

        const obj = node as JsonLdNode;

        if (matchesSchemaType(obj["@type"], schemaType)) {
            results.push(obj);
        }

        for (const value of Object.values(obj)) {
            visit(value);
        }
    }

    visit(input);

    return results;
});

const getJsonLdDocuments = memoizeOne(($: HtmlDomType): unknown[] => {
    return $('script[type="application/ld+json"]')
        .toArray()
        .flatMap((element) => {
            try {
                return [JSON.parse($(element).text())];
            } catch {
                return [];
            }
        });
});

function jsonld<T>(
    $: HtmlDomType,
    schemaType: string,
    validator: (obj: JsonLdNode) => T,
    scorer?: (obj: T) => number,
): T | undefined {
    const documents = getJsonLdDocuments($);

    let bestMatch: T | undefined;
    let bestScore = -1;

    for (const doc of documents) {
        const matches = findSchemaType(doc, schemaType);

        for (const match of matches) {
            try {
                const parsed = validator(match);
                const score = scorer ? scorer(parsed) : 0;

                if (score > bestScore) {
                    bestMatch = parsed;
                    bestScore = score;
                }
            } catch {
                continue;
            }
        }
    }

    return bestMatch;
}

function scoreProduct(product: Product): number {
    let score = 0;

    if (product.name) score += 10;
    if (product.image) score += 10;
    if (product.brand) score += 5;
    if (product.sku) score += 5;
    if (product.url) score += 5;

    if (product.offers) {
        score += 20;

        const offer = Array.isArray(product.offers) ? product.offers[0] : product.offers;

        if (offer?.price) score += 10;
        if (offer?.priceCurrency) score += 5;
        if (offer?.seller) score += 5;
    }

    return score;
}

function scoreProductGroup(group: ProductGroup): number {
    let score = 0;

    if (group.name) score += 10;
    if (group.image) score += 10;
    if (group.brand) score += 5;
    if (group.url) score += 5;
    if (group.hasVariant) score += scoreProduct(group.hasVariant);

    return score;
}

const productValidator: (obj: JsonLdNode) => Product = memoize((obj) => ProductSchema.parse(obj));

const productGroupValidator: (obj: JsonLdNode) => ProductGroup = memoize((obj) => ProductGroupSchema.parse(obj));

export function jsonldProduct($: HtmlDomType): Product | undefined {
    return jsonld<Product>($, "Product", productValidator, scoreProduct);
}

export function jsonldProductGroup($: HtmlDomType): ProductGroup | undefined {
    return jsonld<ProductGroup>($, "ProductGroup", productGroupValidator, scoreProductGroup);
}
