import { toPriceFormat } from "./helpers.js";
import { jsonldProduct, jsonldProductGroup } from "./jsonld.js";
import createSites from "./sites/index.js";
import type { EcommerceMetadataRules } from "./types.js";

/**
 * A set of rules we want to declare under the `metascraper-ecommerce` namespace.
 *
 **/
export default () => {
    const sites = createSites();
    const rules: EcommerceMetadataRules = {
        brand: [
            ...sites.brand,
            ({ htmlDom: $ }) => jsonldProduct($)?.brand,
            ({ htmlDom: $ }) => jsonldProductGroup($)?.brand,
            ({ htmlDom: $ }) => jsonldProductGroup($)?.hasVariant?.brand,
        ],
        name: [
            ...sites.name,
            ({ htmlDom: $ }) => jsonldProduct($)?.name,
            ({ htmlDom: $ }) => jsonldProductGroup($)?.name,
            ({ htmlDom: $ }) => $('[property="og:title"]').prop("content")?.trim(),
            ({ htmlDom: $ }) => $("#productTitle").prop("innerText")?.trim(), // amazon
        ],
        url: [
            ...sites.url,
            ({ url }) => url, // We'll trust the url the user provides as it may have additional product metadata
        ],
        image: [
            ...sites.image,
            ({ htmlDom: $ }) => jsonldProduct($)?.image,
            ({ htmlDom: $ }) => jsonldProductGroup($)?.image,
            ({ htmlDom: $ }) => $('[property="og:image:secure_url"]').attr("content"),
            ({ htmlDom: $, url }) => {
                const image = $('[property="og:image"]').attr("content");
                const protocol = new URL(url).protocol;

                try {
                    if (image) new URL(image); //catch if not a valid URL and assume it's because of protocol
                } catch {
                    if (image) return `${protocol}${image}`;
                }

                if (image) return image;
            },
            ({ htmlDom: $ }) => $('meta.swiftype[name="image"]').attr("content"),
        ],
        currency: [
            ...sites.currency,
            ({ htmlDom: $ }) => jsonldProduct($)?.offers?.priceCurrency,
            ({ htmlDom: $ }) => jsonldProductGroup($)?.hasVariant?.offers?.priceCurrency,
            ({ htmlDom: $ }) => $('[property="og:price:currency"]').attr("content"),
            ({ htmlDom: $ }) => $("[itemprop=priceCurrency]").prop("innerText")?.trim(), // walmart ?
            ({ htmlDom: $ }) => $('[property="product:price:currency"]').attr("content"),
        ],
        sku: [
            ...sites.sku,
            ({ htmlDom: $ }) => jsonldProduct($)?.sku,
            ({ htmlDom: $ }) => jsonldProduct($)?.offers?.sku,
            ({ htmlDom: $ }) => $("[itemprop=sku]").html(),
        ],
        price: [
            ...sites.price,
            ({ htmlDom: $ }) => toPriceFormat(jsonldProduct($)?.offers?.price),
            ({ htmlDom: $ }) => toPriceFormat(jsonldProduct($)?.offers?.lowPrice),
            ({ htmlDom: $ }) => toPriceFormat(jsonldProduct($)?.offers?.highPrice),
            ({ htmlDom: $ }) => toPriceFormat(jsonldProductGroup($)?.hasVariant?.offers?.price),
            ({ htmlDom: $ }) => toPriceFormat(jsonldProductGroup($)?.hasVariant?.offers?.lowPrice),
            ({ htmlDom: $ }) => toPriceFormat(jsonldProductGroup($)?.hasVariant?.offers?.highPrice),
            ({ htmlDom: $ }) => toPriceFormat($('[property="og:price:amount"]').attr("content")),
            ({ htmlDom: $ }) => toPriceFormat($("[itemprop=price]").first().text().trim()), // walmart ?
            ({ htmlDom: $ }) => toPriceFormat($('[property="product:price:amount"]').attr("content")),
            ({ htmlDom: $ }) => toPriceFormat($("#attach-base-product-price").attr("value")),
            ({ htmlDom: $ }) => toPriceFormat($("span.price-amount").html()),
        ],
        retailer: [
            ...sites.retailer,

            ({ htmlDom: $ }) => jsonldProduct($)?.offers?.seller,
            ({ htmlDom: $ }) => jsonldProductGroup($)?.hasVariant?.offers?.seller,
            ({ htmlDom: $ }) => jsonldProduct($)?.seller,
            ({ htmlDom: $ }) => jsonldProductGroup($)?.hasVariant?.seller,

            // ({ htmlDom: $ }) => $jsonld("seller.name")($),
            ({ htmlDom: $ }) => $('[property="og:site_name"]').attr("content"),
        ],
    };
    rules.pkgName = "metascraper-ecommerce";
    return rules;
};
