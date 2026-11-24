// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Md } from "../src/app/cms-render";
import { plainText } from "../src/app/cms-plain";

const html = (text: string) => renderToStaticMarkup(createElement(Md, { text }));

describe("CMS wording marks", () => {
  it("shows bold, italic and both without asterisks", () => {
    expect(html("a **bold** b")).toBe("a <strong>bold</strong> b");
    expect(html("a *it* b")).toBe("a <em>it</em> b");
    expect(html("***both***")).toBe("<strong><em>both</em></strong>");
    expect(html("**bold with *italic* inside**")).toBe("<strong>bold with <em>italic</em> inside</strong>");
  });
  it("tidies what the buttons leave behind", () => {
    expect(html("****twice****")).toBe("<strong>twice</strong>");
    expect(html("**word **next")).toBe("<strong>word</strong> next");
    expect(html("unfinished **bold")).toBe("unfinished bold");
    expect(html("**across\nlines**")).toBe("<strong>across\nlines</strong>");
  });
  it("makes key words larger and highlights", () => {
    expect(html("^^Big^^ idea")).toBe('<span class="md-larger">Big</span> idea');
    expect(html("^^^Huge^^^")).toBe('<span class="md-larger md-largest">Huge</span>');
    expect(html("==key==")).toBe('<mark class="md-highlight">key</mark>');
    expect(html("^^**bold big**^^")).toBe('<span class="md-larger"><strong>bold big</strong></span>');
  });
  it("strips marks for plain text", () => {
    expect(plainText("**Hi** ^^there^^ [x](https://a.b)")).toBe("Hi there x");
  });
});
