import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/errors";
import {
  EVENT_TEMPLATE_CODE,
  isMandatoryEvent,
} from "./constants";
import {
  assertTemplateVariables,
  escapeHtml,
  extractTemplateVariables,
  renderHtml,
  renderPlain,
  renderTemplate,
} from "./templates";

describe("template variables", () => {
  it("mengambil variabel unik dari template", () => {
    expect(
      extractTemplateVariables(
        "Halo {{recipientName}}, {{entityName}} pada {{occurredAt}}.",
      ),
    ).toEqual(["recipientName", "entityName", "occurredAt"]);
  });

  it("menerima variabel allowlist", () => {
    expect(() =>
      assertTemplateVariables("Halo {{recipientName}}", "{{link}}"),
    ).not.toThrow();
  });

  it("menolak variabel di luar allowlist", () => {
    try {
      assertTemplateVariables("Halo {{password}}");
      throw new Error("seharusnya gagal");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect((error as ApiError).code).toBe("NOTIFICATION_TEMPLATE_VARIABLE");
    }
  });

  it("mengosongkan variabel yang tidak diisi", () => {
    expect(renderPlain("Halo {{recipientName}}!", {})).toBe("Halo !");
  });

  it("meng-escape HTML pada variabel", () => {
    expect(escapeHtml("<script>alert('x')</script>")).toBe(
      "&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt;",
    );
  });

  it("meng-escape variabel pada body HTML", () => {
    const html = renderHtml("Halo {{recipientName}}", {
      recipientName: "<script>alert(1)</script>",
    });

    expect(html).toBe("<p>Halo &lt;script&gt;alert(1)&lt;/script&gt;</p>");
  });

  it("membuat paragraf dari baris baru", () => {
    expect(renderHtml("Baris pertama\n\nBaris kedua", {})).toBe(
      "<p>Baris pertama</p><p>Baris kedua</p>",
    );
  });

  it("merender subjek dan body", () => {
    const rendered = renderTemplate({
      subject: "{{entityName}} dibatalkan",
      body: "Halo {{recipientName}}, {{entityName}} dibatalkan.",
      variables: {
        entityName: "Ibadah Minggu",
        recipientName: "Budi",
      },
    });

    expect(rendered.subject).toBe("Ibadah Minggu dibatalkan");
    expect(rendered.body).toBe("Halo Budi, Ibadah Minggu dibatalkan.");
    expect(rendered.bodyHtml).toContain("Halo Budi");
  });
});

describe("event metadata", () => {
  it("menandai event wajib dengan benar", () => {
    expect(isMandatoryEvent("BACKUP_FAILED")).toBe(true);
    expect(isMandatoryEvent("ROLE_CHANGED")).toBe(true);
    expect(isMandatoryEvent("EVENT_CANCELLED")).toBe(false);
  });

  it("memetakan event ke kode template", () => {
    expect(EVENT_TEMPLATE_CODE.WORSHIP_SCHEDULE_UPDATED).toBe("WORSHIP_UPDATED");
    expect(EVENT_TEMPLATE_CODE.EVENT_CANCELLED).toBe("EVENT_CANCELLED");
    expect(EVENT_TEMPLATE_CODE.CONTACT_MESSAGE_RECEIVED).toBe("CONTACT_RECEIVED");
  });
});
