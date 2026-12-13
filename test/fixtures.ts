import { Writable } from "stream";
import { stripVTControlCharacters } from "util";

import createMetascraper from "metascraper";
import { test as baseTest } from "vitest";

import ecommerce from "../src/index.js";

export const test = baseTest
    // oxlint-disable-next-line no-empty-pattern
    .extend("getLogs", { auto: true }, ({}, { onCleanup }) => {
        const logs = captureDebugLogs();
        onCleanup(logs.restore);
        return logs.getLogs;
    })
    .extend("scraper", () => {
        return createMetascraper([ecommerce()]);
    });

function captureDebugLogs() {
    const stdout: string[] = [];
    const stderr: string[] = [];

    const streams = {
        stdout: new Writable({
            write(chunk, encoding, callback) {
                stdout.push(chunk.toString());
                callback();
            },
        }),
        stderr: new Writable({
            write(chunk, encoding, callback) {
                stderr.push(chunk.toString());
                callback();
            },
        }),
    };

    // oxlint-disable-next-line typescript/unbound-method
    const originalStderrWrite = process.stderr.write;
    process.stderr.write = streams.stderr.write.bind(streams.stderr);

    // oxlint-disable-next-line typescript/unbound-method
    const originalStdoutWrite = process.stdout.write;
    process.stdout.write = streams.stdout.write.bind(streams.stdout);

    return {
        restore: () => {
            process.stdout.write = originalStdoutWrite;
            process.stderr.write = originalStderrWrite;
        },
        getLogs: () => {
            return {
                stdout: stdout
                    .map(stripVTControlCharacters)
                    .map((s) => s.trim())
                    .map((s) => s.split(" ")),
                stderr: stderr
                    .map(stripVTControlCharacters)
                    .map((s) => s.trim())
                    .map((s) => s.split(" ")),
            };
        },
    };
}
