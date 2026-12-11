import { expect } from "vitest";

import { test } from "./fixtures.js";
import { useData } from "./util.js";

const url = "https://www.example.com";

const page = (...blocks: string[]) =>
    `<!doctype html><html><head>${blocks
        .map((block) => `<script type="application/ld+json">${block}</script>`)
        .join("")}</head><body></body></html>`;

const organization = JSON.stringify({ "@context": "https://schema.org", "@type": "Organization", name: "Store" });

test("jsonld product name when another jsonld block comes first", async ({ scraper }) => {
    const html = await useData("jsonld_organization_before_product.html");
    const metadata = await scraper({ html, url });
    expect(metadata.name).toBe("Executive Anvil");
    expect(metadata.price).toBe("58.50");
    expect(metadata.currency).toBe("EUR");
});

test.for([
    {
        case: "ProductGroup",
        html: page(organization, JSON.stringify({ "@type": "ProductGroup", name: "Anvil" })),
        expected: "Anvil",
    },
    {
        case: "@type as an array",
        html: page(organization, JSON.stringify({ "@type": ["Thing", "Product"], name: "Anvil" })),
        expected: "Anvil",
    },
    {
        case: "@type as a full schema.org URL",
        html: page(organization, JSON.stringify({ "@type": "https://schema.org/Product", name: "Anvil" })),
        expected: "Anvil",
    },
    {
        case: "@type as an http schema.org URL",
        html: page(organization, JSON.stringify({ "@type": "http://schema.org/Product", name: "Anvil" })),
        expected: "Anvil",
    },
    {
        case: "top-level array",
        html: page(JSON.stringify([JSON.parse(organization), { "@type": "Product", name: "Anvil" }])),
        expected: "Anvil",
    },
    {
        case: "@graph",
        html: page(
            JSON.stringify({
                "@context": "https://schema.org",
                "@graph": [JSON.parse(organization), { "@type": "Product", name: "Anvil" }],
            }),
        ),
        expected: "Anvil",
    },
    {
        case: "@graph as a single object",
        html: page(organization, JSON.stringify({ "@graph": { "@type": "Product", name: "Anvil" } })),
        expected: "Anvil",
    },
    {
        case: "nested @graph",
        html: page(organization, JSON.stringify({ "@graph": [{ "@graph": [{ "@type": "Product", name: "Anvil" }] }] })),
        expected: "Anvil",
    },
    {
        case: "nameless product in a @graph does not take the wrapper's name",
        html: page(
            JSON.stringify({ "@type": "Organization", name: "Store", "@graph": [{ "@type": "Product" }] }),
            JSON.stringify({ "@type": "Product", name: "Anvil" }),
        ),
        expected: "Anvil",
    },
    {
        case: "product wrapping a @graph",
        html: page(
            organization,
            JSON.stringify({ "@type": "Product", name: "Anvil", "@graph": [JSON.parse(organization)] }),
        ),
        expected: "Anvil",
    },
    {
        case: "invalid jsonld block before the product",
        html: page(organization, "{ not json", JSON.stringify({ "@type": "Product", name: "Anvil" })),
        expected: "Anvil",
    },
    {
        case: "repairable product block (trailing comma)",
        html: page(organization, '{ "@type": "Product", "name": "Anvil", }'),
        expected: "Anvil",
    },
    {
        case: "first product without a usable name",
        html: page(
            organization,
            JSON.stringify({ "@type": "Product", name: 7 }),
            JSON.stringify({ "@type": "Product", name: "   " }),
            JSON.stringify({ "@type": "Product", name: "Anvil" }),
        ),
        expected: "Anvil",
    },
    {
        case: "HTML entities are decoded",
        html: page(organization, JSON.stringify({ "@type": "Product", name: "Anvil &amp; Hammer" })),
        expected: "Anvil & Hammer",
    },
    {
        case: "no product block falls back to the previous rules",
        html: page(organization),
        expected: "Store",
    },
])("jsonld product name: $case", async ({ html, expected }, { scraper }) => {
    const metadata = await scraper({ html, url });
    expect(metadata.name).toBe(expected);
});
