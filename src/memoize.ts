import { TTLCache } from "@isaacs/ttlcache";

const TTL = 2 * 60 * 1000; // 2 minutes

export function memoize<T extends (...args: any[]) => any>(fn: T): T {
    const cache = new TTLCache<string, ReturnType<T>>({
        max: 25,
        ttl: TTL,
    });

    return ((...args: Parameters<T>) => {
        const key = JSON.stringify(args);

        const cached = cache.get(key);
        if (cached !== undefined) {
            return cached;
        }

        const result = fn(...args);
        cache.set(key, result);
        return result;
    }) as T;
}

export function memoizeOne<T extends (arg: any) => any>(fn: T): T {
    const cache = new TTLCache<any, ReturnType<T>>({
        max: 25,
        ttl: TTL,
    });

    return ((arg: Parameters<T>) => {
        const cached = cache.get(arg);
        if (cached !== undefined) {
            return cached;
        }

        const result = fn(arg);
        cache.set(arg, result);
        return result;
    }) as T;
}
