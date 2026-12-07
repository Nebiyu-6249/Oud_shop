import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DirhamSymbol } from "dirham/react";
import { describe, expect, it } from "vitest";
import { DIRHAM_PATH, DIRHAM_VIEWBOX } from "./dirham-path";

describe("the dirham sign", () => {
  it("is the dirham package's own outline", () => {
    const svg = renderToStaticMarkup(createElement(DirhamSymbol));
    expect(svg).toContain(`viewBox="${DIRHAM_VIEWBOX}"`);
    expect(svg).toContain(`d="${DIRHAM_PATH}"`);
  });
});
