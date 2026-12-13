import type { RulesOptions, Test } from "metascraper";

export const toPriceFormat = (price: string | number | undefined | null) => {
    if (!price) return;

    if (typeof price === "number") {
        return price.toFixed(2);
    }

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
