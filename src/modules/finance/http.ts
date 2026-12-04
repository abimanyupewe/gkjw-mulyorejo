import { NextResponse } from "next/server";
import { ApiError } from "@/lib/api/errors";
import { withApiContext } from "@/lib/api/handler";
import { parseJson, parseQuery } from "@/lib/api/request";
import { noContentResponse, successResponse } from "@/lib/api/responses";
import { assertCsrf, assertTrustedOrigin } from "@/modules/auth/csrf";
import { requireSession } from "@/modules/auth/session";
import type { AuthSession } from "@/modules/auth/types";
import { hashFinancePayload } from "./common";
import {
  adjustmentCreateSchema,
  categoryCreateSchema,
  categoryListQuerySchema,
  categoryUpdateSchema,
  coaCreateSchema,
  coaListQuerySchema,
  coaUpdateSchema,
  expectedVersionSchema,
  financialAccountCreateSchema,
  financialAccountListQuerySchema,
  financialAccountUpdateSchema,
  importCommitSchema,
  journalListQuerySchema,
  openingBalanceCreateSchema,
  openingBalanceListQuerySchema,
  openingBalanceUpdateSchema,
  periodCloseSchema,
  periodListQuerySchema,
  periodReopenSchema,
  reportBalancesQuerySchema,
  reportByAccountQuerySchema,
  reportByCategoryQuerySchema,
  reportConsolidatedQuerySchema,
  reportExportQuerySchema,
  reportSummaryQuerySchema,
  reversalCreateSchema,
  transactionApproveSchema,
  transactionCreateSchema,
  transactionListQuerySchema,
  transactionUpdateSchema,
  transactionVerifySchema,
  transferApproveSchema,
  transferCreateSchema,
  transferListQuerySchema,
  transferUpdateSchema,
  transferVerifySchema,
} from "./schemas";
import {
  createFinancialAccount,
  getFinancialAccount,
  listFinancialAccounts,
  updateFinancialAccount,
} from "./accounts";
import { createCoa, listChartOfAccounts, updateCoa } from "./coa";
import {
  createCategory,
  listTransactionCategories,
  updateCategory,
} from "./categories";
import {
  approveTransaction,
  createAdjustment,
  createReversal,
  createTransaction,
  deleteTransaction,
  getTransaction,
  listTransactions,
  postTransaction,
  submitTransaction,
  updateTransaction,
  verifyTransaction,
} from "./transactions";
import {
  approveTransfer,
  createTransfer,
  deleteTransfer,
  getTransfer,
  listTransfers,
  postTransfer,
  submitTransfer,
  updateTransfer,
  verifyTransfer,
} from "./transfers";
import { getJournal, listJournals } from "./journals";
import {
  createOpeningBalance,
  getOpeningBalance,
  listOpeningBalances,
  postOpeningBalance,
  updateOpeningBalance,
  verifyOpeningBalance,
} from "./opening-balances";
import { closePeriod, getPeriod, listPeriods, reopenPeriod } from "./periods";
import {
  commitImport,
  getImportBatch,
  previewImport,
} from "./imports";
import {
  exportReport,
  reportBalances,
  reportByAccount,
  reportByCategory,
  reportConsolidated,
  reportSummary,
} from "./reports";

type Context = { params: Promise<{ path?: string[] }> };

function notFound(): never {
  throw new ApiError(404, "NOT_FOUND", "Endpoint finance tidak ditemukan.");
}

function methodNotAllowed(allow: string): never {
  throw new ApiError(405, "METHOD_NOT_ALLOWED", "Method tidak diizinkan.", undefined, {
    allow,
  });
}

function requireIdempotencyKey(request: Request): string {
  const key = request.headers.get("idempotency-key")?.trim();
  if (!key || key.length < 8 || key.length > 128) {
    throw new ApiError(422, "FIN_IDEMPOTENCY_KEY_REQUIRED", "Header Idempotency-Key wajib diisi (8–128 karakter).");
  }
  return key;
}

