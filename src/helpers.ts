import { jsonld } from "@metascraper/helpers";
import { decodeHTML } from "entities";
import type { RulesOptions, RulesTestOptions, Test } from "metascraper";

type JsonLdNode = Record<string, unknown>;

const PRODUCT_TYPES = new Set(["Product", "ProductGroup"]);

const isJsonLdNode = (value: unknown): value is JsonLdNode =>
    typeof value === "object" && value !== null && !Array.isArray(value);

// Accepts "Product", "https://schema.org/Product" (or http) and arrays of types.
const isProductType = (type: unknown) =>
    (Array.isArray(type) ? type : [type]).some(
        (t) => typeof t === "string" && PRODUCT_TYPES.has(t.replace(/^https?:\/\/schema\.org\//, "")),
    );

function* jsonLdNodes(value: unknown): Generator<JsonLdNode> {
    if (Array.isArray(value)) {
        for (const item of value) yield* jsonLdNodes(item);
        return;
    }
    if (!isJsonLdNode(value)) return;
    yield value;
    if (value["@graph"] !== undefined) yield* jsonLdNodes(value["@graph"]);
}

/**
 * Returns the name of the first JSON-LD node typed `Product` or `ProductGroup` that has a
 * non-empty string name. Pages often have other blocks first (`Organization`, `WebSite`,
 * `BreadcrumbList`) whose `name` is not the product's, and `$jsonld("name")` returns the first
 * `name` on the page. Uses the same parsed (and repaired) JSON-LD and the same HTML entity
 * decoding as `$jsonld`.
 */
export const $jsonldProductName = ($: RulesTestOptions["htmlDom"]): string | undefined => {
    for (const node of jsonLdNodes(jsonld($))) {
        if (!isProductType(node["@type"]) || typeof node.name !== "string") continue;
        const name = decodeHTML(node.name).trim();
        if (name) return name;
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
