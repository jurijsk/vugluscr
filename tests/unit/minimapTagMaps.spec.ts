import { describe, expect, it } from "vitest";

import { blockTagClassNames, terminalTagClassNames } from "../../src/minimapTagMaps.js";

describe("minimap tag maps", () => {
  it("do not overlap", () => {
    const overlappingTags = [...blockTagClassNames.keys()].filter((tagName) =>
      terminalTagClassNames.has(tagName),
    );
    expect(overlappingTags).toEqual([]);
  });
});