async function dispatch(
  request: Request,
  session: AuthSession,
  path: string[],
  requestId: string,
): Promise<NextResponse> {
  const method = request.method.toUpperCase();
  const [resource, id, action] = path;

  if (method !== "GET" && method !== "HEAD") {
    assertTrustedOrigin(request);
    await assertCsrf(request);
  }

  if (resource === "financial-accounts") {
    if (!id) {
      if (method === "GET") {
        const query = parseQuery(request, financialAccountListQuerySchema);
        const result = await listFinancialAccounts(session, query);
        return successResponse(result.data, { requestId, meta: result.meta });
      }
      if (method === "POST") {
        const input = await parseJson(request, financialAccountCreateSchema);
        const data = await createFinancialAccount(session, input, requestId);
        return successResponse(data, { status: 201, requestId });
      }
      methodNotAllowed("GET, POST");
    }
    if (action) methodNotAllowed("GET, PATCH");
    if (method === "GET") {
      return successResponse(await getFinancialAccount(session, id), { requestId });
    }
    if (method === "PATCH") {
      const input = await parseJson(request, financialAccountUpdateSchema);
      return successResponse(await updateFinancialAccount(session, id, input, requestId), { requestId });
    }
    methodNotAllowed("GET, PATCH");
  }

  if (resource === "chart-of-accounts") {
    if (!id) {
      if (method === "GET") {
        const query = parseQuery(request, coaListQuerySchema);
        const result = await listChartOfAccounts(session, query);
        return successResponse(result.data, { requestId, meta: result.meta });
      }
      if (method === "POST") {
        const input = await parseJson(request, coaCreateSchema);
        return successResponse(await createCoa(session, input, requestId), { status: 201, requestId });
      }
      methodNotAllowed("GET, POST");
    }
    if (action) methodNotAllowed("PATCH");
    if (method === "PATCH") {
      const input = await parseJson(request, coaUpdateSchema);
      return successResponse(await updateCoa(session, id, input, requestId), { requestId });
    }
    methodNotAllowed("PATCH");
  }

  if (resource === "transaction-categories") {
    if (!id) {
      if (method === "GET") {
        const query = parseQuery(request, categoryListQuerySchema);
        const result = await listTransactionCategories(session, query);
        return successResponse(result.data, { requestId, meta: result.meta });
      }
      if (method === "POST") {
        const input = await parseJson(request, categoryCreateSchema);
        return successResponse(await createCategory(session, input, requestId), { status: 201, requestId });
      }
      methodNotAllowed("GET, POST");
    }
    if (action) methodNotAllowed("PATCH");
    if (method === "PATCH") {
      const input = await parseJson(request, categoryUpdateSchema);
      return successResponse(await updateCategory(session, id, input, requestId), { requestId });
    }
    methodNotAllowed("PATCH");
  }

  if (resource === "transactions") {
    if (!id) {
      if (method === "GET") {
        const query = parseQuery(request, transactionListQuerySchema);
        const result = await listTransactions(session, query);
        return successResponse(result.data, { requestId, meta: result.meta });
      }
      if (method === "POST") {
        const key = requireIdempotencyKey(request);
        const input = await parseJson(request, transactionCreateSchema);
        return successResponse(
          await createTransaction(session, input, requestId, {
            key,
            requestHash: hashFinancePayload(input),
          }),
          { status: 201, requestId },
        );
      }
      methodNotAllowed("GET, POST");
    }
    if (!action) {
      if (method === "GET") return successResponse(await getTransaction(session, id), { requestId });
      if (method === "PATCH") {
        const input = await parseJson(request, transactionUpdateSchema);
        return successResponse(await updateTransaction(session, id, input, requestId), { requestId });
      }
      if (method === "DELETE") {
        await deleteTransaction(session, id, requestId);
        return noContentResponse(requestId);
      }
      methodNotAllowed("GET, PATCH, DELETE");
    }
    if (method !== "POST") methodNotAllowed("POST");
    if (action === "submit") {
      const input = await parseJson(request, expectedVersionSchema);
      return successResponse(await submitTransaction(session, id, input.expectedUpdatedAt, requestId), { requestId });
    }
    if (action === "verify") {
      const input = await parseJson(request, transactionVerifySchema);
      return successResponse(await verifyTransaction(session, id, input, requestId), { requestId });
    }
    if (action === "approve") {
      const input = await parseJson(request, transactionApproveSchema);
      return successResponse(await approveTransaction(session, id, input, requestId), { requestId });
    }
    if (action === "post") {
      const input = await parseJson(request, expectedVersionSchema);
      return successResponse(await postTransaction(session, id, input.expectedUpdatedAt, requestId), { requestId });
    }
    if (action === "reversal") {
      const input = await parseJson(request, reversalCreateSchema);
      return successResponse(await createReversal(session, id, input, requestId), { status: 201, requestId });
    }
    if (action === "adjustment") {
      const input = await parseJson(request, adjustmentCreateSchema);
      return successResponse(await createAdjustment(session, id, input, requestId), { status: 201, requestId });
    }
    notFound();
  }

  if (resource === "transfers") {
    if (!id) {
      if (method === "GET") {
        const query = parseQuery(request, transferListQuerySchema);
        const result = await listTransfers(session, query);
        return successResponse(result.data, { requestId, meta: result.meta });
      }
      if (method === "POST") {
        const key = requireIdempotencyKey(request);
        const input = await parseJson(request, transferCreateSchema);
        return successResponse(
          await createTransfer(session, input, requestId, {
            key,
            requestHash: hashFinancePayload(input),
          }),
          { status: 201, requestId },
        );
      }
      methodNotAllowed("GET, POST");
    }
    if (!action) {
      if (method === "GET") return successResponse(await getTransfer(session, id), { requestId });
      if (method === "PATCH") {
        const input = await parseJson(request, transferUpdateSchema);
        return successResponse(await updateTransfer(session, id, input, requestId), { requestId });
      }
      if (method === "DELETE") {
        await deleteTransfer(session, id, requestId);
        return noContentResponse(requestId);
      }
      methodNotAllowed("GET, PATCH, DELETE");
    }
    if (method !== "POST") methodNotAllowed("POST");
    if (action === "submit") {
      const input = await parseJson(request, expectedVersionSchema);
      return successResponse(await submitTransfer(session, id, input.expectedUpdatedAt, requestId), { requestId });
    }
    if (action === "verify") {
      const input = await parseJson(request, transferVerifySchema);
      return successResponse(await verifyTransfer(session, id, input, requestId), { requestId });
    }
    if (action === "approve") {
      const input = await parseJson(request, transferApproveSchema);
      return successResponse(await approveTransfer(session, id, input, requestId), { requestId });
    }
    if (action === "post") {
      const input = await parseJson(request, expectedVersionSchema);
      return successResponse(await postTransfer(session, id, input.expectedUpdatedAt, requestId), { requestId });
    }
    notFound();
  }

  if (resource === "journals") {
    if (method !== "GET") methodNotAllowed("GET");
    if (!id) {
      const query = parseQuery(request, journalListQuerySchema);
      const result = await listJournals(session, query);
      return successResponse(result.data, { requestId, meta: result.meta });
    }
    if (action) notFound();
    return successResponse(await getJournal(session, id), { requestId });
  }

  if (resource === "opening-balances") {
    if (!id) {
      if (method === "GET") {
        const query = parseQuery(request, openingBalanceListQuerySchema);
        const result = await listOpeningBalances(session, query);
        return successResponse(result.data, { requestId, meta: result.meta });
      }
      if (method === "POST") {
        const input = await parseJson(request, openingBalanceCreateSchema);
        return successResponse(await createOpeningBalance(session, input, requestId), { status: 201, requestId });
      }
      methodNotAllowed("GET, POST");
    }
    if (!action) {
      if (method === "GET") return successResponse(await getOpeningBalance(session, id), { requestId });
      if (method === "PATCH") {
        const input = await parseJson(request, openingBalanceUpdateSchema);
        return successResponse(await updateOpeningBalance(session, id, input, requestId), { requestId });
      }
      methodNotAllowed("GET, PATCH");
    }
    if (method !== "POST") methodNotAllowed("POST");
    if (action === "verify") {
      const input = await parseJson(request, expectedVersionSchema);
      return successResponse(await verifyOpeningBalance(session, id, input.expectedUpdatedAt, requestId), { requestId });
    }
    if (action === "post") {
      const input = await parseJson(request, expectedVersionSchema);
      return successResponse(await postOpeningBalance(session, id, input.expectedUpdatedAt, requestId), { requestId });
    }
    notFound();
  }

  if (resource === "periods") {
    if (!id) {
      if (method !== "GET") methodNotAllowed("GET");
      const query = parseQuery(request, periodListQuerySchema);
      const result = await listPeriods(session, query);
      return successResponse(result.data, { requestId, meta: result.meta });
    }
    if (!action) {
      if (method !== "GET") methodNotAllowed("GET");
      return successResponse(await getPeriod(session, id), { requestId });
    }
    if (method !== "POST") methodNotAllowed("POST");
    if (action === "close") {
      const input = await parseJson(request, periodCloseSchema);
      return successResponse(await closePeriod(session, id, input.expectedUpdatedAt, requestId), { requestId });
    }
    if (action === "reopen") {
      const input = await parseJson(request, periodReopenSchema);
      return successResponse(await reopenPeriod(session, id, input, requestId), { requestId });
    }
    notFound();
  }

  if (resource === "imports") {
    if (!id) {
      if (method !== "POST") methodNotAllowed("POST");
      const form = await request.formData().catch(() => null);
      const file = form?.get("file");
      if (!(file instanceof File)) {
        throw new ApiError(422, "FIN_IMPORT_INVALID_FILE", "Field file wajib diisi.");
      }
      return successResponse(await previewImport(session, file, requestId), { status: 201, requestId });
    }
    if (!action) {
      if (method !== "GET") methodNotAllowed("GET");
      return successResponse(await getImportBatch(session, id), { requestId });
    }
    if (method !== "POST") methodNotAllowed("POST");
    if (action === "commit") {
      const input = await parseJson(request, importCommitSchema);
      return successResponse(await commitImport(session, id, input.expectedUpdatedAt, requestId), { requestId });
    }
    notFound();
  }

  if (resource === "reports") {
    if (method !== "GET") methodNotAllowed("GET");
    const report = id;
    if (!report) notFound();
    if (report === "summary") {
      const query = parseQuery(request, reportSummaryQuerySchema);
      return successResponse(await reportSummary(session, query), { requestId });
    }
    if (report === "by-account") {
      const query = parseQuery(request, reportByAccountQuerySchema);
      return successResponse(await reportByAccount(session, query), { requestId });
    }
    if (report === "by-category") {
      const query = parseQuery(request, reportByCategoryQuerySchema);
      return successResponse(await reportByCategory(session, query), { requestId });
    }
    if (report === "consolidated") {
      const query = parseQuery(request, reportConsolidatedQuerySchema);
      return successResponse(await reportConsolidated(session, query), { requestId });
    }
    if (report === "balances") {
      const query = parseQuery(request, reportBalancesQuerySchema);
      return successResponse(await reportBalances(session, query), { requestId });
    }
    if (report === "export") {
      const query = parseQuery(request, reportExportQuerySchema);
      const result = await exportReport(session, query);
      return new NextResponse(new Uint8Array(result.buffer), {
        status: 200,
        headers: {
          "content-type": result.contentType,
          "content-disposition": `attachment; filename="${result.filename}"`,
          "cache-control": "no-store",
          "x-request-id": requestId,
        },
      });
    }
    notFound();
  }

  notFound();
}

export const handleFinanceGet = withApiContext<Context>(async (request, context, requestId) => {
  const session = await requireSession();
  const path = (await context.params).path ?? [];
  return dispatch(request, session, path, requestId);
});

export const handleFinancePost = withApiContext<Context>(async (request, context, requestId) => {
  const session = await requireSession();
  const path = (await context.params).path ?? [];
  return dispatch(request, session, path, requestId);
});

export const handleFinancePatch = withApiContext<Context>(async (request, context, requestId) => {
  const session = await requireSession();
  const path = (await context.params).path ?? [];
  return dispatch(request, session, path, requestId);
});

export const handleFinanceDelete = withApiContext<Context>(async (request, context, requestId) => {
  const session = await requireSession();
  const path = (await context.params).path ?? [];
  return dispatch(request, session, path, requestId);
});
