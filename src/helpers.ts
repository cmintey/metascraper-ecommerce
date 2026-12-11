import type { RulesOptions, RulesTestOptions, Test } from "metascraper";

type JsonLdItem = Record<string, unknown>;

const isProductType = (type: unknown) =>
    (Array.isArray(type) ? type : [type]).some((t) => t === "Product" || t === "ProductGroup");

/**
 * Returns the first JSON-LD item whose `@type` is `Product` or `ProductGroup`, looking in every
 * `application/ld+json` script and inside `@graph`. Pages often have other blocks first
 * (`Organization`, `WebSite`, `BreadcrumbList`) whose `name` is not the product's.
 */
export const $jsonldProduct = ($: RulesTestOptions["htmlDom"]): JsonLdItem | undefined => {
    for (const element of $('script[type="application/ld+json"]').toArray()) {
        let json: unknown;
        try {
            json = JSON.parse($(element).text());
        } catch {
            continue;
        }
        const items = (Array.isArray(json) ? json : [json]).flatMap((item: unknown) => {
            const graph = (item as JsonLdItem | null)?.["@graph"];
            return Array.isArray(graph) ? graph : [item];
        });
        const product = items.find(
            (item: unknown): item is JsonLdItem =>
                typeof item === "object" && item !== null && isProductType((item as JsonLdItem)["@type"]),
        );
        if (product) return product;
    }
};

export const toPriceFormat = (price: string | undefined | null) => {
    if (!price) return;

    if (typeof price === "string") {
        // remove all non-numeric characters and symbols like $, € and others others.
        // except for '.' and ','
        price = price.replace(/[^\d.,]/g, "");

        price = /^(\d+\.?){1}(\.\d{2,3})*,\d{1,2}$/.test(price)
            ? price.replace(/\./g, "").replace(",", ".") // case 1: price is formatted as '12.345,67'
            : price.replace(/,/g, ""); // case 2: price is formatted as '12,345.67'
    }

    const num = parseFloat(price);

    if (Number.isNaN(num)) {
        return;
    }

    return num.toFixed(2);
};

export function ruleWithTest(rule: RulesOptions, test: Test): RulesOptions {
    rule.test = test;
    return rule;
}
