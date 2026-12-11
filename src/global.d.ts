declare module "@metascraper/helpers" {
    import type { RulesTestOptions } from "metascraper";

    type HtmlDomType = RulesTestOptions["htmlDom"];

    export function $jsonld(path: string): ($: HtmlDomType) => string | null | undefined;

    /** Parsed JSON-LD of the page, one entry per script (or per `@graph` item). */
    export function jsonld($: HtmlDomType): unknown[];
}
