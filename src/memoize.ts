export function memoize<TArgs extends readonly unknown[], TResult>(
    fn: (...args: TArgs) => TResult,
): (...args: TArgs) => TResult {
    const cache = new Map<string, TResult>();

    return (...args: TArgs): TResult => {
        const key = JSON.stringify(args);
        const cached = cache.get(key);

        if (cached !== undefined) {
            return cached;
        }

        const result = fn(...args);

        cache.set(key, result);

        return result;
    };
}

export function memoizeOne<TArg extends unknown, TResult>(fn: (arg: TArg) => TResult): (arg: TArg) => TResult {
    const cache = new Map<TArg, TResult>();

    return (arg: TArg): TResult => {
        const cached = cache.get(arg);

        if (cached !== undefined) {
            return cached;
        }

        const result = fn(arg);

        cache.set(arg, result);

        return result;
    };
}
