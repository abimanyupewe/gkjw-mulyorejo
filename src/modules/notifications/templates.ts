import { ApiError } from "@/lib/api/errors";
import { TEMPLATE_VARIABLES, type TemplateVariable } from "./constants";

const TOKEN_PATTERN = /\{\{\s*([A-Za-z][A-Za-z0-9]*)\s*\}\}/g;

export type TemplateVariables = Partial<Record<TemplateVariable, string | null>>;

export function extractTemplateVariables(value: string): string[] {
  const found = new Set<string>();

  for (const match of value.matchAll(TOKEN_PATTERN)) {
    found.add(match[1]);
  }

  return [...found];
}

export function assertTemplateVariables(...values: Array<string | null | undefined>): void {
  const allowed = new Set<string>(TEMPLATE_VARIABLES);
  const unknown = new Set<string>();

  for (const value of values) {
    if (!value) {
      continue;
    }

    for (const variable of extractTemplateVariables(value)) {
      if (!allowed.has(variable)) {
        unknown.add(variable);
      }
    }
  }

  if (unknown.size > 0) {
    throw new ApiError(
      422,
      "NOTIFICATION_TEMPLATE_VARIABLE",
      "Variabel template tidak dikenal.",
      [...unknown].map((variable) => ({
        field: "body",
        code: "UNKNOWN_VARIABLE",
        message: `Variabel {{${variable}}} tidak dikenal.`,
      })),
    );
  }
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function valueFor(
  variables: TemplateVariables,
  variable: string,
): string {
  const value = variables[variable as TemplateVariable];

  return value === null || value === undefined ? "" : String(value);
}

export function renderPlain(
  template: string,
  variables: TemplateVariables,
): string {
  return template.replace(TOKEN_PATTERN, (_match, variable: string) =>
    valueFor(variables, variable),
  );
}

function renderEscaped(
  template: string,
  variables: TemplateVariables,
): string {
  return template.replace(TOKEN_PATTERN, (_match, variable: string) =>
    escapeHtml(valueFor(variables, variable)),
  );
}

export function renderHtml(
  template: string,
  variables: TemplateVariables,
): string {
  const paragraphs = renderEscaped(template, variables)
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${paragraph.replaceAll("\n", "<br>")}</p>`);

  return paragraphs.length > 0 ? paragraphs.join("") : "<p></p>";
}

export type RenderedTemplate = {
  subject: string | null;
  body: string;
  bodyHtml: string;
};

export function renderTemplate(input: {
  subject: string | null;
  body: string;
  variables: TemplateVariables;
}): RenderedTemplate {
  assertTemplateVariables(input.subject, input.body);

  return {
    subject:
      input.subject === null ? null : renderPlain(input.subject, input.variables),
    body: renderPlain(input.body, input.variables),
    bodyHtml: renderHtml(input.body, input.variables),
  };
}
