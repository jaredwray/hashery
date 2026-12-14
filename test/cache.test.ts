import { describe, expect, test } from "vitest";
import { Cache } from "../src/cache.ts";

describe("Cache", () => {
	describe("initialization", () => {
		test("should create instance without options", () => {
			const cache = new Cache();
			expect(cache).toBeInstanceOf(Cache);
		});

		test("should have default values", () => {
			const cache = new Cache();
			expect(cache.enabled).toBe(true);
			expect(cache.maxSize).toBe(4000);
			expect(cache.size).toBe(0);
		});

		test("should accept enabled option", () => {
			const cache = new Cache({ enabled: true });
			expect(cache.enabled).toBe(true);
		});

		test("should accept maxSize option", () => {
			const cache = new Cache({ maxSize: 500 });
			expect(cache.maxSize).toBe(500);
		});

		test("should accept both options", () => {
			const cache = new Cache({ enabled: true, maxSize: 100 });
			expect(cache.enabled).toBe(true);
			expect(cache.maxSize).toBe(100);
		});
	});

	describe("enabled property", () => {
		test("should get enabled state", () => {
			const cache = new Cache({ enabled: false });
			expect(cache.enabled).toBe(false);
		});

		test("should set enabled state", () => {
			const cache = new Cache();
			expect(cache.enabled).toBe(true);
			cache.enabled = false;
			expect(cache.enabled).toBe(false);
		});
	});

	describe("maxSize property", () => {
		test("should get maxSize", () => {
			const cache = new Cache({ maxSize: 250 });
			expect(cache.maxSize).toBe(250);
		});

		test("should set maxSize", () => {
			const cache = new Cache();
			expect(cache.maxSize).toBe(4000);
			cache.maxSize = 50;
			expect(cache.maxSize).toBe(50);
		});

		test("should evict the oldest entries when maxSize is lowered", () => {
			const cache = new Cache({ enabled: true, maxSize: 5 });
			for (const key of ["a", "b", "c", "d", "e"]) {
				cache.set(key, `${key}-value`);
			}

			cache.maxSize = 2;
			expect(cache.size).toBe(2);
			expect([...cache.store.keys()]).toEqual(["d", "e"]);

			cache.set("f", "f-value");
			expect(cache.size).toBe(2);
			expect([...cache.store.keys()]).toEqual(["e", "f"]);
		});

		test("should keep existing entries when maxSize increases or matches size", () => {
			const cache = new Cache({ enabled: true, maxSize: 3 });
			for (const key of ["a", "b", "c"]) {
				cache.set(key, `${key}-value`);
			}

			cache.maxSize = 3;
			expect(cache.size).toBe(3);
			expect([...cache.store.keys()]).toEqual(["a", "b", "c"]);

			cache.maxSize = 5;
			expect(cache.size).toBe(3);
			expect([...cache.store.keys()]).toEqual(["a", "b", "c"]);
		});

		test("should clear entries and ignore writes when maxSize is 0, negative, or NaN", () => {
			for (const invalidSize of [0, -5, Number.NaN]) {
				const cache = new Cache({ enabled: true, maxSize: 3 });
				cache.set("a", "a-value");
				cache.set("b", "b-value");

				cache.maxSize = invalidSize;
				expect(cache.maxSize).toBe(0);
				expect(cache.size).toBe(0);

				cache.set("c", "c-value");
				expect(cache.size).toBe(0);
				expect(cache.has("c")).toBe(false);

				const constructed = new Cache({ enabled: true, maxSize: invalidSize });
				expect(constructed.maxSize).toBe(0);
				constructed.set("a", "a-value");
				expect(constructed.size).toBe(0);
			}
		});

		test("should floor fractional maxSize values when storing and trimming", () => {
			const constructed = new Cache({ enabled: true, maxSize: 2.9 });
			expect(constructed.maxSize).toBe(2);

			const cache = new Cache({ enabled: true, maxSize: 5 });
			for (const key of ["a", "b", "c", "d", "e"]) {
				cache.set(key, `${key}-value`);
			}

			cache.maxSize = 2.5;
			expect(cache.maxSize).toBe(2);
			expect(cache.size).toBe(2);
			expect([...cache.store.keys()]).toEqual(["d", "e"]);
		});

		test("should trim entries added directly to store when maxSize is lowered", () => {
			const cache = new Cache({ enabled: true, maxSize: 4 });
			cache.set("a", "a-value");
			cache.store.set("b", "b-value");
			cache.store.set("c", "c-value");

			cache.maxSize = 1;
			expect(cache.size).toBe(1);
			expect([...cache.store.keys()]).toEqual(["c"]);
		});
	});

	describe("store property", () => {
		test("should return the underlying Map", () => {
			const cache = new Cache({ enabled: true });
			expect(cache.store).toBeInstanceOf(Map);
		});

		test("should reflect cached items", () => {
			const cache = new Cache({ enabled: true });
			cache.set("key1", "value1");
			expect(cache.store.get("key1")).toBe("value1");
		});
	});

	describe("size property", () => {
		test("should return 0 for empty cache", () => {
			const cache = new Cache();
			expect(cache.size).toBe(0);
		});

		test("should return correct count after adding items", () => {
			const cache = new Cache({ enabled: true });
			cache.set("key1", "value1");
			cache.set("key2", "value2");
			expect(cache.size).toBe(2);
		});
	});

	describe("get method", () => {
		test("should return undefined for non-existent key", () => {
			const cache = new Cache({ enabled: true });
			expect(cache.get("nonexistent")).toBeUndefined();
		});

		test("should return cached value for existing key", () => {
			const cache = new Cache({ enabled: true });
			cache.set("key1", "value1");
			expect(cache.get("key1")).toBe("value1");
		});
	});

	describe("set method", () => {
		test("should not cache when disabled", () => {
			const cache = new Cache({ enabled: false });
			cache.set("key1", "value1");
			expect(cache.size).toBe(0);
			expect(cache.get("key1")).toBeUndefined();
		});

		test("should cache when enabled", () => {
			const cache = new Cache({ enabled: true });
			cache.set("key1", "value1");
			expect(cache.size).toBe(1);
			expect(cache.get("key1")).toBe("value1");
		});

		test("should update existing key without increasing size", () => {
			const cache = new Cache({ enabled: true });
			cache.set("key1", "value1");
			cache.set("key1", "value2");
			expect(cache.size).toBe(1);
			expect(cache.get("key1")).toBe("value2");
		});

		test("should evict oldest entry when at capacity (FIFO)", () => {
			const cache = new Cache({ enabled: true, maxSize: 3 });
			cache.set("key1", "value1");
			cache.set("key2", "value2");
			cache.set("key3", "value3");
			expect(cache.size).toBe(3);

			// Adding a 4th item should evict the first (FIFO)
			cache.set("key4", "value4");
			expect(cache.size).toBe(3);
			expect(cache.get("key1")).toBeUndefined(); // First item evicted
			expect(cache.get("key2")).toBe("value2");
			expect(cache.get("key3")).toBe("value3");
			expect(cache.get("key4")).toBe("value4");
		});

		test("should maintain FIFO order during multiple evictions", () => {
			const cache = new Cache({ enabled: true, maxSize: 2 });
			cache.set("key1", "value1");
			cache.set("key2", "value2");
			cache.set("key3", "value3"); // Evicts key1
			cache.set("key4", "value4"); // Evicts key2

			expect(cache.size).toBe(2);
			expect(cache.get("key1")).toBeUndefined();
			expect(cache.get("key2")).toBeUndefined();
			expect(cache.get("key3")).toBe("value3");
			expect(cache.get("key4")).toBe("value4");
		});

		test("updating existing key should not trigger eviction", () => {
			const cache = new Cache({ enabled: true, maxSize: 2 });
			cache.set("key1", "value1");
			cache.set("key2", "value2");

			// Update key1 - should not evict anything
			cache.set("key1", "updated");

			expect(cache.size).toBe(2);
			expect(cache.get("key1")).toBe("updated");
			expect(cache.get("key2")).toBe("value2");
		});
	});

	describe("has method", () => {
		test("should return false for non-existent key", () => {
			const cache = new Cache({ enabled: true });
			expect(cache.has("nonexistent")).toBe(false);
		});

		test("should return true for existing key", () => {
			const cache = new Cache({ enabled: true });
			cache.set("key1", "value1");
			expect(cache.has("key1")).toBe(true);
		});
	});

	describe("clear method", () => {
		test("should clear all entries", () => {
			const cache = new Cache({ enabled: true });
			cache.set("key1", "value1");
			cache.set("key2", "value2");
			expect(cache.size).toBe(2);

			cache.clear();

			expect(cache.size).toBe(0);
			expect(cache.get("key1")).toBeUndefined();
			expect(cache.get("key2")).toBeUndefined();
		});

		test("should work on empty cache", () => {
			const cache = new Cache({ enabled: true });
			cache.clear();
			expect(cache.size).toBe(0);
		});

		test("should allow new entries after clearing", () => {
			const cache = new Cache({ enabled: true, maxSize: 2 });
			cache.set("key1", "value1");
			cache.set("key2", "value2");
			cache.clear();

			cache.set("key3", "value3");
			expect(cache.size).toBe(1);
			expect(cache.get("key3")).toBe("value3");
		});
	});

	describe("edge cases", () => {
		test("should handle maxSize of 1", () => {
			const cache = new Cache({ enabled: true, maxSize: 1 });
			cache.set("key1", "value1");
			expect(cache.get("key1")).toBe("value1");

			cache.set("key2", "value2");
			expect(cache.size).toBe(1);
			expect(cache.get("key1")).toBeUndefined();
			expect(cache.get("key2")).toBe("value2");
		});

		test("should handle empty string keys and values", () => {
			const cache = new Cache({ enabled: true });
			cache.set("", "empty-key");
			cache.set("empty-value", "");

			expect(cache.get("")).toBe("empty-key");
			expect(cache.get("empty-value")).toBe("");
		});

		test("should evict an empty string key when the cache reaches capacity", () => {
			const cache = new Cache({ enabled: true, maxSize: 2 });
			cache.set("", "empty-key");
			cache.set("a", "a-value");
			cache.set("b", "b-value");

			expect(cache.size).toBe(2);
			expect(cache.has("")).toBe(false);
			expect([...cache.store.keys()]).toEqual(["a", "b"]);
		});

		test("should handle long keys and values", () => {
			const cache = new Cache({ enabled: true });
			const longKey = "k".repeat(10000);
			const longValue = "v".repeat(10000);

			cache.set(longKey, longValue);
			expect(cache.get(longKey)).toBe(longValue);
		});

		test("should handle special characters in keys", () => {
			const cache = new Cache({ enabled: true });
			const specialKey = "key:with:colons:and\nnewlines\tand\ttabs";
			cache.set(specialKey, "value");
			expect(cache.get(specialKey)).toBe("value");
		});
	});
});
