import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as lib from './mod.ts';

const someError = new Error('test error');

test('exports', () => {
	assert.ok(lib.retry instanceof Function);
	assert.ok(lib.lretry instanceof Function);
});

test('nothing failed, dont retry', async () => {
	let fn = lib.retry((a: number) => a);
	assert.deepEqual(await fn(1), 1);
});

for (let testFn of [lib.retry, lib.lretry]) {
	test(testFn.name, async (t) => {
		await t.test('retries', async () => {
			let i = 0;

			let fn = testFn(
				(a: number) => {
					if (++i !== 3) throw someError;
					return a;
				},
				{ attempts: 3, delay: 0 },
			);

			assert.deepEqual(await fn(1), 1);
			assert.deepEqual(i, 3);
		});

		await t.test('surface an error', async () => {
			let i = 0;
			let fn = testFn(
				() => {
					i++;
					throw someError;
				},
				{ delay: 0, attempts: 1 },
			);

			await assert.rejects(() => fn());
			assert.deepEqual(i, 1);
		});

		await t.test('should only retry up to max', async () => {
			let i = 0;
			let fn = testFn(
				() => {
					i++;
					throw someError;
				},
				{ attempts: 3, delay: 0 },
			);

			await assert.rejects(() => fn());
			assert.deepEqual(i, 3);
		});
	});
}
