import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import messages from "../../../messages/ru.json";
import { renderMarkdown } from "./render";

async function renderMd(source: string) {
  const element = await renderMarkdown(source);
  return render(
    <NextIntlClientProvider locale="ru" messages={messages}>
      <div data-testid="root">{element}</div>
    </NextIntlClientProvider>,
  );
}

describe("renderMarkdown: sanitizing", () => {
  it("drops raw HTML and <script>", async () => {
    const { container } = await renderMd(
      'Текст\n\n<script>alert(1)</script>\n\n<div onclick="x()">блок</div>\n\n<b>жирный</b> тег',
    );
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("[onclick]")).toBeNull();
    expect(container.querySelector("b")).toBeNull();
    expect(container.innerHTML).not.toContain("alert(1)");
  });

  it("drops onerror on images and javascript: links", async () => {
    const { container } = await renderMd(
      '<img src="x" onerror="alert(1)">\n\n[ссылка](javascript:alert(1)) и [норм](https://example.com)',
    );
    expect(container.querySelector("[onerror]")).toBeNull();
    const links = [...container.querySelectorAll("a")].map((a) =>
      a.getAttribute("href"),
    );
    expect(links).not.toContain("javascript:alert(1)");
    expect(links).toContain("https://example.com");
    expect(screen.getByText("ссылка").tagName).toBe("SPAN");
  });

  it("keeps GFM tables and lists", async () => {
    const { container } = await renderMd(
      "| a | b |\n|---|---|\n| 1 | 2 |\n\n- один\n- два",
    );
    expect(container.querySelector("table")).not.toBeNull();
    expect(container.querySelectorAll("li")).toHaveLength(2);
  });
});

describe("renderMarkdown: callouts", () => {
  it.each([
    ["note", "Заметка"],
    ["tip", "Совет"],
    ["warning", "Внимание"],
  ])(":::%s becomes a callout with its title", async (type, title) => {
    const { container } = await renderMd(`:::${type}\nВажная мысль\n:::`);
    const aside = container.querySelector(`aside[data-callout="${type}"]`);
    expect(aside).not.toBeNull();
    expect(aside).toHaveTextContent(title);
    expect(aside).toHaveTextContent("Важная мысль");
  });

  it("an unknown container directive keeps its text without a callout", async () => {
    const { container } = await renderMd(":::danger\nТекст\n:::");
    expect(container.querySelector("aside")).toBeNull();
    expect(container).toHaveTextContent("Текст");
  });

  it(":say[...] becomes a button that reads the phrase", async () => {
    await renderMd("Скажи :say[Nice to **meet** you!] вслух.");
    expect(
      screen.getByRole("button", { name: "Nice to meet you!" }),
    ).toBeInTheDocument();
  });

  it("a colon in prose does not eat words", async () => {
    await renderMd("Ответ:да и время 10:30");
    expect(screen.getByTestId("root")).toHaveTextContent(
      "Ответ:да и время 10:30",
    );
  });
});

describe("renderMarkdown: code and headings", () => {
  it("highlights code and adds a copy button", async () => {
    const { container } = await renderMd("```js\nconst a = 1;\n```");
    expect(container.querySelector("pre.shiki")).not.toBeNull();
    expect(
      screen.getByRole("button", { name: "Копировать код" }),
    ).toBeInTheDocument();
    expect(container.querySelector("pre")).toHaveTextContent("const a = 1;");
  });

  it("unknown languages fall back to plain text", async () => {
    const { container } = await renderMd("```brainfuck\n+++\n```");
    expect(container.querySelector("pre")).toHaveTextContent("+++");
  });

  it("headings get ids and anchor links; # is rendered as h2", async () => {
    const { container } = await renderMd(
      "# Заголовок\n\n## Переменные\n\n### Let и const",
    );
    expect(container.querySelector("h1")).toBeNull();
    expect(container.querySelectorAll("h2")).toHaveLength(2);
    const h3 = container.querySelector("h3");
    expect(h3?.id).toBeTruthy();
    expect(h3?.querySelector(`a[href="#${h3.id}"]`)).not.toBeNull();
  });
});
